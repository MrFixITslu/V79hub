# Unified code candidate — 10 December 2026 AST

Status: code-first work in isolated Git worktrees; source and diff review only for the new changes. No merge to main, consolidated test, new image build, staging replacement or production deployment is claimed.

## Confirmed business rule

The existing Hub pricing catalogue `shared/pricing-catalog.mjs` has Starter EC$149, Business EC$299 and Business Plus EC$499 per month. Use it as the pricing authority. Do not copy the AI Studio prototype's superseded amounts.

## New source revisions

| Owner | Branch | Tip | Code delta |
| --- | --- | --- | --- |
| Hub | `review/ux-hub-command-palette-20261210` | `cc130a7` | Permission-filtered command search, shared launch routes and staging URL guard; Academy link-mode ticket route |
| POS | `review/ux-pos-offline-contract-20261210` | `e21d554` | Cash-only offline contract, device catalogue snapshot, browser queue and exact receipt replay |
| Academy | `review/ux-academy-verified-link-ui-20261210` | `3696bca` | Existing learner password linking page, fresh Hub ticket flow; feature flag remains off |
| Tiquet | `review/ux-tiquet-closure-ack-20261210` | `a2f0654` | Exact FFPRO project closure acknowledgement required before outbox delivery |

Carry forward reviewed child sources: Tiquet payroll `32ceb0d`, Marketing profile concurrency `8ab2d9d`, Website durable CRM link `67b2df7`, Academy base `e3bba1e`, FFPRO base `99835c3`, POS base `0ea4534`, Workforce base `7a938fc`. Confirm full SHAs and all parent relationships before building the immutable manifest; abbreviated SHAs here are navigation aids, not image provenance.

## Source findings

- FFPRO has a guarded paid-project closure endpoint. Tiquet queues and retries closure after accepted delivery and verified settlement. The new Tiquet change prevents an unrelated HTTP 2xx from marking closure delivered.
- Academy's old learner file remains readable; Hub-managed access fails closed on email collision. Password-verified linking now has a browser entry point, but activation and preservation checks are pending.
- Website has a staff approval path for paid course enrolment. Academy has a Website publication sync in source. These are implementation findings, not end-to-end passes.
- POS queued sales are limited to cash in an authenticated, already open tab. Browser reload during an outage, independent device recovery and offline receipts are outside this candidate path. A rejected replay remains visible for operator review.

## Gate status and next phase

G01/G02 remain open. G03 feature parity inventory and G04 design have partial source evidence. G05 has the above code candidates, with other app candidates previously reviewed; it is not certified complete. G06–G13 include build, CI, staging, acceptance, backup, approval, cutover and post-release checks and cannot be marked complete by coding alone.

The prior staging checkpoint had Tiquet, Marketing, Workforce and Website active as reviewed images; the newest Website CRM link and the new Hub, POS, Academy and Tiquet changes are not in those images. Before release, freeze exact source revisions, review affected tests/CI, build immutable images, run consolidated security and browser acceptance, stage exact images, verify current backup/rollback and infrastructure capacity, obtain per-app production approval, then deploy. Isolated restoration exercises may follow cutover, but a usable pre-cutover backup and rollback point are required. Acer free disk at the last checkpoint was about 19–20%, below the 25% readiness threshold; reassess on the target server.

No production systems, customer data or credentials were changed in this code-first work.

## Continuation: 10 December AST — closure and offline reconciliation

Read back all eight local candidate source heads (not an immutable image manifest). Hub SHA below precedes this documentation-only commit.

| App | Exact source SHA | Branch | Worktree |
|---|---|---|---|
| Hub | `8907d31673033759a2267d2a9af297278b72e052` | `review/ux-hub-command-palette-20261210` | clean |
| Academy | `3696bca725df68a00f13215f1d99aeac88a52354` | `review/ux-academy-verified-link-ui-20261210` | clean |
| POS | `c47cf44e52cee67f398fae94bc0d63a6be63e8ec` | `review/ux-pos-offline-contract-20261210` | clean |
| Tiquet | `d73a757937dbca6a05cab14f6ab6ea79d9ef1cc9` | `review/ux-tiquet-closure-ack-20261210` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | `review/ux-website-explicit-crm-link-20261210` | clean |
| Marketing | `8ab2d9dcce331c82112ee0d32c38459d4f564008` | `review/ux-marketing-profile-concurrency-20261209` | clean |
| FFPRO | `99835c36f7e7668a15569488fb9ad2f731bc6ec4` | `review/ux-ffpro-alpine-20261209` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | `review/ux-workforce-security-20261209` | clean |

Tiquet: fixed two stale successful-response fixtures to match the actual FFPRO closure endpoint. Added cases for duplicate valid acknowledgement, wrong project, wrong state, negative acknowledgement, missing fields and malformed JSON. POS: prevent register closure in the current browser if queued cash sales for that tenant/register remain, without exposing another cashier’s sale details. Recheck workspace, user and session after the storage lookup. Browser-local guard cannot see another device or cleared browser storage; integrated multi-device cash reconciliation remains an acceptance risk. If storage cannot be read and an offline device or pending queue is known, closure is held. No test suite, build, CI, deployment or production mutation was performed; git diff --check passed on both changes. G01–G05 remain open; G06–G13 are not completed. Next: reconcile remaining P0 parity and review source-specific acceptance gaps, then freeze code for consolidated verification.

## Continuation — offline workspace and Academy purpose isolation

