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
