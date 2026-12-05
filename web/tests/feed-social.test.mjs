import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readViewerLikes, readFeedComments } from '../lib/feed-social.ts';

function mock(data, error = null) {
    const calls = [];
    const client = {
        from(table) {
            const call = { table, steps: [] };
            calls.push(call);
            const query = { then(resolve) { return Promise.resolve({ data, error }).then(resolve); } };
            for (const method of ['select', 'eq', 'in', 'order', 'limit', 'or', 'abortSignal']) {
                query[method] = (...args) => { call.steps.push([method, ...args]); return query; };
            }
            return query;
        },
    };
    return { calls, client };
}

test('20 cards read likes once, scoped to this viewer, without reading comments', async () => {
    const { client, calls } = mock([{ post_id: 'p0' }]);
    const ids = Array.from({ length: 20 }, (_, index) => 'p' + index);
    const { signal } = new AbortController();
    assert.deepEqual([...await readViewerLikes(client, 'viewer', [...ids, 'p0'], signal)], ['p0']);
    assert.deepEqual(calls, [{ table: 'post_interactions', steps: [
        ['select', 'post_id'], ['eq', 'user_id', 'viewer'], ['eq', 'interaction_type', 'like'],
        ['in', 'post_id', ids], ['abortSignal', signal],
    ] }]);
});

test('guest or empty page skips private reads; error does not become false unlike', async () => {
    const { client, calls } = mock([]);
    assert.equal((await readViewerLikes(client, '', ['p0'])).size, 0);
    assert.equal((await readViewerLikes(client, 'viewer', [])).size, 0);
    assert.equal(calls.length, 0);
    await assert.rejects(readViewerLikes(mock(null, Error('offline')).client, 'viewer', ['p0']), /offline/);
});

test('comments open with 25 rows and the next page has a stable compound cursor', async () => {
    const time = '2026-12-05T01:01:00.000001+00:00';
    const data = Array.from({ length: 26 }, (_, index) => ({ id: 100 - index, created_at: time }));
    const { client, calls } = mock(data);
    const { signal } = new AbortController();
    const first = await readFeedComments(client, 'p0', null, signal);
    assert.equal(first.comments.length, 25);
    assert.equal(first.hasMore, true);
    assert.ok(calls[0].steps.some(step => step[0] === 'limit' && step[1] === 26));
    assert.ok(!calls[0].steps.some(step => step[0] === 'or'));
    await readFeedComments(client, 'p0', first.comments.at(-1), signal);
    assert.deepEqual(calls[1].steps.find(step => step[0] === 'or'), [
        'or', 'created_at.lt.' + time + ',and(created_at.eq.' + time + ',id.lt.76)',
    ]);
    await assert.rejects(readFeedComments(client, 'p0', { id: 'invalid', created_at: time }, signal));
    const short = await readFeedComments(mock([{ id: 1 }]).client, 'p0', null, signal);
    assert.equal(short.hasMore, false);
});

test('the real Feed entry uses one batch and only opens comments on demand', () => {
    const source = readFileSync(new URL('../components/Feed.tsx', import.meta.url), 'utf8');
    const card = source.split('export function Feed()')[0];
    assert.equal((source.match(/readViewerLikes\(supabase/g) || []).length, 1);
    assert.ok(!card.includes("from('post_interactions').select"));
    assert.match(card, /if \(!showComments && !commentsLoaded\) void loadComments\(null\)/);
    assert.match(source, /onLikeChanged=\{value => updateViewerLike\(post.id, value\)\}/);
    assert.match(source, /likeSnapshot\?\.viewerId === viewerId/);
    assert.match(source, /controller\.abort\(\)/);
});
