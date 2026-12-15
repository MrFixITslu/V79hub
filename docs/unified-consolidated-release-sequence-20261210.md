# Consolidated release sequence — pre-freeze, not approved

Exact source before this docs checkpoint: Hub 6c806863b5cf82c453a985bdd0fc57b64c96918c. Seven repositories clean at capture; 108 tracked build inputs reverified against the previous inventory without installing dependencies or running tests. The documentation commit after capture is intentional.

## Scope disposition
318 unique cases (120 P0, 198 P1) reconciled against the existing index. All NOT_RUN. Next-phase counts: {'ISOLATED_ACCEPTANCE': 269, 'SCOPE_DECISION': 12, 'RELEASE_GATE': 36, 'SOURCE_RECONCILIATION': 1}. The JSON register includes source locator, source notes and empty runtime evidence fields. These are planning classifications, not completed features.

## G01–G05 exit conditions
1. Resolve mandatory QA-002 parity, UX-017 search scope and UX-039 pilot controls against the authoritative original procedures. Owner-facing Website administration and Workforce remain separate privileged surfaces unless expressly changed.
2. Resolve conditional MKT-021 source authenticity (manual candidate exists), E2E-003 private Drive staging access, E2E-008 POS finance and E2E-009 POS marketing. Proposed deferrals are not approved. No automatic financial posting or customer transfer.
3. Reconcile remaining partial/external P1 cases and specialist activation; preserve exact app ownership, pricing and approval boundaries. A source candidate locator is not proof of reachability.
4. Refresh remote main and workflow trigger evidence read-only, review any drift and verify exact commit/lockfiles. Do not merge or dispatch publishing workflows. Freeze only the reconciled source candidates.

## G06–G13 consolidated sequence
- G06–G07: exact frozen commits, locked dependencies, base image provenance, affected compile and unit/contract/security checks, existing CI validation without publication/deployment. Record exact failures and fix on review branches; invalidate only affected evidence.
- G08: qualify owner-approved isolated staging host; sustained IO and CPU iowait below 25%, free disk above 25% after measured scratch, sufficient RAM and no overlapping backup. Stage exact images with isolated DB/config/keys and synthetic tenants. Apply only reviewed additive migrations in isolation.
- G09: run the 318-case register by dependency order (identity/roles/entitlements → app-native operations → cross-app business lifecycle → privacy/replay/offline/migration/browser). Conditional provider cases remain blocked unless approved and provisioned. Record evidence per case, not per app health endpoint.
- G10: fresh exact backup and isolated restore/rollback evidence, no data/key loss or unsupported downgrade with open obligations.
- G11: explicit per-app production cutover approval, exact image digest and capacity/security readiness evidence.
- G12: app-specific deployment of exact validated images; retain previous compatible digest, no ecosystem-wide redeployment by default.
- G13: live read-only smoke, monitored reconciliation and closure; no claim of success without evidence.

Acer observed 19.46% available disk at capture; below threshold. No test, build, migration, remote write, provider call, cleanup or production action. Secondary Dell connection and workload budget remain unverified. No release gate is waived.

## Reconciled original procedure scope
Nine of the prior 12 source-reconciliation cases now have a source candidate aligned to the original procedure, not an acceptance PASS. QA-002, UX-006 and UX-039 remain source reconciliation. No change to conditional decisions or release gates. The new static inventory must be mapped by feature, not merely by file path. Specialist activation remains fresh-founder-MFA gated in isolated staging.

## Current source reconciliation
UX-006 and UX-039 now routed to isolated acceptance with the above source evidence; QA-002 remains open. All 318 acceptance cases remain NOT_RUN. Do not confuse source routing with completion. No scope deferrals approved.