Code-only phase: POS captures original tenant/user/register/session during preparation and cash persistence, scopes replay to the original user/workspace, checks receipt reference, tenant, register, session, device and sale ID, prevents stale conflict updates from resurrecting cleared queue rows, clears private in-memory state at sign-out, and treats durable queue write as success even if the queue refresh fails. Offline price calculation follows server arithmetic order. Hub binds Academy tickets to launch or link purpose; Academy requires explicit link acknowledgement and retains ordinary legacy launch compatibility. Added purpose regression cases. Feature flag remains off.

| App | Exact local source SHA before this documentation commit | Worktree |
|---|---|---|
| Hub | `e19ddcd08a0cfe5223d978815c005f3ed1d2b7de` | clean |
| Academy | `2076c1b5737e784f955eecece67cf5a317906a35` | clean |
| POS | `d0eaa2d54c332259ac8ba891a74954f24925c3cf` | clean |
| Tiquet | `d73a757937dbca6a05cab14f6ab6ea79d9ef1cc9` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | clean |
| Marketing | `8ab2d9dcce331c82112ee0d32c38459d4f564008` | clean |
| FFPRO | `99835c36f7e7668a15569488fb9ad2f731bc6ec4` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | clean |

Pending: G03/G04 parity and G05 remaining source gaps; consolidated typechecking, functional and security tests, builds, staging and all later release gates. POS multi-device closure, browser storage loss, server-side replay field coverage and catalogue revision binding still need explicit review/acceptance; browser-only safeguards are not a distributed reconciliation mechanism. Academy purpose mismatch, old/new paired compatibility, preservation and feature-flag activation require integration verification. No live change, remote push, new spending or test-suite execution. Git diff checks passed for each commit.

## Continuation — cash replay, late reconciliation and dashboard visibility

POS: narrow offline cash contract; exact replay fingerprint stored in existing Payment.metadata, with tenant, actor, location, register, session, device, reference, revision, occurrence time, quantities and tender amount. Reject ambiguous legacy replay without altering its recorded sale. No migration. Late offline sale reconciliation reports current ledger cash separately from preserved closure figures. Added pure fingerprint regression cases; not run. Hub: scope insights to visible apps and reset dashboard component on verified organization, user or app entitlement changes. Hide unavailable connections navigation.

| App | Exact local source SHA before this documentation commit | Worktree |
|---|---|---|
| Hub | `145acc981d5a07f9a79a64ae873fc2d77e75c822` | clean |
| Academy | `2076c1b5737e784f955eecece67cf5a317906a35` | clean |
| POS | `5b20ad2bdb747b2fcdc76b94c95be5e8b2ba6976` | clean |
| Tiquet | `d73a757937dbca6a05cab14f6ab6ea79d9ef1cc9` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | clean |
| Marketing | `8ab2d9dcce331c82112ee0d32c38459d4f564008` | clean |
| FFPRO | `99835c36f7e7668a15569488fb9ad2f731bc6ec4` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | clean |

G03/G04 partial: Hub overview, role-filtered navigation and data freshness logic inspected; source-level parity does not certify all 318 cases. Continue cross-app workflow parity in Website/Marketing/FFPRO/Workforce. POS remaining risk: historic external offline clients may not match new narrow contract; legacy receipts without hash require operator review. Device-specific catalogue revision issuance, concurrent bootstrap, recovery of browser data and cross-device close timing remain outstanding. Late sales are visible in current ledger reconciliation, not prevented from arriving after close. No full suite, image build, CI, push, staging or production change; each new commit passed Git diff checks. G01–G05 open; later gates pending.

## Continuation — P0 crosswalk, scoped pilot, customer help and catalogue proof

Recovered actual prototype ZIP and 278 case IDs; expanded register has 120 P0 of 318. New tracked P0 crosswalk docs/unified-p0-source-crosswalk-20261210.md (commit 51cffd1): 74 candidate locators, 5 gaps, 4 conditional integration cases, 36 verification gates, 1 policy dependency. All formal acceptance remains NOT RUN. This is not a completed feature parity claim. No implementation may be called accepted until its exact scope is tested.

POS: device-bound signed catalogue proof using existing encryption key with separate domain; transactional revision issuance with bounded specific unique conflict retry, regression fixture written. Existing clients must refresh old snapshots; legacy pending transactions without proof require controlled reconciliation, no silent loss or deletion. Hub: abort and discard stale workspace requests, clear state and guard WebSocket responses, default-off named workspace navigation/help pilot, connect reviewed customer help with no live record or action access. Marketing: explicit manual handoff reference, client-side tenant filter; no automation or claimed Tiquet receipt.

| App | Exact local source SHA before this documentation commit | Worktree |
|---|---|---|
| Hub | `51cffd1a9025d456a8bcda230217c77028ca11fb` | clean |
| Academy | `2076c1b5737e784f955eecece67cf5a317906a35` | clean |
| POS | `14d6734c30a691fac49e3c744a0f853afb3702f0` | clean |
| Tiquet | `d73a757937dbca6a05cab14f6ab6ea79d9ef1cc9` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | clean |
| Marketing | `5eb1e2d12f9cbe56b7034dabfb82373e69ef46ac` | clean |
| FFPRO | `99835c36f7e7668a15569488fb9ad2f731bc6ec4` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | clean |

Outstanding: QA002 full feature inventory including 198 P1 cases, UX017 record-level search scope (currently page-only), POS041/UX027 secure offline restart and device recovery, UX039 full legacy fallback/rollback beyond the pilot additions. Conditional MKT021 manual linkage, E2E003 Drive authorisation, E2E008 POS/finance and E2E009 POS/marketing actual integration applicability. UX026 durable commercial commitment withdrawal/compensation policy per checkpoint060. Existing commercial paths preserved. Academy privacy/billing/publication, FFPRO prior restricted fixtures, independent acceptance, capacity gate, exact source reconciliation, CI and production approvals remain open. No remote publication, spending, provider action, production mutation, image build or full functional test run. Git diff checks pass; no typecheck or runtime claim.

