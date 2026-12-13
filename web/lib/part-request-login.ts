import { normalizePartCategory, partRequestPath } from './parts.ts';

const intent = 'parts-quote';
const pendingLifetimeMs = 10 * 60 * 1000;
export const pendingQuoteLoginKey = 'vrooq-pending-quote-login';

function quoteIntent(search: string) {
  const params = new URLSearchParams(search);
  if (params.getAll('intent').length !== 1 || params.get('intent') !== intent) return null;
  const categories = params.getAll('category');
  return { category: normalizePartCategory(categories.length === 1 ? categories[0] : null) };
}

export function quoteLoginHref(value: string) {
  const search = new URLSearchParams({ intent });
  const category = normalizePartCategory(value);
  if (category) search.set('category', category);
  return '/login?' + search;
}

export function pendingQuoteLogin(search: string, now = Date.now()) {
  const requested = quoteIntent(search);
  return requested ? JSON.stringify({ ...requested, startedAt: now }) : null;
}

export function loginDestination(search: string, pending: string | null, now = Date.now()) {
  const requested = quoteIntent(search);
  if (requested) return partRequestPath(requested.category);
  if (pending) {
    try {
      const saved = JSON.parse(pending);
      if (typeof saved?.category === 'string' && typeof saved.startedAt === 'number'
        && Number.isFinite(saved.startedAt) && saved.startedAt <= now && now - saved.startedAt <= pendingLifetimeMs) {
        return partRequestPath(normalizePartCategory(saved.category));
      }
    } catch { /* Invalid or expired redirect context is not required to sign in. */ }
  }
  return '/feed';
}
