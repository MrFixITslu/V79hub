# V79 unified suite — P0 source crosswalk

Scope: 120 P0 cases (88 of 278 original + 32 of 40 additional checks). Original source: Downloads/vision79-unified-suite.zip, src/data/masterChecklist278.ts; additional IDs: V79-Unified-Experience-Acceptance-Register.md (lines 2558–2797). The additional 40-case register is not in the Acer checkout. This is a candidate-routing and gap register, NOT formal feature certification. Every case remains NOT RUN for this unified release. CANDIDATE means relevant source located, not all behavior proven; CONDITIONAL means integration applicability/authorization unresolved; GAP means material source/coverage gap; POLICY means unresolved business decision; GATE means acceptance/operational prerequisite. No test results invented.

Prototype ZIP SHA256: 47fd6e77ec0825a3f6f4218ef512b70ab0a82c95b897707571b034d1b6d97d0a

| App | exact source SHA before documentation commit |
|---|---|
| Hub | `d66c5fa92a5cca29f687cbdacbc03bfd08a5cc89` |
| Academy | `2076c1b5737e784f955eecece67cf5a317906a35` |
| POS | `14d6734c30a691fac49e3c744a0f853afb3702f0` |
| Tiquet | `d73a757937dbca6a05cab14f6ab6ea79d9ef1cc9` |
| Website | `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3` |
| Marketing | `5eb1e2d12f9cbe56b7034dabfb82373e69ef46ac` |
| FFPRO | `99835c36f7e7668a15569488fb9ad2f731bc6ec4` |
| Workforce | `7a938fcafa34dad88063291201413df2b35c09c0` |