## Continuation — durable POS recovery/reconciliation and first federated record adapter

POS local commits 00154d4, 6a1f480, 4810cf1, 721eb63, 5ba6bd7, 4d641be, f804a7e: encrypted cashier/workspace recovery export/import; independent recovery panel after online authentication; new additive OfflineRegisterLease table/migration (NOT applied); server issued-device obligations, close gate, exact reconcile receipt, cross-tab atomic queue freeze; reassignment held if unresolved; register count; static module auth allowlist correction; minimal permission/location-scoped POS search. Hub d170364: same-origin named pilot search through current entitled, MFA-verified session and bound user JWT, checks returned tenant/user, minimal projection. POS search only, other adapters not complete.

| App | Exact source SHA before this documentation commit | Worktree |
|---|---|---|
| Hub | `d1703644e73c9c336244d8e79a92c7959fedd3f8` | clean |
| Academy | `2076c1b5737e784f955eecece67cf5a317906a35` | clean |
| POS | `f804a7e8542bc05908b5656fd98ded1ac3dde317` | clean |
| Tiquet | `d73a757937dbca6a05cab14f6ab6ea79d9ef1cc9` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | clean |
| Marketing | `5eb1e2d12f9cbe56b7034dabfb82373e69ef46ac` | clean |
| FFPRO | `99835c36f7e7668a15569488fb9ad2f731bc6ec4` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | clean |

P0 crosswalk updated; supplemental acceptance scenarios in docs/unified-p0-offline-and-search-acceptance-20261210.md. Outstanding: secure cold offline checkout is not implemented (online verification required); browser-local queue not encrypted at rest, portable export encrypted; lost device policy and migration transition for pre-lease snapshots; existing offline oversell exception vs strict no-oversell requirement; remaining search adapters and direct record links; QA002 full reachable-feature inventory, UX039 actual rollback, conditional integration and commercial policy dependencies. All 120 P0 cases remain formal NOT RUN, no compile, migration, builds, staging, publication, new expenditure or production changes. Git diff checks passed. G01–G05 still open; G06–G13 pending. Do not claim complete or bypass gates.

## Continuation — offline stock allocations, Tiquet search and full scope index

POS 491f20c/adf1593/5dc97e4/62b94c1: explicit manager reservation using existing InventoryReservation and movement ledger; exact device lease consumption/release; no negative offline replay; atomic fixed-point local allowance, same-revision no replenishment, recovery freezes local capture, cart display controls; unit scenarios written not run. No new stock schema beyond prior un-applied OfflineRegisterLease migration. Tiquet 53af29c/df24fc2 and Hub 669dcec: dedicated signed read-only job-search channel, exact live mapping/session/entitlement/jobs permission, minimal receipt and Hub pilot selection; new separate secret is unset and must be provisioned securely in paired staging only, not reused. Existing product launch preserved. Hub 42898f8: all 318 IDs indexed, 1123 literal route declarations and 359 UI/source file locators across eight candidates; static scan only, no proof of dynamic reachability or full parity. Initial index script assertion excluded digit-containing E2E IDs; corrected regex and successfully generated all 318 unique IDs.

| App | Exact source SHA before this documentation commit | Worktree |
|---|---|---|
| Hub | `42898f8edef677200b0770d09ef9c7559f014b0c` | clean |
| Academy | `2076c1b5737e784f955eecece67cf5a317906a35` | clean |
| POS | `62b94c1ec6aad3f5e9de9f7a13ef40a1e4444b84` | clean |
| Tiquet | `df24fc2c16e6de2ff7aa760ae678298800546050` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | clean |
| Marketing | `5eb1e2d12f9cbe56b7034dabfb82373e69ef46ac` | clean |
| FFPRO | `99835c36f7e7668a15569488fb9ad2f731bc6ec4` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | clean |

Remaining: secure cold offline restart, lost-device stock/cash recovery policy, pre-lease migration transition, real DB/browser stock concurrency, safe existing product/location change handling; FFPRO/Marketing/Academy and other applicable search adapters/direct links; full reachable feature parity and exact rollback, commercial policy, conditional integration and capacity gates. Explicit manager stock allocation chosen to avoid automatically holding all merchant inventory. Physical stock must be set aside; server cannot prove this. G01–G05 remain open; G06–G13 pending. No full test suite, compile, build, migration, staging, remote publication, new spending or production change. All current acceptance cases remain NOT RUN. Git diff checks passed.

## Continuation — five customer-facing search adapters and rollback decision record

FFPRO 23bcf3f/a9da671: signed read-only shared project projection, current mapping and exact membership/owner organisation checks; no finance data. Marketing 96522ea/891488b: mapped business and live content.read permission; campaign projection. Academy 8042a48/8d20758: exact linked learner and active Hub session, own currently readable published enrolments only. Hub 29bc821/ebf98b0: five product selector and separate keys, exact response identity/request/type; corrected FFPRO default origin to existing fire-finance-app:3010. New test fixtures written but not run. No Website/Workforce privileged search in customer surface; direct record links not implemented.

