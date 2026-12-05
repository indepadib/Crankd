import type { SupabaseClient } from '@supabase/supabase-js';

type Client = Pick<SupabaseClient, 'from'>;
export type FeedComment = { id: string | number; author_username: string; comment_text: string; created_at: string };
export type CommentCursor = Pick<FeedComment, 'created_at' | 'id'>;
export const FEED_COMMENT_PAGE_SIZE = 25;

export async function readViewerLikes(client: Client, userId: string, postIds: readonly string[], signal?: AbortSignal) {
    if (!userId || !postIds.length) return new Set<string>();
    const query = client.from('post_interactions').select('post_id')
        .eq('user_id', userId).eq('interaction_type', 'like').in('post_id', [...new Set(postIds)]);
    const { data, error } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw error;
    return new Set<string>((data || []).map(row => row.post_id));
}

export async function readFeedComments(client: Client, postId: string, before: CommentCursor | null, signal: AbortSignal) {
    let query = client.from('post_comments').select('id,author_username,comment_text,created_at')
        .eq('post_id', postId).order('created_at', { ascending: false }).order('id', { ascending: false })
        .limit(FEED_COMMENT_PAGE_SIZE + 1);
    if (before) {
        const stamp = before.created_at;
        const id = String(before.id);
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(stamp)
            || !/^(?:\d+|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(id)) {
            throw new Error('Curseur de commentaires invalide');
        }
        query = query.or(`created_at.lt.${stamp},and(created_at.eq.${stamp},id.lt.${id})`);
    }
    const { data, error } = await query.abortSignal(signal);
    if (error) throw error;
    const rows = (data || []) as FeedComment[];
    return { comments: rows.slice(0, FEED_COMMENT_PAGE_SIZE), hasMore: rows.length > FEED_COMMENT_PAGE_SIZE };
}
