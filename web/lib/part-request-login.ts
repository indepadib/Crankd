import { normalizePartCategory, partRequestPath } from './parts.ts';

const intent = 'parts-quote';
const vehicleListingIntent = 'vehicle-listing';
const vehicleListingPath = '/create?type=listing';
export const vehicleListingLoginHref = '/login?intent=vehicle-listing';
const pendingLifetimeMs = 10 * 60 * 1000;
export const pendingQuoteLoginKey = 'vrooq-pending-quote-login';

function marketIntent(search: string) {
  const params = new URLSearchParams(search);
  if (params.getAll('intent').length !== 1) return null;
  if (params.get('intent') === vehicleListingIntent) return { kind: vehicleListingIntent } as const;
  if (params.get('intent') !== intent) return null;
  const categories = params.getAll('category');
  return { kind: intent, category: normalizePartCategory(categories.length === 1 ? categories[0] : null) } as const;
}

export function quoteLoginHref(value: string) {
  const search = new URLSearchParams({ intent });
  const category = normalizePartCategory(value);
  if (category) search.set('category', category);
  return '/login?' + search;
}

export function marketAuthHref(route: '/login' | '/signup', search: string) {
  const requested = marketIntent(search);
  if (!requested) return route;
  if (requested.kind === vehicleListingIntent) return route + '?intent=vehicle-listing';
  return route + quoteLoginHref(requested.category).slice('/login'.length);
}

export function pendingQuoteLogin(search: string, now = Date.now()) {
  const requested = marketIntent(search);
  return requested ? JSON.stringify({ ...requested, startedAt: now }) : null;
}

export function loginDestination(search: string, pending: string | null, now = Date.now()) {
  const requested = marketIntent(search);
  if (requested) return requested.kind === vehicleListingIntent ? vehicleListingPath : partRequestPath(requested.category);
  if (pending) {
    try {
      const saved = JSON.parse(pending);
      if (typeof saved?.startedAt === 'number' && Number.isFinite(saved.startedAt)
        && saved.startedAt <= now && now - saved.startedAt <= pendingLifetimeMs) {
        if (saved.kind === vehicleListingIntent) return vehicleListingPath;
        if ((saved.kind === undefined || saved.kind === intent) && typeof saved.category === 'string') {
          return partRequestPath(normalizePartCategory(saved.category));
        }
      }
    } catch { /* Invalid or expired redirect context is not required to sign in. */ }
  }
  return '/feed';
}