| App | Exact source SHA before this documentation commit | Worktree |
|---|---|---|
| Hub | `ebf98b00b57ff237d52eca78fed374b21be0c9f1` | clean |
| Academy | `8d2075855ec8baeab93a132b2ad4bad200c7084b` | clean |
| POS | `62b94c1ec6aad3f5e9de9f7a13ef40a1e4444b84` | clean |
| Tiquet | `df24fc2c16e6de2ff7aa760ae678298800546050` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | clean |
| Marketing | `891488b9779e486f4b2d359ee3a02fc7dd9b9672` | clean |
| FFPRO | `a9da6718d106be4f372c98e7b33ab793c7588d48` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | clean |

Updated P0 crosswalk and acceptance additions, saved docs/unified-pilot-rollback-runbook-20261210.md. Rollback plan is not a rehearsed rollback. POS active leases/reservations forbid downgrade to a binary unaware of obligations; lost-device policy, pre-lease transition and cold offline restart unresolved. Full dynamic feature parity, direct record links, commercial authority decision060, conditional integrations, source reconciliation and disk readiness remain open. Acer df measured 80% used (187634448 KiB available); below required free capacity. No full test suite, compile, build, migration, staging, remote publication, new spending or production change. Git diff checks passed. G01–G05 remain open; G06–G13 pending.

## Continuation — exact record navigation across five customer apps

Hub 99e432e/4cff70f: bounded record hints carried by one-use launch ticket, only active verified named pilot session; POS typed product/sale reference, Academy link-purpose separation. Tiquet 4cb13e1 checks job permission/account. FFPRO 6954523 checks exact membership and owner organisation. Marketing 3caf2a2/7169656 checks mapped business/content role, selects exact campaign, removes hint on navigation. Academy b07eaf2/33a8c4f checks own accessible enrolment and prioritises exact course ID. POS fbd1669 exact product or read-only sale navigation using authorised scoped lookup; separate general sale list. All runtime, compilation, negative cases and browser behavior unverified.

