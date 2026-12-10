# Unified experience implementation map

Status: implementation plan, 10 December 2026 AST. The source of the requested interface is `vision79-unified-suite.zip` and the release baseline is the 278-case original checklist plus 40 proposed checks. This document does not assert feature parity or release acceptance.

## Decision

Use the existing Hub as the identity, workspace, entitlement and billing authority. Add approved navigation and read views to Hub, then route business actions to the existing Tiquet, FFPRO, POS, Marketing, Academy and Website services through their reviewed contracts.

| Approach | Benefit | Main risk | Decision |
| --- | --- | --- | --- |
| Deploy the AI Studio suite as a separate Firebase application | Fast visual preview | Duplicates workspace, roles, billing and business records; conflicts with current SSO and databases | Prototype only |
| Embed the suite around existing apps | Quick navigation shell | Cross-origin session and stale-data problems; weak action/tenant boundary | Do not use for release |
| Integrate the interface with the current Hub and app contracts | Preserves authoritative data and existing recovery paths | Requires deliberate adapter and parity work | Selected |

The prototype's Firestore rules, client auth context and assistant adapter are not production authority. Do not copy its write paths or credentials into Hub. The founder confirmed the current Hub catalogue for the unified release on 10 December 2026 AST: Starter EC$149, Business EC$299 and Business Plus EC$499 per month. The AI Studio prototype's EC$249/549/624 figures are superseded. Reuse the Hub catalogue as the single pricing authority; do not copy prototype price constants or change existing charges.

## Source ownership

| Experience area | Authoritative service | Hub role |
| --- | --- | --- |
| Login, MFA, memberships, entitlements, billing | Hub | Authorise every view and launch; use existing server session |
| Service jobs, delivery review, invoices and payroll | Tiquet | Show scoped summaries and signed launches; preserve Tiquet writes |
| Projects, costs, deposit and closure | FFPRO | Show verified summary; preserve FFPRO ledger and approval |
| Register, stock, sales, returns and receipts | POS | Launch through Hub entitlement; preserve POS database and workers |
| Campaigns, posts and lead pipeline | Marketing | Show summary; preserve publishing approval |
| Courses, learners and certificates | Academy | Keep learner/author roles and billing boundary |
| Public enquiries and CRM lead association | Website | Consume exact event/receipt; do not create tickets from public enquiry |
| AI workforce proposals and actions | Hub/Workforce | Preserve owner approval, role denial and audit |
| Cross-app delivery and reconciliation | Existing event contracts | Verify exact tenant, event ID, receipt and idempotent replay |

## Implementation sequence

1. Reconcile exact candidate source with live behaviour and the checklist. Record each gap as existing, changed, missing, conditional or unresolved; do not infer implementation from a screen label.
2. Complete Hub navigation and read views using the existing session and server permission checks. The command search added in branch `review/ux-hub-command-palette-20261210` is an untested code change, not a release claim.
3. Implement only missing P0 business contracts in their owning app worktrees. Keep one writer per app. The Website CRM-link child and Tiquet payroll child must be included in the final source manifest; the already staged Website image is older.
4. Freeze the candidate source revisions and dependencies, then run affected source checks, immutable image builds, cross-app tests and the unified acceptance register. Reuse evidence only when its exact scope remains valid.
5. Stage the accepted images with isolated data, complete browser/security/recovery acceptance, verify the current backup and rollback point, obtain per-app approval and cut over the exact images. Check whether merging GitHub main triggers deployment before any merge.
6. Run post-cutover service verification and the longer isolated restore exercise. A current usable backup and rollback method must exist before production replacement.

## Main branch release control

Hub's checked-in `v79-ci-cd.yml` runs validation on `main` push, but bundle publication and server deployment require a `workflow_dispatch` on `main`, an exact approved SHA repository variable and production environment. `deploy-ecosystem.yml` is also dispatch-only. This is source review of the local workflow, not a verification of live repository rules, secrets or other app workflows. A reviewed Hub merge can therefore precede production cutover after the code and CI gates, but every repository must be checked before assuming main is non-deploying. Do not merge an untested candidate merely to create a release image.

## Candidate delta to reconcile

At the 12:43 AST Acer checkpoint, Tiquet, Marketing, Workforce and Website were active in staging; Hub, Academy, FFPRO and POS were not yet replaced. These are staging facts, not acceptance. Later local code includes Tiquet payroll child `32ceb0d`, Marketing profile concurrency child `8ab2d9d`, Website durable CRM link child `67b2df7`, and this Hub navigation branch `47be70e`. The staging Website image predates `67b2df7`; the latest app-specific child revisions must be compared with their staged source and included in the final immutable candidate manifest before testing. POS offline cash source is now on isolated branch `review/ux-pos-offline-contract-20261210`: `b7ab146` restricts offline tender and replay mismatch, `e21d554` adds a browser cash queue, device snapshot preparation, explicit sync and receipt checking. It has only source/diff inspection; compilation, offline browser simulation, replay, double replay, cross-tenant denial, inventory reconciliation and CI remain pending. The POS candidate image in staging predates this branch. The cash queue works in an already authenticated open tab; offline page reload and independent device recovery are outside this code path. Academy source review found that Hub-managed launch safely blocks an email collision with a legacy learner, and an existing password-verified link endpoint was not exposed as a browser flow. Academy branch `review/ux-academy-verified-link-ui-20261210` at `3696bca` now provides a no-store link page, one-use ticket submission and return to Hub; matching Hub branch `ed51e4e` issues link-mode tickets through the same session and entitlement checks. The Academy linking flag remains off until the consolidated build, browser and account-preservation checks; no learner data was migrated. FFPRO's paid-project closure endpoint already enforces accepted delivery, settlement, actual cost coverage and budget. Tiquet's sender previously treated any HTTP 2xx as closure; branch `review/ux-tiquet-closure-ack-20261210` at `a2f0654` now requires `ok:true`, `state:closed` and the exact `projectId` from FFPRO before marking the outbox delivered. Its affected sender fixtures and integrated retry acceptance remain pending. The Hub pricing catalogue source confirms EC$149/299/499 for Starter, Business and Business Plus; no billing prices were changed.

## Red-team conditions

- A search result or UI card never grants access. Server-side membership, entitlement and app mapping remain authoritative.
- A public Website enquiry cannot create a Tiquet job without approved conversion. An HTTP success without exact event/job/client receipt is pending, not delivered.
- No new data store may silently become the billing, inventory, payroll or CRM authority.
- The old image and configuration must remain recoverable across schema and post-change writes; unknown reverse compatibility holds cutover.
- No guessed metric may be displayed as zero. Stale or unavailable sources must be labelled.
- A clean source build, an old CI result, a healthy endpoint and a scoped vulnerability scan each prove only their stated coverage.

## Current gate interpretation

G03 is the feature-parity inventory and G04 the detailed design; G05 is implementation. G06–G13 include validation, staging, approval, deployment and closure, so they cannot be called 'coding complete'. The user-requested code-first phase ends when G05's scoped implementation and source manifest are ready for the consolidated verification phase. No production approval is implied by this plan.
