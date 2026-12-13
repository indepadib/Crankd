export type Membership = 'guest' | 'member' | 'subscriber';

export function hasActiveMembership(metadata: Record<string, unknown> | undefined, now = Date.now()) {
    const claim = metadata?.vrooq_membership;
    if (!claim || typeof claim !== 'object' || !('status' in claim) || claim.status !== 'active' || !('expires_at' in claim) || typeof claim.expires_at !== 'string') return false;
    return Date.parse(claim.expires_at) > now;
}