| App | Exact source SHA before this documentation commit | Branch | Worktree |
|---|---|---|---|
| Hub | `4cff70f021139feffaa438781c10390712a5e6ea` | `review/ux-hub-command-palette-20261210` | clean |
| Academy | `33a8c4f3d018ae2a1594d2ebb5ccadd895ba55bf` | `review/ux-academy-verified-link-ui-20261210` | clean |
| POS | `fbd16698c8d16f612afbbfd481660e76a38f0b28` | `review/ux-pos-offline-contract-20261210` | clean |
| Tiquet | `4cb13e173eb4d5a3af5d96031afdc848e1b8f520` | `review/ux-tiquet-closure-ack-20261210` | clean |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | `review/ux-website-explicit-crm-link-20261210` | clean |
| Marketing | `716965697974cdca178c921090f06804b77f0a70` | `review/ux-marketing-profile-concurrency-20261209` | clean |
| FFPRO | `695452344344484c414daa2ca83e462c6b579c52` | `review/ux-ffpro-alpine-20261209` | clean |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` | `review/ux-workforce-security-20261209` | clean |

P0 crosswalk and NAV-01–03 acceptance additions updated. Recovery decision register documents options and policy dependencies. No approval for new offline authentication or forced lost-device reconciliation, no commercial authority change. Full reachable feature parity/source reconciliation, conditional integrations, disk gate, migration and rollback rehearsal remain open. No compile, tests, images, remote publication, configuration changes, production deployment or spending. All eight source worktrees clean; git diff checks passed. G01–G05 open; G06–G13 pending.

## Continuation — integrated source ancestry and publication boundary

Hub and Workforce share one repository and were divergent after 74f2bf7. Local integration branch review/unified-integration-20261210 merged original Hub 843fc61 and Workforce 7a938fc to 915c46b, no conflicts; both ancestors verified; Git diff check of merge against original Hub passed. Preserved originals. Tiquet history reconciliation 7a14a45 had identical tree to its second parent d95a654; local review/unified-tiquet-integration-20261210 merge 10dedb6 preserves the exact 4cb13e1 source tree and both histories. POS independent staging-baseline snapshot a6844f4 is not a merge target: actual bound-session auth modules match except static offline asset allowlist, server adds record navigation. All seven current GitHub main SHAs obtained read-only via compare main...main and verified as ancestors of local candidates. No remote ref changes.

| Component | Candidate source before manifest commit | Current GitHub main | Behind / ahead |
|---|---|---|---:|
| Hub+Workforce | `915c46b3d94639ca6c3bc1a33aa9fa674726f5a1` | `1955ecb8b2fa9cc251f25c573cbee67885f49257` | 0 / 40 |
| Academy | `33a8c4f3d018ae2a1594d2ebb5ccadd895ba55bf` | `74957d5d5492ab40f5c8bfcf38005f118c72e1ab` | 0 / 12 |
| POS | `fbd16698c8d16f612afbbfd481660e76a38f0b28` | `f3afbb2e47101acd8dce0a391b5c4891111ea421` | 0 / 28 |
| Tiquet | `10dedb674963e52e2a0a467dcf4c1754d345691c` | `0a1e157d5f8c45dcc5852649d9b2dfbedb331bac` | 0 / 31 |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | `ae8c159ceb4479c9a16fe8933e0fb6d45b77693b` | 0 / 5 |
| Marketing | `716965697974cdca178c921090f06804b77f0a70` | `c2657d5c5dcd45a14d8dde64979a7759d29be5ac` | 0 / 10 |
| FFPRO | `695452344344484c414daa2ca83e462c6b579c52` | `8b92392140ede8a197810f45018c68fdbdc31a3b` | 0 / 5 |

Machine-readable exact source/tree/branch register: docs/unified-source-integration-manifest-20261210.json. Hub and Workforce must build from the same integrated source commit, not older independent candidate refs. This manifest records source before documentation commit; any changed source or main ref requires recheck.

Local workflow inspection: Hub publication/deployment dispatch-only with exact approval gates; Tiquet and Marketing delivery/deploy jobs explicitly false; FFPRO delivery/deploy explicitly false; Academy delivery dispatch-only exact approved SHA; Website checked-in CI validates/builds/smokes only; POS CI validates and has separate baseline-generation workflow on main path change (write-capable, do not trigger unintentionally). Workflow review is not proof of live environment protection, billing or permissions. No publication or approval guard changed.

Capacity observation: Acer filesystem 959786032 KiB total, 187462512 KiB available (~19.53%, short ~50.05 GiB before 25%); available RAM 5480 MiB, IO PSI full avg300 9.23%. v79sl production host read-only capacity observation 478056472 KiB total, 158326184 KiB available (~33.12%, ~37 GiB margin above 25%), available RAM 6215 MiB and IO PSI full avg300 3.44%. Not a full readiness gate: CPU I/O wait, sustained measurements, backups and workload margin require fresh checks. Production host not approved as staging substitute. Prefer approved CI builds and safe staging capacity remediation; no deletion/prune/spend.

G02 main ancestry check PASS (7/7), prior 139 path review retained only at exact scope; entire G02/G01–G05 not closed because final feature reachability and approved recovery/commercial scope remain open. No compilation, full tests, images, migration, staging, remote publication or deployment. No changes to approved prices or business authority. Independent work completed; unresolved policy decisions described in recovery decision register.

## Continuation — scope completion and isolation corrections

POS 90108ab/5a0983d: repeated sale reference location check, exact pending receipt removal/conflict and atomic recovery collision rejection, workspace generation guards, stale form completion protection and imported-device freeze refresh. Hub c540f01: clear pilot/team/app state on session loss/logout and remount dashboard on permission changes. Tiquet 1d24fd6: final search query rechecks mapped account, role and serialized permissions after current Hub check, with updated regression fixture. Source diff checks only, tests NOT RUN.

P1 source crosswalk 94cecf9 maps 198 cases: 158 tracked source candidates, 34 specific review cases, 6 related-repository scope dispositions. Combined with prior 120 P0 crosswalk, 318/318 indexed and mapped; no assertion of reachable feature parity. Dedicated GitHub/PM/network/proposal skill definitions and provider-specific functionality remain to be reconciled; source filenames alone do not prove features. Full acceptance remains NOT RUN.

| Component | Exact candidate before checkpoint documentation commit | Behind observed main |
|---|---|---:|
| Hub+Workforce | `94cecf975b76b373733a8603434d80564953001c` | 0 |
| Academy | `33a8c4f3d018ae2a1594d2ebb5ccadd895ba55bf` | 0 |
| POS | `5a0983df5d68ca9f618c62c5c7edeb3ce947ddf6` | 0 |
| Tiquet | `1d24fd620ebbbf05b6cd1465a8fd2cdbe97ae89f` | 0 |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | 0 |
| Marketing | `716965697974cdca178c921090f06804b77f0a70` | 0 |
| FFPRO | `695452344344484c414daa2ca83e462c6b579c52` | 0 |

Refreshed manifest and live GitHub main comparison: all seven observed main refs unchanged; all are ancestors of clean local candidates. G03 source mapping complete, dynamic reachability/feature acceptance not established; G01–G05 remain open overall. No freeze, tests, migration, builds, remote publication, deployment or spending. Acer remains below disk readiness threshold (187313704 / 959786032 KiB ~19.52%). Recovery policy/conditional commercial and related scope decisions remain unresolved. No weakening of approved authentication or financial authority.

## Continuation — detailed P1 review and specialist draft preservation

Reviewed all 34 previously unclassified REVIEW rows against actual candidate source. Updated explicit source/partial/gap/conditional/draft/validation dispositions; no functional parity claim. Totals {'SOURCE_CANDIDATE': 168, 'SOURCE_PARTIAL': 4, 'IMPLEMENTATION_GAP': 2, 'CONDITIONAL_BLOCKED': 2, 'CONDITIONAL_VALIDATION': 8, 'DRAFT_ONLY': 4, 'EXTERNAL_SCOPE': 6, 'VALIDATION_REQUIRED': 4}. Hub 7b5b207 saves four advisory-only skill drafts under workforce/skill-candidates; Proposal standard recovered from supplied SKILL.md, original other three packages and proposal companion assets not located. No registry import, activation, new permissions or automated schedules. Proposed worker assignments subject to registry capacity/owner review.

Tiquet d04eff2: old broadcast sent asynchronously and logged intended count even after send failure/skipped delivery. Replaced with admin tenant-scoped opt-in count/template preview and explicit disabled broadcast response; historic counts marked intended/unverified. This intentionally restricts broadcast availability until durable receipt/approval/provider readiness; no mail sent. Verify preview, no external effects, permission denial and historical rendering in consolidated tests. Existing template test route unchanged; no live calls.

Remaining concrete P1 gaps: Hub acknowledged notification feed (bell disabled) and unsaved draft preservation across apps; partial workspace switching/record history/module failure containment; four skills draft only, external provider/financial gateway/broadcast conditional validation, four visual/performance acceptance items. P0 recovery/commercial decisions and Acer capacity remain open. Latest read-only Acer capacity 187224052 / 959786032 KiB ~19.51%. Manifest refreshed against prior observed main refs; no fresh remote query this continuation. No compile, functional tests, builds, migration, activation, remote publication or production change. Git diff checks only.

## Continuation — owner notifications, draft and scope safety, specialist integration

Hub e998284/c948289: scoped verified actionable notifications and signed durable acknowledgement ledger (existing PG state table/separate store key or JSON file). Source freshness and numeric strings, recheck before acknowledgement, no underlying business action, test fixtures written not run. Design: one signal per exact value/actor/product/AST day, not a generic event stream; identical value recurring same day remains acknowledged. Hub 6764121: four source-pinned candidate skill presets exposed through founder-only existing review UI, no registry import/activation, no extra worker/tool authority.

Tiquet e87b0d7: ticket exact receipt and stable request ID before success, dirty guards for covered ticket/invoice/payment/dispatch forms; ambiguous create needs reconciliation. FFPRO 9806921: transaction/import edit discard guard. Academy 3bc482b: serialize autosave and guard sidebar/new course navigation; exact late-edit handling. Tiquet 76ab732: browser expected-account/user headers checked against actual authenticated identity, generation-scoped requests/queued sync and stale-response handling. Scope guards do not replace server auth. Partial form coverage; full acceptance still required.

P1 dispositions {'SOURCE_CANDIDATE': 169, 'SOURCE_PARTIAL': 5, 'CONDITIONAL_BLOCKED': 2, 'CONDITIONAL_VALIDATION': 8, 'DRAFT_ONLY': 4, 'EXTERNAL_SCOPE': 6, 'VALIDATION_REQUIRED': 4}. P0 120 source-mapped, no current formal PASS. Prior recovery/commercial decision register still unresolved; full cold offline restart, lost-device administrative exception, commercial cancellation/compensation, conditional integrations, exact scope/rollback verification remain outstanding. No unsupported or unapproved changes to authentication, financial authority, live providers or storage. Related repos remain outside current release scope. Acer latest observed 187128624/959786032 KiB (~19.50%) free, below >25% gate.

| Component | Exact candidate before documentation commit | Behind last observed main |
|---|---|---:|
| Hub+Workforce | `c948289ca06016ca1b522f8a3a5017d3be30a08d` | 0 |
| Academy | `3bc482b243e131ec40da4027098de5986a772d4d` | 0 |
| POS | `5a0983df5d68ca9f618c62c5c7edeb3ce947ddf6` | 0 |
| Tiquet | `76ab732522a16f223219374cd7ea272c93ef094d` | 0 |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` | 0 |
| Marketing | `716965697974cdca178c921090f06804b77f0a70` | 0 |
| FFPRO | `9806921350f3338671ac92ba03355512abe8bd9d` | 0 |

