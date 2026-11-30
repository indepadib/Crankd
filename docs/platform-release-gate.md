# VROOQ whole-platform release gate
Baseline: production main 09352d46e255a6809483fd7ab6e93b2869e68038, Netlify published deploy 6b0c91670c9b690164f27be4. Studio draft #148, budget #147, video draft #123 and older #101/#102 are not production. Do not merge stale PRs blindly. Scope: all VROOQ, not only Studio.
## P0 verification matrix
- Anonymous: home, login/signup, feed, vehicle marketplace, parts, new cars, communities; correct navigation, error states, no fabricated listings.
- Account: email/signup/Google return to canonical UUID, logout and reload, expired JWT recovery, profile/garage ownership, no false-empty states. Two dedicated test accounts and approved test data required; do not touch real user data.
- Social: publish photo, video when #123 approved, comments/likes/reload/share, public/private access, feed and TV performance, no local-only writes presented as public.
- Garage: add/select/update real vehicle, maintenance, passport, parts matching, Studio fallback and truthful asset availability.
- Marketplace: seller activation, publish, price and quantity, browse, buyer request, seller reply/order transition, owner/RLS separation; payments/carrier not live.
- New cars: verified regional catalog/variants, no fake pricing; registry/clubs/events with real empty/loading/error states.
- All screens: mobile 390px, desktop, keyboard/focus/labels, back navigation, no horizontal clipping or inaccessible dock, no uncaught browser errors; real iOS/Android hardware review separately.
- Security: npm audit (#143), RLS/RPC review (#34/#53/#57), privacy and auth (#116), no exposure of credentials or test personal data.
- Costs: one-shot checks only, no recurring automation, no paid services.
## Audit findings addressed in this PR
Dock and sidebar Garage/Profile/Feed active on child routes, mobile settings/start remain discoverable through Profile, aria-current and focus states, active indicator anchored to each item. Mon espace now distinguishes failed/unknown counts and seller status from zero/inactive, offers retry, and completed garage action goes to existing garage. No changes to auth/RLS or commerce data.
## Evidence limits
Source inspection only for fixes; anonymous browser smoke against immutable production baseline, not proof of authenticated flows or new branch. Use exact deployed preview to rerun after build. Existing homepage examples are explicitly labelled inspiration, not active listings; image identity and rights still require review. Existing issue list #48, #26, #116, #143, #45, #47, #57, #53 remains open; no blanket certification. Keep Studio branch separate until full product review.

## Follow-up
Initial platform draft CI: Netlify preview ready, reliability and parts build green, two focused lint workflows failed because synchronous setState was added in the dashboard effect. Fixed by initiating retry loading in the user action instead. Unknown vehicle count now links to garage instead of suggesting the user add a duplicate. Marketplace failure offers retry. Browser audit is pinned to first platform preview (not this new commit); workflow not yet observed in GitHub runs. No authenticated or production certification.

## Verified audit results — 2026-11-30
CI on 7c513905: six workflows succeeded; parts build succeeded, security candidate failed the high-severity gate. Baseline audit: 17 findings total (7 runtime, including 1 critical). Tested Next 16.4.6 / React 19.2.9 candidate compiled and reduced findings to 9 total / 2 runtime, zero critical. Remaining runtime: source-map-js <1.2.2 and ws <8.21.0. Seven further dev dependency findings. Candidate only, not shipped. Add non-forced npm audit fix on isolated candidate lock, clean install, rerun whole-dependency high gate, record public registry-only lock delta for later reviewed commit. Browser sweep 21/40 passed, 19 returned HTTP 403. Netlify logs confirm these were edge responses with no application function invocation, not proof of broken route handlers; precise block reason unavailable. Space navigation requests by four seconds; stop on first 403/429, preserve failed/untested results and request ID; do not change access controls. Tests still target immutable 6b0cae17a97f82d5f8b8bfdc (same app code; QA-only changes since). No release yet. Authenticated user journeys remain unverified.