| Case | Title | Disposition | Owning area | Source/test locator | Remaining requirement |
|---|---|---|---|---|---|
| HUB-003 | App access | CANDIDATE | Hub | server.ts, tests/entitlement-validation.test.mjs, tests/pos-provisioning.test.mjs | Candidate locator; integrated acceptance pending |
| HUB-007 | Tenant provisioning | CANDIDATE | Hub | server.ts, tests/entitlement-validation.test.mjs, tests/pos-provisioning.test.mjs | Candidate locator; integrated acceptance pending |
| HUB-012 | Login | CANDIDATE | Hub | server.ts, tests/admin-mfa-flow.test.mjs, tests/google-login-verifier.test.mjs, tests/session-lifetime.test.mjs | Candidate locator; integrated acceptance pending |
| HUB-013 | Mandatory MFA | CANDIDATE | Hub | server.ts, tests/admin-mfa-flow.test.mjs, tests/google-login-verifier.test.mjs, tests/session-lifetime.test.mjs | Candidate locator; integrated acceptance pending |
| HUB-014 | Customer MFA | CANDIDATE | Hub | server.ts, tests/admin-mfa-flow.test.mjs, tests/google-login-verifier.test.mjs, tests/session-lifetime.test.mjs | Candidate locator; integrated acceptance pending |
| HUB-015 | Google login | CANDIDATE | Hub | server.ts, tests/admin-mfa-flow.test.mjs, tests/google-login-verifier.test.mjs, tests/session-lifetime.test.mjs | Candidate locator; integrated acceptance pending |
| HUB-017 | Session lifecycle | CANDIDATE | Hub | server.ts, tests/admin-mfa-flow.test.mjs, tests/google-login-verifier.test.mjs, tests/session-lifetime.test.mjs | Candidate locator; integrated acceptance pending |
| HUB-019 | Plans and billing | CANDIDATE | Hub | server/billing-contract.mjs, tests/manual-payment-contract.test.mjs | Approved pricing catalogue; exact plan and provider lifecycle acceptance pending |
| HUB-024 | Manual billing | CANDIDATE | Hub | server/billing-contract.mjs, tests/manual-payment-contract.test.mjs | Approved pricing catalogue; exact plan and provider lifecycle acceptance pending |
| HUB-025 | Billing lifecycle | CANDIDATE | Hub | server/billing-contract.mjs, tests/manual-payment-contract.test.mjs | Approved pricing catalogue; exact plan and provider lifecycle acceptance pending |
| HUB-032 | Audit and persistence | CANDIDATE | Hub | server.ts, tests/session-persistence.test.mjs | Candidate locator; integrated acceptance pending |
| TIQ-012 | Delivery review | CANDIDATE | Tiquet | server/index.js, server/tiquetPlanningOutbox.js, tests/workflow-commercial-candidate.test.mjs | Candidate locator; integrated acceptance pending |
| TIQ-013 | Project handoff | CANDIDATE | Tiquet | server/index.js, server/tiquetPlanningOutbox.js, tests/workflow-commercial-candidate.test.mjs | Candidate locator; integrated acceptance pending |
| TIQ-016 | Invoice | CANDIDATE | Tiquet | server/index.js, server/paymentReconciliation.js, server/invoiceDocuments.js | Candidate locator; integrated acceptance pending |
| TIQ-017 | Payment ledger | CANDIDATE | Tiquet | server/index.js, server/paymentReconciliation.js, server/invoiceDocuments.js | Candidate locator; integrated acceptance pending |
| TIQ-018 | Payment negatives | CANDIDATE | Tiquet | server/index.js, server/paymentReconciliation.js, server/invoiceDocuments.js | Candidate locator; integrated acceptance pending |
| TIQ-020 | File authorisation | CANDIDATE | Tiquet | server/security.js, tests/hubSessionBinding.test.js, tests/security.test.cjs | Candidate locator; integrated acceptance pending |
| TIQ-028 | Users and roles | CANDIDATE | Tiquet | server/security.js, tests/hubSessionBinding.test.js, tests/security.test.cjs | Candidate locator; integrated acceptance pending |
| FIN-020 | Costing categories | CANDIDATE | FFPRO | server/tiquetProjectCosts.js, server/tiquetPlanningLifecycle.js, tests/tiquetPlanningLifecycle.test.js | Preserve prior scoped commercial evidence; new integrated lifecycle acceptance pending |
| FIN-023 | Deposit | CANDIDATE | FFPRO | server/tiquetProjectCosts.js, server/tiquetPlanningLifecycle.js, tests/tiquetPlanningLifecycle.test.js | Preserve prior scoped commercial evidence; new integrated lifecycle acceptance pending |
| FIN-025 | Delivery review | CANDIDATE | FFPRO | server/tiquetProjectCosts.js, server/tiquetPlanningLifecycle.js, tests/tiquetPlanningLifecycle.test.js | Preserve prior scoped commercial evidence; new integrated lifecycle acceptance pending |
| FIN-027 | Auto closure | CANDIDATE | FFPRO | server/tiquetProjectCosts.js, server/tiquetPlanningLifecycle.js, tests/tiquetPlanningLifecycle.test.js | Preserve prior scoped commercial evidence; new integrated lifecycle acceptance pending |
| FIN-032 | File security | CANDIDATE | FFPRO | server/routes/files.js, tests/security.test.js | Malformed UUID fix present in ancestry; scoped historical 10/10 security log; current exact acceptance and prior fixture restrictions remain |
| POS-005 | Locations and roles | CANDIDATE | POS | apps/api/src/modules/registers/routes.ts, apps/api/src/modules/team/routes.ts | Candidate locator; integrated acceptance pending |
| POS-006 | Register open | CANDIDATE | POS | apps/api/src/modules/registers/routes.ts, packages/domain/src/cash.test.ts | Late offline ledger separate from original receipt; multi-device closure acceptance outstanding |
| POS-013 | Register close | CANDIDATE | POS | apps/api/src/modules/registers/routes.ts, packages/domain/src/cash.test.ts | Late offline ledger separate from original receipt; multi-device closure acceptance outstanding |
| POS-015 | Returns/refunds | CANDIDATE | POS | apps/api/src/modules/sales/routes.ts, apps/api/src/modules/inventory/routes.ts, apps/api/src/modules/inventory/costing.test.ts | Candidate locator; integrated acceptance pending |
| POS-017 | Inventory ledger | CANDIDATE | POS | apps/api/src/modules/sales/routes.ts, apps/api/src/modules/inventory/routes.ts, apps/api/src/modules/inventory/costing.test.ts | Candidate locator; integrated acceptance pending |
| POS-018 | FIFO costing | CANDIDATE | POS | apps/api/src/modules/sales/routes.ts, apps/api/src/modules/inventory/routes.ts, apps/api/src/modules/inventory/costing.test.ts | Candidate locator; integrated acceptance pending |
| POS-031 | Layaway/deposits | CANDIDATE | POS | apps/api/src/modules/orders/routes.ts, apps/api/src/modules/payments/routes.ts | Candidate locator; integrated acceptance pending |
| POS-041 | Offline POS | CANDIDATE | POS | apps/api/public/cold-register.js, apps/api/src/modules/sync/routes.ts, apps/api/src/modules/sales/routes.ts | Signed four-hour scoped cold grant, encrypted local vault, nonexportable browser device key, reserved stock, exact cashier replay and closure implemented in source. Managed device qualification, migration, browser and tamper/replay acceptance NOT RUN |
| POS-042 | Payment provider | CANDIDATE | POS | apps/api/src/modules/payments/routes.ts, apps/api/src/modules/sales/routes.ts | Candidate locator; integrated acceptance pending |
| MKT-019 | Publishing outcomes | CANDIDATE | Marketing | src/lib/studioPublishingRoutes.ts, src/lib/deliveryRetry.ts, tests/studioPublicationBridge.test.ts | Candidate locator; integrated acceptance pending |
| MKT-021 | Lead handoff | CONDITIONAL | Marketing/Tiquet | server/marketingHandoff.js; src/components/JobRequestForm.tsx | Durable manual claim and exact same actor/client/job/request fingerprint retry implemented; no repeat post-create actions, changed or deleted claims fail closed. Automated source/consent remains unverified; NOT RUN. |
| ACA-002 | Learner access | CANDIDATE | Academy | src/lib/learnerAccounts.ts, src/lib/academyHubSso.ts, src/lib/verifiedLearnerLink.test.ts | Verified link feature disabled until paired validation |
| ACA-003 | Hub access boundary | CANDIDATE | Academy | src/lib/learnerAccounts.ts, src/lib/academyHubSso.ts, src/lib/verifiedLearnerLink.test.ts | Verified link feature disabled until paired validation |
| ACA-004 | Authoring access | CANDIDATE | Academy | server.ts, src/lib/courseBuilderDb.test.ts | Candidate locator; integrated acceptance pending |
| ACA-014 | Publish website mode | CANDIDATE | Academy | server.ts, tests/academy-publish-ui-target-contract.test.mjs | Candidate locator; integrated acceptance pending |
| ACA-027 | Learner isolation | CANDIDATE | Academy | src/lib/learnerAccounts.ts, src/lib/academyHubSso.ts, src/lib/verifiedLearnerLink.test.ts | Verified link feature disabled until paired validation |
| WEB-006 | Admin authentication | CANDIDATE | Website | server.ts, tests/hub-admin-sso.test.ts, tests/production.test.ts | Candidate locator; integrated acceptance pending |
| WEB-009 | Paid course approval | CANDIDATE | Website | server.ts, tests/hub-admin-sso.test.ts, tests/production.test.ts | Candidate locator; integrated acceptance pending |
| AI-014 | Owner approval | CANDIDATE | Hub | server/workforce-action-routes.mjs, server/agent-approval-audit-chain.mjs, server/workforce-specialist-delivery.mjs | Hub approval/task authority; actual independent worker receipt and rollback acceptance pending |
| AI-015 | Role denial | CANDIDATE | Hub | server/workforce-action-routes.mjs, server/agent-approval-audit-chain.mjs, server/workforce-specialist-delivery.mjs | Hub approval/task authority; actual independent worker receipt and rollback acceptance pending |
| AI-016 | Work item execution | CANDIDATE | Hub | server/workforce-action-routes.mjs, server/agent-approval-audit-chain.mjs, server/workforce-specialist-delivery.mjs | Hub approval/task authority; actual independent worker receipt and rollback acceptance pending |
| AI-017 | Task delivery | CANDIDATE | Hub | server/workforce-action-routes.mjs, server/agent-approval-audit-chain.mjs, server/workforce-specialist-delivery.mjs | Hub approval/task authority; actual independent worker receipt and rollback acceptance pending |
| AI-020 | Rollback proposal | CANDIDATE | Hub | server/workforce-action-routes.mjs, server/agent-approval-audit-chain.mjs, server/workforce-specialist-delivery.mjs | Hub approval/task authority; actual independent worker receipt and rollback acceptance pending |
| AI-022 | Audit ledger | CANDIDATE | Hub | server/workforce-action-routes.mjs, server/agent-approval-audit-chain.mjs, server/workforce-specialist-delivery.mjs | Hub approval/task authority; actual independent worker receipt and rollback acceptance pending |
| E2E-001 | Lead to ticket | CANDIDATE | Website | server.ts, server/tiquet-receipt.mjs | Approved Website conversion plus manual Marketing reference; verify paired Tiquet |
| E2E-002 | Ticket to project | CANDIDATE | Tiquet | server/tiquetPlanningOutbox.js | Verify exact FFPRO project/acknowledgement |
| E2E-003 | Drive folder | CONDITIONAL | Hub | server/workforce-workspace.mjs; server/workforce-actions.mjs; server.ts | Existing exact approved project receipt, stable project property, private root/owner checks and reconciliation on uncertain creation. Requires owner-approved Drive.file connection, private staging root, flags and exact provider acceptance. No live folder actions. |
| E2E-004 | Project cost to quote | CANDIDATE | FFPRO | server/tiquetProjectCosts.js | Exact EC$ amounts and margin approval; durable distributed commitment policy unresolved |
| E2E-005 | Delivery acceptance | CANDIDATE | FFPRO | server/tiquetPlanningLifecycle.js | Verify both apps and customer delivery approval |
| E2E-006 | Invoice to cash | CANDIDATE | Tiquet | server/paymentReconciliation.js | Verify exact receipt and outstanding balances |
| E2E-007 | Close lifecycle | CANDIDATE | Tiquet | server/tiquetPlanningClosure.js | Verify exact closed receipt and retry |
| E2E-008 | POS to finance | CONDITIONAL | POS/FFPRO | apps/api/src/modules/sales/routes.ts; apps/api/src/lib/outbox-delivery.ts | POS sale/refund events exist. No verified FFPRO receiver for retail sales/refunds, accounting mapping or exact receipt; preserve separate ledgers and no automatic posting until approved. Existing signed technician.stock_used FIFO job-material receiver confirmed; distinct from retail sale/refund integration. Native job-material acceptance included QA2-FIN-08/QA2-POS-01. |
| E2E-009 | POS to marketing | CONDITIONAL | POS/Marketing | apps/api/src/modules/sales/routes.ts; apps/api/src/lib/outbox-delivery.ts | POS raw sale/refund data includes customer ID or refund reason; no verified privacy-minimised receiver/consent contract. No endpoint configured or customer sharing performed. |
| E2E-010 | Academy website sync | CANDIDATE | Academy | tests/academy-publish-ui-target-contract.test.mjs | Verify linked course and price in Website and Hub |
| E2E-011 | Entitlement revocation | CANDIDATE | Hub | server.ts | Verify cross-product entitlement revocation |
| E2E-012 | Event duplicate | CANDIDATE | Hub | server/business-events.mjs | Verify ordering and idempotency in all owning services |
| E2E-013 | Event auth | CANDIDATE | Hub | server.ts | Verify signed events and negative cases across apps |
| E2E-014 | Downstream outage | CANDIDATE | Tiquet | server/tiquetPlanningOutbox.js | Verify outage and durable pending receipt |
| E2E-015 | Cross-tenant end-to-end | CANDIDATE | Hub | server.ts | Complete two distinct lead-to-cash flows across products |
| E2E-016 | Reconciliation | CANDIDATE | Hub | src/components/HubOverview.tsx | Reconcile period/currency/source IDs across apps |
| QA-001 | Release inventory | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-002 | Feature inventory gap | GAP | Release QA | docs/unified-318-case-scope-20261210.md; docs/unified-build-input-inventory-20261210.json; docs/unified-feature-surface-inventory-20261210.json; docs/unified-feature-reconciliation-queue-20261210.md; docs/unified-feature-domain-reconciliation-20261210.json | 251 captured non-test files: 251 assigned domain review routes, 0 require manual classification; 27 supplemental procedures linked to original case IDs. Handler-level and dynamic reachability remain unverified. FFPRO provider identity fix requires inventory delta refresh. |
| QA-003 | Role matrix | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-004 | IDOR isolation | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-005 | Input validation | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-006 | CSRF/CORS | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-007 | Cookie and token security | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-008 | Transport | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-009 | Proxy and internal network | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-010 | Persistence | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-011 | Migration | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-012 | Error handling | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-013 | Accessibility | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-014 | Responsive UI | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-015 | Performance | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-016 | Backup capture | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-017 | Restore | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-018 | Rollback | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-019 | Infrastructure readiness | GATE | Infrastructure | Readiness gate | Latest recorded Acer disk capacity below 25% free; target must be measured before staging/build |
| QA-020 | CI/CD | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-021 | Cutover approval | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-022 | Post-release smoke | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-023 | Monitoring | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-024 | Log review | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| QA-025 | Cleanup | GATE | Release QA | Acceptance register / exact release evidence | Deferred to consolidated verification; do not infer PASS from earlier component checks |
| UX-001 | Baseline source provenance | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-002 | PR reconciliation | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-003 | Release workflow guard | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-004 | Immutable artefact | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-007 | Denied direct route | CANDIDATE | Hub | server.ts, tests/security-contract.test.mjs | Cross-product and browser acceptance required, not only Hub |
| UX-009 | Draft tenant segregation | CANDIDATE | Hub | src/App.tsx | Hub stale response/notification guards implemented; all apps and drafts still need browser coverage |
| UX-010 | Stale response race | CANDIDATE | Hub | src/App.tsx | Hub stale response/notification guards implemented; all apps and drafts still need browser coverage |
| UX-011 | Session expiration and revocation | CANDIDATE | Hub | server.ts, tests/security-contract.test.mjs | Cross-product and browser acceptance required, not only Hub |
| UX-012 | MFA and step-up | CANDIDATE | Hub | server.ts, tests/security-contract.test.mjs | Cross-product and browser acceptance required, not only Hub |
| UX-013 | Entitlement enforcement | CANDIDATE | Hub | server.ts, tests/security-contract.test.mjs | Cross-product and browser acceptance required, not only Hub |
| UX-014 | Tenant and customer IDOR | CANDIDATE | Hub | server.ts, tests/security-contract.test.mjs | Cross-product and browser acceptance required, not only Hub |
| UX-015 | Client portal isolation | CANDIDATE | Hub | server/customer-portal.mjs | Existing client mapping boundary; two-client acceptance pending |
| UX-016 | Permission matrix | CANDIDATE | Hub | server.ts, tests/security-contract.test.mjs | Cross-product and browser acceptance required, not only Hub |
| UX-017 | Cross-module search privacy | CANDIDATE | Hub | server.ts; src/components/CommandPalette.tsx | Original procedure is forbidden metadata search, pagination, autocomplete and direct result link. Five minimal scoped adapters and signed record intent are implemented; no implicit authority or requirement to expose every record type. Test denial, unavailability, enumeration and privacy against exact candidate. |
| UX-018 | Notification privacy | CANDIDATE | Hub | src/App.tsx | Hub stale response/notification guards implemented; all apps and drafts still need browser coverage |
| UX-019 | Assistant knowledge separation | CANDIDATE | Hub | server/customer-help.mjs, src/components/CustomerHelp.tsx | Read-only reviewed help; no live account record access; test injection and workspace change |
| UX-020 | Assistant injection resistance | CANDIDATE | Hub | server/customer-help.mjs, src/components/CustomerHelp.tsx | Read-only reviewed help; no live account record access; test injection and workspace change |
| UX-021 | Workforce authority | CANDIDATE | Workforce | agent-service/src/workforce-governance.ts, agent-service/tests/quality-review-skill.test.ts | Actual active registry, authority, independent role/approval verification pending |
| UX-022 | Gateway origin and request integrity | CANDIDATE | Hub | server.ts, tests/security-contract.test.mjs | Cross-product and browser acceptance required, not only Hub |
| UX-023 | Content and dependency security | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-024 | Secure files | CANDIDATE | FFPRO | server/routes/files.js, tests/security.test.js | Also verify Tiquet, Hub portal and Academy files |
| UX-025 | Event delivery and deduplication | CANDIDATE | Hub | server/business-events.mjs | Cross-service exact receipt and ordering acceptance pending |
| UX-026 | Commercial controls | CANDIDATE | Hub/Website/Tiquet/FFPRO | server/customer-portal.mjs, server/approvedConversion.js, server/tiquetPlanningOutbox.js, server/routes/tiquetPlanning.js | Approved durable commitment, stable event, provider/customer distinction, signed downstream verification, immutable contract value and review evidence implemented in source. Actual cancellation or financial compensation not automated. Cross-service and downgrade acceptance NOT RUN |
| UX-027 | POS concurrency and offline | CANDIDATE | POS/Hub | apps/api/src/modules/sync/lostDeviceRecovery.ts, apps/api/public/recovery-manager.js, operations/customer-portals.js | Independent cashier/manager/founder separation, post-expiry count, exact signed incident approval, ledger adjustment and closure obligation implemented in source. Physical segregation, migration, DB concurrency and browser acceptance NOT RUN |
| UX-028 | Provider isolation | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-034 | Database isolation | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-035 | Data migration rehearsal | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-036 | Backup and isolated restore | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-037 | Rollback and forward compatibility | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-038 | Audit and observability | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |
| UX-039 | Pilot release controls | CANDIDATE | Hub | src/App.tsx, server.ts, .env.example | Source comparison to previously observed Hub main 1955ecb confirms all eight legacy view-render conditions unchanged; default-off named pilot flags verified in env example, ordinary launch retained. Existing authenticated help API predates pilot and must remain available; pilot widget hidden when off. Not a full pixel/UI equivalence assertion. Exact image, effective config, legacy smoke and rollback rehearsal required. NOT RUN. |
| UX-040 | Production read-only smoke | GATE | Release QA | Acceptance register / exact release evidence | Consolidated gate; prior evidence only reusable at exact scope |

## Disposition totals


## Release decision

G01–G05 remain open: 120 P0 cases mapped, not accepted; 198 P1 cases and any newly discovered gaps remain in full register. Do not start final image freeze until material implementation/policy gaps and source reconciliation are resolved. Prior checkpoint 055 and 060 provide scoped integration evidence and outstanding commercial-policy decision. Separate operational acceptance/approval gates G06–G13 remain open.
Disposition totals after detailed review: CANDIDATE=79, CONDITIONAL=4, GAP=1, GATE=36