No compile, functional tests, builds, migrations, registry activation, remote publication or deployment performed. All current acceptance NOT RUN. No new spend. G01–G05 remain open overall; G06–G13 pending. Preserve prior branches, no force push or production change.

## Approved policy implementation continuation

Founder approved all three recovery/commercial policies for isolated staging. 19 source commits since bd024e9. Hub/Website/Tiquet/FFPRO implement durable commitment and exact downstream lineage; POS/Hub implement cold offline grant/vault and independent lost-device review, approval and compensation receipt. Final scope fixes reject changed cashier/tenant and require post-expiry count; Tiquet pins committed minor-unit value; prior commitments survive disabling creation pilot. Patch assertions were corrected before commits; diff checks only. No runtime proof.

| Component | Exact source before checkpoint commit | Behind last observed main |
|---|---|---:|
| Hub+Workforce | `54e71b5df0f082e1ed4ce767167177aa7bc0dc9a` | 0 |
| Academy | `3bc482b243e131ec40da4027098de5986a772d4d` | 0 |
| POS | `b3e4cc47c64f538f96dea691fa63cb47e2b036e4` | 0 |
| Tiquet | `2cc6fa25339142f67c86866ba665136574b3c17a` | 0 |
| Website | `2134c8cd81557bf86f2dba4053d740ec74565386` | 0 |
| Marketing | `716965697974cdca178c921090f06804b77f0a70` | 0 |
| FFPRO | `6d20d2470d77877287c363b1a4277d14ddabad99` | 0 |

318 acceptance cases remain mapped; no formal acceptance PASS. Remaining work: source parity/legacy coverage, specialist activation, conditional integration scope, browser/DB/API/security/concurrency and migration acceptance, rollback, backup and capacity gates. Actual commercial cancellation/financial compensation not automated. Browser keys not hardware attestation, offline revocation/hostile clock limitations. Acer last observed 186883356/959786032 KiB (19.47%) available, fails >25% gate. No builds, tests, migrations, pushes, deployment, spend or external communication. G01–G05 open; G06–G13 pending.

## Continuation — workspace and specialist source improvements

POS 96a55c8: expected authenticated user header on main API requests, reset stale selection fields, tab-history record hint restored only after same user/tenant permission check, new launch/manual navigation/sign-out/demo/401 clear hint. Updated prior VM fixture and authored two regression cases; not executed. First patch assertion failed without writes; corrected and committed.
Hub 8f51e60: exact source-pinned specialist import via fresh MFA, bounded atomic transaction, matching existing historical versions reused; differing or ambiguous names fail closed; no automatic assignments or tool effects. Authored registry idempotence/atomicity test, not run.
Hub 89909c7: reauth-only workspace switch under named pilot with all four Hub product binding flags; current session revoked before explicit password/Google workspace selection. Same-origin expected identity, stale-tab storage notification and session polling. No new session or MFA transfer. Other apps, legacy sessions, stale-tab in-flight calls and browser storage failure require exact validation.

