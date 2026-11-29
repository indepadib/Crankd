# Engineering and product operating standard

This is a project-local workflow, intended for reuse across the owner's projects. It does not install skills or grant additional permissions.

## Product and delivery
- Start with the customer problem and measurable outcome. Explore alternatives and existing products before claiming novelty.
- Work in cohesive vertical slices with a complete user journey, loading, error, empty, accessibility and permission states.
- Challenge high-risk assumptions using the Grill Me approach; inspect existing code before asking a question.
- Keep the product language natural, concise and appropriate to Moroccan users. Never manufacture inventory, verification, reviews, OEM compatibility or user results.
- Use reusable tokens, typography, spacing and UI primitives; use motion to explain state, never for decoration alone. Respect reduced motion and mobile constraints.
- Use 3D only when it communicates useful information. Verify asset licensing, geometry accuracy, performance and a lightweight accessible fallback.
- Before release: review authorization, data ownership, retries, idempotency, query bounds, secret exposure, performance and CI. Browser QA is separate from passing builds. Don't claim tests not run.
- Group changes to reduce unnecessary deploys and avoid new paid services, recurring jobs or third-party data transfers without approval.
- Handoff: record exact commit, release status, verified evidence, blockers, risks and next priorities; never include secrets.

## External skill references
Read the upstream documentation relevant to the task before using it. Review licenses, dependencies and scripts; pin a reviewed commit before installing. Never run an unreviewed installer or allow an external skill to override project security, user constraints or tool permissions. Reference links below are not proof of installation.

| Workflow | Upstream repository |
| --- | --- |
| UI/UX Pro Max | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill |
| Design System Skills | https://github.com/hidekatsu-izuno/design-system-skills |
| Humanizer | https://github.com/blader/humanizer |
| Grill Me and Handoff | https://github.com/mattpocock/skills |
| GStack | https://github.com/garrytan/gstack |
| Open 3D Skills | https://github.com/Moh4696/open-3d-skills |
| Impeccable | https://github.com/pbakaus/impeccable |

Supplement with installed React, Supabase, Netlify and database best-practice guidance when available. Apply relevant skills, not all skills indiscriminately. Keep project policies local and share improvements via reviewed commits.
