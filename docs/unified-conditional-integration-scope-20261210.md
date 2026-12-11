# Conditional integration disposition — 10 December 2026 AST

Source review, not functional acceptance. No external calls or configuration changes.

| ID | Required boundary | Proposed release disposition |
|---|---|---|
| MKT-021 | Existing Marketing enquiry → authorised manual Tiquet job for selected existing client, exact reference claim per account | Include manual source candidate; auto-conversion remains deferred unless expressly required and separately verified |
| E2E-003 | Approved project → private Drive folder named by Tiquet number, exact verified project and approval identity | Include existing default-off source; isolated provider acceptance requires authorised private test root and credential broker |
| E2E-008 | Retail POS sales/refunds → finance | Defer automatic posting; no verified FFPRO receiving contract or approved retail accounting mapping. Preserve POS source ledger and FFPRO project ledger |
| E2E-009 | POS → Marketing | Defer automatic transfer; no verified consent or minimised receiver. Do not send raw customer IDs or refund reasons to Marketing |

Recommended release scope: preserve native app functionality, manual handoff, and existing gated provider adapters. Do not block all unrelated acceptance on unapproved optional automation. Founder must approve a deferral before any mandatory case is excluded from release acceptance. An approved deferral is not a PASS. P1 external repos, social provider readiness, broadcast/gateway approvals and specialist activation remain separately recorded. No mandatory feature is silently removed.

## REDTEAM and required acceptance
- Manual Marketing reference is a staff assertion, not source authentication. Require existing Tiquet client, exact scoped ID, transaction-level claim and retained tombstone even when a job is removed. Test concurrent duplicate, cross-account lookup denial, transaction rollback, stale session, malformed input and ambiguous save. One enquiry may require multiple legitimate jobs; current policy is one claim per enquiry, subsequent legitimate work requires separate explicit reconciliation. No automated customer lookup, creation or merge. No new claims outside authenticated jobs/new-request permission.
- Drive: exact approval/source proof, private root, only authorised owner, deterministic project marker, ambiguous response reconciliation, no public permissions, tenant-bound file reads. Existing source already implements controls; no provider credentials examined or used.
- POS finance: approved chart/accounting mapping, tax/refund/cost semantics, event-time identity, durable exact acknowledgment, idempotent reversal, independently reconciled totals before posting. Generic HTTP 2xx is not evidence of financial posting.
- POS marketing: approved data minimisation and lawful consent, aggregate-first, no customer or refund reason payload, exact recipient workspace, withdrawal and retention handling. Do not route existing generic sale events to Marketing as-is.

## Gate status
Candidate source continues to be reviewed. G03 feature parity and G05 source freeze cannot be asserted until unresolved mandatory scope and the exact candidate dependency inventory are reconciled. G06–G13 remain pending. No new spend, production cutover, migration, live provider calls, external communications or functional test execution.

## Existing job-material integration distinction
FFPRO /api/platform/pos/job-cost accepts the specific signed technician.stock_used event, verifies per-tenant credential, exact project/job, currency and FIFO cost evidence. This is not a generic sale/refund receiver. Preserve and test this existing native integration. No decision to defer it. E2E-008 automatic retail sale/refund posting remains unresolved.