P1 dispositions {'SOURCE_CANDIDATE': 169, 'SOURCE_PARTIAL': 9, 'CONDITIONAL_BLOCKED': 2, 'CONDITIONAL_VALIDATION': 8, 'EXTERNAL_SCOPE': 6, 'VALIDATION_REQUIRED': 4}. All 318 formal cases still NOT RUN. Specialist activation remains owner-MFA gated; existing unrelated app scope and conditional integrations not changed. No new spend, builds, tests, migrations, publication or production changes. Acer previous observed available 186907548/959786032 KiB (~19.47%), below >25%.

| Component | Exact source before documentation commit | Behind last observed main |
|---|---|---:|
| Hub+Workforce | `89909c76d7b77a16fba75b427fea5ccf1e35733d` | 0 |
| Academy | `3bc482b243e131ec40da4027098de5986a772d4d` | 0 |
| POS | `96a55c8010e1cd631d264b2c1a8b77e9d4b53882` | 0 |
| Tiquet | `2cc6fa25339142f67c86866ba665136574b3c17a` | 0 |
| Website | `2134c8cd81557bf86f2dba4053d740ec74565386` | 0 |
| Marketing | `716965697974cdca178c921090f06804b77f0a70` | 0 |
| FFPRO | `6d20d2470d77877287c363b1a4277d14ddabad99` | 0 |

## Continuation — module isolation, campaign drafts and capacity assessment

Hub c74ae81: main views, individual product cards and toolbar modules isolated with React boundaries; generic fallback, explicit retry, no write replay. Marketing 8bcb60f: campaign draft/busy guards, desktop/mobile navigation, identity-keyed remount, native beforeunload. These are source implementations, not runtime acceptance. Added two acceptance scenarios; corrected stale P1 disposition footer; counts {'SOURCE_CANDIDATE': 169, 'SOURCE_PARTIAL': 9, 'CONDITIONAL_BLOCKED': 2, 'CONDITIONAL_VALIDATION': 8, 'EXTERNAL_SCOPE': 6, 'VALIDATION_REQUIRED': 4}.

Acer connector briefly offline then recovered. Read-only capacity observation: 186717124/959786032 KiB available; >25% gate fails, I/O some avg60 36.36%, RAM 5117 MiB available, swap 1877/2047 MiB used; single observation only. Docker capacity query stalled; stopped own diagnostic, no cleanup. Capacity decision report added. No builds, tests, migrations, live integrations, registry activation, publication, expenditure or deployment. Conditional integrations and full feature coverage remain open.

| Component | Exact source before checkpoint commit | Behind last observed main |
|---|---|---:|
| Hub+Workforce | `c74ae81d5e06fab82873af6a3199d74544ee4b68` | 0 |
| Academy | `3bc482b243e131ec40da4027098de5986a772d4d` | 0 |
| POS | `96a55c8010e1cd631d264b2c1a8b77e9d4b53882` | 0 |
| Tiquet | `2cc6fa25339142f67c86866ba665136574b3c17a` | 0 |
| Website | `2134c8cd81557bf86f2dba4053d740ec74565386` | 0 |
| Marketing | `8bcb60f2fa3bdddeb5215d9e7a1dd8e72f69a825` | 0 |
| FFPRO | `6d20d2470d77877287c363b1a4277d14ddabad99` | 0 |

## Continuation — pre-cash validation and commercial downgrade protection

POS 737b2de: refresh shared device before legacy offline cash modal, validate four-decimal quantities and two-decimal positive cash before confirmation, enforce precision server-side on new receipts without changing exact historical replay; cold checkout validates reserved quantity and catalogue price/tax before cash confirmation, lost-device cash count cent precision. Tiquet 0f81a60: missing CRM conversion receipt/incomplete commitment fields fail closed before planning; fingerprint downgrade rejected. Added two fixture tests and three acceptance scenarios, none run. Hub 5197aff adds read-only capacity script; no runtime qualification.

Acer remains below disk and I/O thresholds; second Dell not connected in available Desktop Commander device list. No alternative staging target selected or configured. Conditional MKT-021/E2E-003/E2E-008/E2E-009 still need explicit interface applicability and credentials; no unapproved external calls or financial/customer record writes. QA002, UX017, UX039 remain source/acceptance gaps. The current scope is not frozen; no formal acceptance, compile, build, migration, publication, expenditure or production action. Avoid creating unrelated feature work; next focus exact remaining source scope and readiness for consolidated validation.

| Component | Exact source before checkpoint commit | Behind last observed main |
|---|---|---:|
| Hub+Workforce | `5197aff908b3e385c945c06c5a1e2e57e6ec3957` | 0 |
| Academy | `3bc482b243e131ec40da4027098de5986a772d4d` | 0 |
| POS | `737b2de224d763cae0c1e45c09017be4d226486c` | 0 |
| Tiquet | `0f81a60e179ea68915fce4df14be885bdc2016fa` | 0 |
| Website | `2134c8cd81557bf86f2dba4053d740ec74565386` | 0 |
| Marketing | `8bcb60f2fa3bdddeb5215d9e7a1dd8e72f69a825` | 0 |
| FFPRO | `6d20d2470d77877287c363b1a4277d14ddabad99` | 0 |

## Continuation — manual Marketing handoff and conditional scope

Tiquet 8af4278/359c0e5: exact manual reference, scoped lookup, additive durable claim table, transaction-level duplicate prevention, existing client required, exact creation receipt and UI precheck. Marketing bf6377b: copy exact ID and explain manual claim. Two helper regression fixtures written, not run. Manual origin and consent remain staff declarations, one claim per enquiry; not automated. Drive existing approval-bound source confirmed; POS finance and Marketing recipients not established. Proposed explicit conditional deferrals documented, not approved. No credentials or live providers used. QA002/UX017/UX039 remain open; no freeze or formal acceptance. Previous capacity blocker remains; no new host verification.

| Component | Exact source before documentation commit | Behind last observed main |
|---|---:|---:|
| Hub+Workforce | `a8ac1f89c5a97721dd912ac55de5f8b809c2b7e1` | 0 |
| Academy | `3bc482b243e131ec40da4027098de5986a772d4d` | 0 |
| POS | `737b2de224d763cae0c1e45c09017be4d226486c` | 0 |
| Tiquet | `359c0e59ce90dd8ff4613736508442979027c700` | 0 |
| Website | `2134c8cd81557bf86f2dba4053d740ec74565386` | 0 |
| Marketing | `bf6377b4b8d3a5917525c9fa9816b534a960a2cb` | 0 |
| FFPRO | `6d20d2470d77877287c363b1a4277d14ddabad99` | 0 |

## Continuation — exact handoff retry, scoped search and build inputs

Tiquet 81f4944: canonical request fingerprint on manual handoff claim, replay only same actor/client/job/body with existing scoped job, no repeated post-creation actions. Both UI create paths check exact receipt. Added source fixture, not run. Hub 1b5db7f: expected browser scope headers required on search/notifications, short-lived HMAC record intent bound to session/product/record, corrected fetch Response type. Existing ordinary app launch unchanged; old unsigned record deep links intentionally denied, browser and legacy fixtures require review.

Build input inventory pins tracked manifest/lockfile/Dockerfile/workflow/schema/migration Git blobs to exact seven source revisions, before docs-only checkpoint. P0 disposition totals corrected: {'CANDIDATE': 77, 'CONDITIONAL': 4, 'GATE': 36, 'GAP': 3}. Source freeze NOT declared: mandatory parity and conditional scope decisions still outstanding, no implied approval from continue. Acer available 186752268/959786032 KiB (~19.46%), remains below gate. No compile, functional tests, builds, migrations, provider calls, publication, expenditure or production changes.

## Continuation — finite release acceptance register

Terminal Commands connected to Acer; Hub 6c80686 validates scoped record intent before provisioning, rechecks before issuing ticket, rejects inherited product keys and sets no-referrer/no-store. Source diff checked, tests NOT RUN. Seven exact source commits and 108 previously pinned Git build-input blobs reverified. New 318-case JSON register reconciled against existing index: {'ISOLATED_ACCEPTANCE': 258, 'SCOPE_DECISION': 12, 'RELEASE_GATE': 36, 'SOURCE_RECONCILIATION': 12}. All NOT_RUN. New consolidated G01–G13 sequence recorded. No deferrals approved, no source freeze or functional acceptance. Disk 19.46% available; below gate. No build, migration, remote write, cleanup, expenditure or production change.

## Continuation — source procedure reconciliation and POS native history

POS c432311, 6f0c936, 6060386: native scoped new-tab record locator and history restore after live identity/permission verification; no forced discard of active checkout; clear page hints on revocation. Regression fixtures authored, not run. Reviewed original 12 cases and moved nine to isolated acceptance as source candidates; QA-002, UX-006, UX-039 remain. Feature inventory captured 6,112 literal structural locators, of which 3,981 are unclassified at file suggestion level and 2,131 have file-level suggestions, not semantic mapping. POS delta after inventory captured and explicitly requires refresh. Updated exact seven revisions, all 108 tracked build blobs unchanged. Next-phase counts {'ISOLATED_ACCEPTANCE': 267, 'SCOPE_DECISION': 12, 'RELEASE_GATE': 36, 'SOURCE_RECONCILIATION': 3}. Disk 19.46% available, fails readiness threshold. No tests, build, migration, activation, remote publication, external transfer, expense or production change. No scope deferrals approved.

## Continuation — final navigation and pilot source reconciliation

Four application commits: Tiquet b1446b7, Marketing 3dbab64, FFPRO 3003457, Academy 5a2ee4f. Corrected initial script construction failure before successful separate patches. All runtime checks NOT RUN. UX-006/UX-039 routed to isolated acceptance. Legacy Hub view conditions match previously observed main; existing help service retained. Refreshed structural inventory {'api_route': 893, 'flag': 110, 'background': 207, 'test_declaration': 1909, 'ui_control': 2869, 'navigation': 125}, file suggestion status {'UNCLASSIFIED': 3981, 'FILE_LOCATOR_SUGGESTIONS': 2132}, remaining grouped non-test files 251. QA-002 remains genuine semantic parity gap, not accepted. Next phases {'ISOLATED_ACCEPTANCE': 269, 'SCOPE_DECISION': 12, 'RELEASE_GATE': 36, 'SOURCE_RECONCILIATION': 1}. Exact source and 108 unchanged build inputs recorded. Acer 19.46% free. No functional tests, build, migration, provider calls, activation, publication, spend or production changes. No scope deferrals approved.

## Continuation — QA-002 business-domain routing and calendar provider boundary

FFPRO 1061658: shared exact Google provider identity/scope verification across status, events, notifications, explicit create/delete; bounded provider requests; disconnected notifications return unavailable rather than empty success. Synthetic fixture authored, NOT RUN. No provider calls or changes to existing explicit write authority. Read-only sync remains separate. Read existing material receiver; signed technician job-cost path is not retail sales posting. QA-002 captured 251 files, domain-routed 251, unresolved manual files 0. Added 27 supplemental acceptance procedures linked to original cases; all NOT_RUN. Domain routing not handler-level proof; source inventory delta FFPRO recorded for refresh. 108 unchanged build inputs reverified. Disk 19.46%. No build, tests, migration, live external calls, publication, spend or production action. No scope deferrals approved.\n