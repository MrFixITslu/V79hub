# Static candidate route and UI source inventory

Tracked literal routes and UI/source file locators only. Dynamic routes, prefixes, authorisation, feature flags and actual runtime reachability require review. No credentials or runtime data.

| App | Literal route declarations | UI source locators |
|---|---:|---:|
| Hub | 208 | 49 |
| Academy | 113 | 31 |
| POS | 116 | 44 |
| Tiquet | 149 | 24 |
| Website | 123 | 60 |
| Marketing | 96 | 28 |
| FFPRO | 109 | 76 |
| Workforce | 209 | 47 |

## Hub — `669dcec31a4d123a33df506a716e159f435f2add`

| Method | Literal route | Source |
|---|---|---|
| GET | `/health` | `agent-service/src/index.ts:43` |
| GET | `/api/agent/specialists` | `agent-service/src/index.ts:68` |
| GET | `/api/agent/executive-structure` | `agent-service/src/index.ts:74` |
| GET | `/api/agent/capabilities` | `agent-service/src/index.ts:79` |
| POST | `/api/policy/check` | `agent-service/src/index.ts:105` |
| POST | `/api/agent/evidence` | `agent-service/src/index.ts:122` |
| POST | `/api/agent/investigate` | `agent-service/src/index.ts:142` |
| POST | `/api/agent/executive-handoff` | `agent-service/src/index.ts:164` |
| POST | `/api/agent/executive-preview` | `agent-service/src/index.ts:182` |
| POST | `/api/agent/development-proposal` | `agent-service/src/index.ts:206` |
| POST | `/api/agent/chat` | `agent-service/src/index.ts:236` |
| GET | `/.well-known/jwks.json` | `server.ts:1658` |
| GET | `/api/health` | `server.ts:1662` |
| ALL | `/api/integrations/mcp/v1/apps` | `server.ts:1667` |
| POST | `/api/platform/entitlement/check` | `server.ts:1723` |
| POST | `/api/platform/session/status` | `server.ts:1752` |
| POST | `/api/platform/academy/session/consume` | `server.ts:1789` |
| POST | `/api/platform/academy/session/status` | `server.ts:1808` |
| POST | `/api/platform/session/consume` | `server.ts:1818` |
| POST | `/api/platform/events` | `server.ts:2034` |
| GET | `/api/admin/website-lead-events/:eventId` | `server.ts:2047` |
| GET | `/api/auth/google/config` | `server.ts:2472` |
| POST | `/api/auth/google/challenge` | `server.ts:2475` |
| POST | `/api/auth/google/login` | `server.ts:2491` |
| POST | `/api/auth/login` | `server.ts:2535` |
| POST | `/api/auth/mfa/complete-login` | `server.ts:2582` |
| POST | `/api/auth/register` | `server.ts:2632` |
| GET | `/api/onboarding/invitation` | `server.ts:2636` |
| POST | `/api/onboarding/invitation/accept` | `server.ts:2653` |
| GET | `/api/team-invitation` | `server.ts:2704` |
| POST | `/api/team-invitation/accept` | `server.ts:2724` |
| GET | `/api/auth/recovery-status` | `server.ts:2827` |
| POST | `/api/auth/password-reset/request` | `server.ts:2832` |
| POST | `/api/auth/password-reset/complete` | `server.ts:2867` |
| GET | `/api/auth/me` | `server.ts:2896` |
| POST | `/api/workspace-search/:product` | `server.ts:2912` |
| GET | `/api/auth/session-status` | `server.ts:2973` |
| POST | `/api/auth/activity` | `server.ts:2979` |
| POST | `/api/auth/logout` | `server.ts:2996` |
| GET | `/api/billing/summary` | `server.ts:3016` |
| POST | `/api/billing/manual/request` | `server.ts:3169` |
| GET | `/api/admin/billing/manual/orders` | `server.ts:3217` |
| POST | `/api/admin/billing/manual/orders/:orderId/confirm` | `server.ts:3231` |
| POST | `/api/admin/billing/manual/orders/:orderId/reject` | `server.ts:3290` |
| POST | `/api/billing/internal/order` | `server.ts:3359` |
| POST | `/api/billing/internal/capabilities` | `server.ts:3443` |
| POST | `/api/billing/internal/status` | `server.ts:3471` |
| GET | `/api/billing/orders` | `server.ts:3498` |
| POST | `/api/billing/checkout` | `server.ts:3522` |
| POST | `/api/billing/sandbox-test` | `server.ts:3586` |
| GET | `/api/billing/wipay/return` | `server.ts:3633` |
| GET | `/api/security/mfa/status` | `server.ts:3762` |
| POST | `/api/security/mfa/setup` | `server.ts:3774` |
| POST | `/api/security/mfa/confirm` | `server.ts:3803` |
| POST | `/api/security/mfa/disable` | `server.ts:3823` |
| GET | `/api/website-sso/authorize` | `server.ts:3877` |
| POST | `/api/website-sso/exchange` | `server.ts:3904` |
| POST | `/api/website-sso/introspect` | `server.ts:3919` |
| POST | `/api/website-sso/conversion-handoff` | `server.ts:3930` |
| POST | `/api/website-sso/revoke` | `server.ts:3939` |
| POST | `/api/platform/organization/rename` | `server.ts:3947` |
| GET | `/api/team/invitations` | `server.ts:3989` |
| POST | `/api/team/invitations` | `server.ts:4011` |
| POST | `/api/team/invitations/:id/revoke` | `server.ts:4111` |
| GET | `/api/admin/customers` | `server.ts:4240` |
| POST | `/api/admin/customers/:organizationId/provision` | `server.ts:4283` |
| PUT | `/api/admin/customers/:organizationId/plan` | `server.ts:4325` |
| POST | `/api/admin/customers/:organizationId/status` | `server.ts:4416` |
| GET | `/api/admin/audit` | `server.ts:4440` |
| GET | `/api/admin/onboarding/invitations` | `server.ts:4483` |
| POST | `/api/admin/onboarding/invitations` | `server.ts:4520` |
| POST | `/api/admin/onboarding/invitations/:id/revoke` | `server.ts:4607` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/pos/provision` | `server.ts:4628` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/ffpro/provision` | `server.ts:4668` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/tiquet/provision` | `server.ts:4710` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/marketing/provision` | `server.ts:4754` |
| GET | `/api/dashboard/summary` | `server.ts:4938` |
| GET | `/api/connections/status` | `server.ts:5013` |
| GET | `/api/admin/platform/overview` | `server.ts:5226` |
| POST | `/api/security/mfa/step-up` | `server.ts:5347` |
| GET | `/customer/portal/:organizationId` | `server.ts:5448` |
| GET | `/operations/centre` | `server.ts:5468` |
| GET | `/api/agent/model-settings` | `server.ts:5488` |
| PUT | `/api/agent/model-settings` | `server.ts:5489` |
| GET | `/workforce/command` | `server.ts:5574` |
| POST | `/internal/marketing-production/authorization` | `server.ts:5639` |
| GET | `/api/agent/sources/tiquet/metrics` | `server.ts:5662` |
| GET | `/api/agent/proposals/:proposalId/handoff` | `server.ts:5692` |
| POST | `/api/agent/proposals/:proposalId/marketing-draft` | `server.ts:5714` |
| GET | `/api/agent/proposals` | `server.ts:5763` |
| GET | `/api/agent/approval-audit-checkpoint` | `server.ts:5787` |
| POST | `/api/agent/proposals` | `server.ts:5799` |
| POST | `/api/agent/proposals/:proposalId/decision` | `server.ts:5842` |
| GET | `/api/agent/access` | `server.ts:5876` |
| POST | `/internal/agent/review-knowledge` | `server.ts:5915` |
| GET | `/internal/agent/snapshot` | `server.ts:5939` |
| POST | `/api/agent/chat` | `server.ts:5984` |
| GET | `/api/agent/specialist-integrations` | `server.ts:6058` |
| GET | `/api/agent/executive-structure` | `server.ts:6060` |
| POST | `/api/agent/executive-handoff` | `server.ts:6062` |
| POST | `/api/agent/executive-preview` | `server.ts:6064` |
| ALL | `/api/agent/workforce-briefings` | `server.ts:6069` |
| GET | `/api/agent/coo-workboard` | `server.ts:6077` |
| GET | `/api/apps/pos/launch` | `server.ts:6101` |
| GET | `/api/apps/academy/launch` | `server.ts:6147` |
| GET | `/api/apps/:product/launch` | `server.ts:6164` |
| GET | `/api/users` | `server.ts:6276` |
| POST | `/api/users` | `server.ts:6281` |
| PUT | `/api/users/:id` | `server.ts:6322` |
| DELETE | `/api/users/:id` | `server.ts:6437` |
| GET | `/api/ecosystem/apps` | `server.ts:6495` |
| PUT | `/api/ecosystem/apps/:id` | `server.ts:6556` |
| POST | `/api/ecosystem/apps` | `server.ts:6603` |
| GET | `/catalog` | `server/customer-help-routes.mjs:20` |
| POST | `/support/tickets` | `server/customer-help-routes.mjs:21` |
| GET | `/articles/:id` | `server/customer-help-routes.mjs:35` |
| GET | `/feedback/report` | `server/customer-help-routes.mjs:39` |
| POST | `/feedback` | `server/customer-help-routes.mjs:48` |
| POST | `/chat` | `server/customer-help-routes.mjs:63` |
| GET | `/api/operations-centre/customer-portals` | `server/customer-portal.mjs:400` |
| POST | `/api/operations-centre/customer-portals/care-decision` | `server/customer-portal.mjs:401` |
| GET | `/api/operations-centre/customer-portals/care-report` | `server/customer-portal.mjs:402` |
| POST | `/api/operations-centre/customer-portals/qualification` | `server/customer-portal.mjs:403` |
| POST | `/api/operations-centre/customer-portals/grant` | `server/customer-portal.mjs:404` |
| GET | `/api/operations-centre/customer-portals/crm-lead/:id` | `server/customer-portal.mjs:405` |
| POST | `/api/operations-centre/customer-portals/conversion-handoff` | `server/customer-portal.mjs:406` |
| POST | `/api/operations-centre/customer-portals/project-mapping` | `server/customer-portal.mjs:407` |
| POST | `/api/operations-centre/customer-portals/project` | `server/customer-portal.mjs:408` |
| POST | `/api/operations-centre/customer-portals/content` | `server/customer-portal.mjs:409` |
| GET | `/api/operations-centre/customer-portals/approved-files/:organizationId/:projectId` | `server/customer-portal.mjs:410` |
| POST | `/api/operations-centre/customer-portals/drive-preview` | `server/customer-portal.mjs:411` |
| POST | `/api/operations-centre/customer-portals/drive-attachment` | `server/customer-portal.mjs:412` |
| POST | `/api/operations-centre/customer-portals/attachment` | `server/customer-portal.mjs:413` |
| GET | `/api/customer-portal/:organizationId/attachments/:shareId` | `server/customer-portal.mjs:415` |
| POST | `/api/operations-centre/customer-portals/training` | `server/customer-portal.mjs:426` |
| GET | `/api/customer-portal/:organizationId/training` | `server/customer-portal.mjs:428` |
| POST | `/api/customer-portal/:organizationId/accept-proposal` | `server/customer-portal.mjs:432` |
| GET | `/api/customer-portal/:organizationId/content/:recordId` | `server/customer-portal.mjs:436` |
| GET | `/api/customer-portal/:organizationId` | `server/customer-portal.mjs:437` |
| GET | `/api/customer-portal/:organizationId/events` | `server/customer-portal.mjs:440` |
| POST | `/api/customer-portal/:organizationId/support` | `server/customer-portal.mjs:458` |
| GET | `/api/customer-portal/:organizationId/support-history` | `server/customer-portal.mjs:469` |
| POST | `/api/customer-portal/:organizationId/confirm-resolution` | `server/customer-portal.mjs:470` |
| POST | `/api/customer-portal/:organizationId/feedback` | `server/customer-portal.mjs:474` |
| GET | `/internal/evidence-gateway/owner-active` | `server/evidence-gateway-owner-bridge.mjs:18` |
| GET | `/api/agent/evidence-gateway/authorize` | `server/evidence-gateway-owner-bridge.mjs:23` |
| POST | `/api/agent/evidence-gateway/authorize` | `server/evidence-gateway-owner-bridge.mjs:32` |
| GET | `/api/agent/evidence-gateway/access` | `server/evidence-gateway-owner-bridge.mjs:48` |
| POST | `/api/agent/evidence-gateway/revoke` | `server/evidence-gateway-owner-bridge.mjs:52` |
| GET | `/` | `server/executive-governance.mjs:113` |
| POST | `/policy` | `server/executive-governance.mjs:122` |
| POST | `/` | `server/marketing-production-routes.mjs:6` |
| GET | `/api/operations-centre` | `server/operations-centre.mjs:219` |
| POST | `/api/operations-centre/transformation` | `server/operations-centre.mjs:220` |
| POST | `/api/operations-centre/drafts` | `server/operations-centre.mjs:221` |
| POST | `/api/operations-centre/decisions` | `server/operations-centre.mjs:222` |
| GET | `/api/operations-centre/employees` | `server/operations-centre.mjs:223` |
| POST | `/api/operations-centre/employee-grants` | `server/operations-centre.mjs:224` |
| GET | `/api/operations-centre/published-sops` | `server/operations-centre.mjs:228` |
| GET | `/api/operations-centre/knowledge-search` | `server/operations-centre.mjs:229` |
| GET | `/api/operations-centre/service-catalogue` | `server/operations-centre.mjs:230` |
| GET | `/api/operations-centre/review-due` | `server/operations-centre.mjs:231` |
| GET | `/api/operations-centre/review-request/:id` | `server/operations-centre.mjs:232` |
| POST | `/challenge` | `server/owner-step-up.mjs:15` |
| POST | `/complete` | `server/owner-step-up.mjs:16` |
| GET | `/catalog` | `server/pricing-request-routes.mjs:11` |
| POST | `/quote` | `server/pricing-request-routes.mjs:12` |
| GET | `/requests` | `server/pricing-request-routes.mjs:17` |
| POST | `/requests` | `server/pricing-request-routes.mjs:24` |
| POST | `/requests/:id/review` | `server/pricing-request-routes.mjs:44` |
| GET | `/api/private-pricing/rates` | `server/private-pricing-routes.mjs:34` |
| GET | `/api/private-pricing/estimates` | `server/private-pricing-routes.mjs:35` |
| POST | `/api/private-pricing/estimates` | `server/private-pricing-routes.mjs:38` |
| POST | `/api/private-pricing/preview` | `server/private-pricing-routes.mjs:44` |
| POST | `/api/private-pricing/actual-labour-preview` | `server/private-pricing-routes.mjs:51` |
| POST | `/api/private-pricing/rates` | `server/private-pricing-routes.mjs:55` |
| GET | `/api/admin/sentinel-qa/status` | `server/sentinel-qa-routes.mjs:40` |
| POST | `/api/admin/sentinel-qa/organizations` | `server/sentinel-qa-routes.mjs:81` |
| GET | `/api/admin/sentinel-qa/organizations/:organizationId/cleanup-preview` | `server/sentinel-qa-routes.mjs:127` |
| POST | `/api/admin/sentinel-qa/organizations/:organizationId/cleanup` | `server/sentinel-qa-routes.mjs:144` |
| POST | `/` | `server/sentinel-service-entitlement.mjs:44` |
| GET | `/status` | `server/workforce-google-routes.mjs:55` |
| GET | `/inbox` | `server/workforce-google-routes.mjs:60` |
| GET | `/threads/:id` | `server/workforce-google-routes.mjs:64` |
| GET | `/appointments` | `server/workforce-google-routes.mjs:65` |
| POST | `/run-once` | `server/workforce-google-routes.mjs:74` |
| GET | `/` | `server/workforce-skill-routes.mjs:33` |
| GET | `/builtins` | `server/workforce-skill-routes.mjs:36` |
| GET | `/builtins/:role` | `server/workforce-skill-routes.mjs:37` |
| GET | `/packages` | `server/workforce-skill-routes.mjs:40` |
| GET | `/packages/scheduled/:job` | `server/workforce-skill-routes.mjs:44` |
| GET | `/packages/:id` | `server/workforce-skill-routes.mjs:48` |
| POST | `/packages/import` | `server/workforce-skill-routes.mjs:52` |
| GET | `/packages/:id/download` | `server/workforce-skill-routes.mjs:57` |
| POST | `/packages/:id/stage-revision` | `server/workforce-skill-routes.mjs:67` |
| POST | `/packages/:id/approve` | `server/workforce-skill-routes.mjs:84` |
| POST | `/packages/:id/revoke` | `server/workforce-skill-routes.mjs:90` |
| POST | `/packages/:id/configure` | `server/workforce-skill-routes.mjs:96` |
| GET | `/:id` | `server/workforce-skill-routes.mjs:102` |
| POST | `/validate` | `server/workforce-skill-routes.mjs:103` |
| POST | `/` | `server/workforce-skill-routes.mjs:109` |
| POST | `/:id/revise` | `server/workforce-skill-routes.mjs:113` |
| POST | `/:id/activate` | `server/workforce-skill-routes.mjs:118` |
| POST | `/:id/pause` | `server/workforce-skill-routes.mjs:124` |
| POST | `/:id/restore` | `server/workforce-skill-routes.mjs:136` |
| GET | `/:job` | `server/workforce-skill-scheduled.mjs:13` |
| GET | `/documents/:id` | `server/workforce-workspace-routes.mjs:40` |
| POST | `/run-once` | `server/workforce-workspace-routes.mjs:47` |

UI/source locators:

- `src/App.tsx`
- `src/components/AcademyImport.tsx`
- `src/components/AcademyJuniorAdmin.tsx`
- `src/components/AcademyLearners.tsx`
- `src/components/AcademyPublishing.tsx`
- `src/components/AdminConsole.tsx`
- `src/components/AgentApprovalInbox.tsx`
- `src/components/AiProviderSettings.tsx`
- `src/components/AppSwitcher.tsx`
- `src/components/BillingHistory.tsx`
- `src/components/CommandPalette.tsx`
- `src/components/CustomerHelp.tsx`
- `src/components/CustomerOnboardingAdmin.tsx`
- `src/components/ExecutiveReviewPanel.tsx`
- `src/components/FFPROPlatformAdmin.tsx`
- `src/components/GoogleSignIn.tsx`
- `src/components/GoogleWorkforcePanel.tsx`
- `src/components/HubOverview.tsx`
- `src/components/InviteAcceptance.tsx`
- `src/components/Login.tsx`
- `src/components/MarketingPlatformAdmin.tsx`
- `src/components/MarketingProductionPanel.tsx`
- `src/components/MfaSetupQr.tsx`
- `src/components/OwnerAssistant.tsx`
- `src/components/OwnerCooWorkboardPanel.tsx`
- `src/components/OwnerToday.tsx`
- `src/components/POSPlatformAdmin.tsx`
- `src/components/PlatformAdminOverview.tsx`
- `src/components/PlatformAuditAdmin.tsx`
- `src/components/PlatformCustomersAdmin.tsx`
- `src/components/PlatformManualPaymentsAdmin.tsx`
- `src/components/PlatformPlansAdmin.tsx`
- `src/components/PricingConfigurator.tsx`
- `src/components/PricingRequestsAdmin.tsx`
- `src/components/SentinelQaAdmin.tsx`
- `src/components/Sidebar.tsx`
- `src/components/SignedTiquetEvidencePanel.tsx`
- `src/components/SkillPackageManager.tsx`
- `src/components/SupervisedTiquetTicketPicker.tsx`
- `src/components/TeamInviteAcceptance.tsx`
- `src/components/TiquetPlatformAdmin.tsx`
- `src/components/UserManagement.tsx`
- `src/components/WorkforceActionPanel.tsx`
- `src/components/WorkforceBriefingHistory.tsx`
- `src/components/WorkforceSkillManager.tsx`
- `src/components/WorkspaceBilling.tsx`
- `src/components/WorkspaceConnections.tsx`
- `src/components/WorkspaceSecurity.tsx`
- `src/components/WorkspaceTeam.tsx`

## Academy — `2076c1b5737e784f955eecece67cf5a317906a35`

| Method | Literal route | Source |
|---|---|---|
| GET | `/healthz` | `server.ts:108` |
| GET | `/api/platform/launch` | `server.ts:112` |
| POST | `/api/platform/link` | `server.ts:113` |
| GET | `/link` | `server.ts:114` |
| GET | `/api/platform/browser-config` | `server.ts:126` |
| POST | `/api/admin/login` | `server.ts:318` |
| POST | `/api/admin/logout` | `server.ts:328` |
| GET | `/api/admin/session` | `server.ts:337` |
| POST | `/api/admin/change-password` | `server.ts:343` |
| GET | `/api/admin/recovery-info` | `server.ts:374` |
| POST | `/api/admin/reset-password` | `server.ts:382` |
| GET | `/api/public/certificates/:id` | `server.ts:420` |
| GET | `/api/public/courses` | `server.ts:429` |
| GET | `/sitemap.xml` | `server.ts:441` |
| GET | `/api/public/courses/by-slug/:slug` | `server.ts:472` |
| GET | `/api/public/courses/:courseId/modules` | `server.ts:514` |
| GET | `/api/public/modules/:moduleId/lessons` | `server.ts:529` |
| GET | `/api/public/lessons/:lessonId/content-blocks` | `server.ts:546` |
| GET | `/api/public/lessons/:lessonId/quiz` | `server.ts:564` |
| GET | `/api/public/courses/:courseId/assignments` | `server.ts:581` |
| GET | `/api/public/courses/:courseId/downloads` | `server.ts:596` |
| POST | `/api/public/lessons/:lessonId/quiz/submit` | `server.ts:611` |
| GET | `/api/courses` | `server.ts:944` |
| POST | `/api/courses` | `server.ts:956` |
| GET | `/api/courses/:id` | `server.ts:983` |
| PUT | `/api/courses/:id` | `server.ts:990` |
| DELETE | `/api/courses/:id` | `server.ts:1117` |
| GET | `/api/courses/:courseId/modules` | `server.ts:1140` |
| POST | `/api/courses/:courseId/modules` | `server.ts:1147` |
| PUT | `/api/modules/:id` | `server.ts:1163` |
| DELETE | `/api/modules/:id` | `server.ts:1173` |
| POST | `/api/courses/:courseId/modules/reorder` | `server.ts:1184` |
| POST | `/api/modules/:id/duplicate` | `server.ts:1200` |
| GET | `/api/modules/:moduleId/lessons` | `server.ts:1255` |
| POST | `/api/modules/:moduleId/lessons` | `server.ts:1262` |
| GET | `/api/lessons/:id` | `server.ts:1290` |
| PUT | `/api/lessons/:id` | `server.ts:1297` |
| POST | `/api/lessons/:id/review` | `server.ts:1310` |
| DELETE | `/api/lessons/:id` | `server.ts:1322` |
| POST | `/api/modules/:moduleId/lessons/reorder` | `server.ts:1331` |
| POST | `/api/lessons/:id/duplicate` | `server.ts:1346` |
| GET | `/api/lessons/:lessonId/quiz` | `server.ts:1388` |
| POST | `/api/lessons/:lessonId/quiz` | `server.ts:1394` |
| GET | `/api/courses/:courseId/assets` | `server.ts:1420` |
| POST | `/api/courses/:courseId/assets` | `server.ts:1426` |
| DELETE | `/api/assets/:id` | `server.ts:1445` |
| GET | `/api/courses/:id/export-package` | `server.ts:1453` |
| POST | `/api/courses/:id/publish` | `server.ts:1710` |
| GET | `/api/lessons/:lessonId/content-blocks` | `server.ts:1844` |
| POST | `/api/lessons/:lessonId/content-blocks` | `server.ts:1853` |
| PUT | `/api/content-blocks/:id` | `server.ts:1866` |
| DELETE | `/api/content-blocks/:id` | `server.ts:1876` |
| POST | `/api/lessons/:lessonId/content-blocks/reorder` | `server.ts:1886` |
| GET | `/api/courses/:courseId/assignments` | `server.ts:1900` |
| POST | `/api/courses/:courseId/assignments` | `server.ts:1909` |
| PUT | `/api/assignments/:id` | `server.ts:1929` |
| DELETE | `/api/assignments/:id` | `server.ts:1939` |
| GET | `/api/courses/:courseId/downloads` | `server.ts:1950` |
| POST | `/api/courses/:courseId/downloads` | `server.ts:1959` |
| PUT | `/api/downloads/:id` | `server.ts:1977` |
| DELETE | `/api/downloads/:id` | `server.ts:1987` |
| GET | `/api/courses/:courseId/media` | `server.ts:1998` |
| POST | `/api/courses/:courseId/media` | `server.ts:2007` |
| DELETE | `/api/media/:id` | `server.ts:2024` |
| GET | `/api/courses/:courseId/versions` | `server.ts:2035` |
| POST | `/api/courses/:courseId/versions` | `server.ts:2044` |
| POST | `/api/courses/:courseId/versions/:versionId/rollback` | `server.ts:2074` |
| GET | `/api/import-histories` | `server.ts:2097` |
| POST | `/api/courses/import` | `server.ts:2106` |
| POST | `/api/courses/:id/duplicate` | `server.ts:2135` |
| GET | `/api/publishing-logs` | `server.ts:2261` |
| GET | `/api/courses/:courseId/publishing-logs` | `server.ts:2270` |
| POST | `/api/courses/parse-curriculum` | `server.ts:2279` |
| POST | `/api/gemini/assist` | `server.ts:2294` |
| GET | `/academy/course/:slug` | `server.ts:2367` |
| GET | `/:courseId/team` | `src/lib/juniorAcademyTeams.ts:207` |
| PUT | `/:courseId/team` | `src/lib/juniorAcademyTeams.ts:216` |
| PUT | `/:courseId/tasks` | `src/lib/juniorAcademyTeams.ts:240` |
| PUT | `/:courseId/risks` | `src/lib/juniorAcademyTeams.ts:259` |
| PUT | `/:courseId/reflections/:missionNumber` | `src/lib/juniorAcademyTeams.ts:280` |
| POST | `/:courseId/submissions/:missionNumber` | `src/lib/juniorAcademyTeams.ts:325` |
| POST | `/:courseId/conflicts` | `src/lib/juniorAcademyTeams.ts:384` |
| GET | `/:courseId/teams` | `src/lib/juniorAcademyTeams.ts:413` |
| POST | `/:courseId/teams` | `src/lib/juniorAcademyTeams.ts:422` |
| POST | `/:courseId/auto-form` | `src/lib/juniorAcademyTeams.ts:463` |
| PUT | `/teams/:teamId/leader` | `src/lib/juniorAcademyTeams.ts:501` |
| PUT | `/submissions/:submissionId/review` | `src/lib/juniorAcademyTeams.ts:525` |
| GET | `/:courseId/conflicts` | `src/lib/juniorAcademyTeams.ts:574` |
| GET | `/session` | `src/lib/learnerAccounts.ts:102` |
| POST | `/` | `src/lib/learnerAccounts.ts:119` |
| POST | `/logout` | `src/lib/learnerAccounts.ts:142` |
| POST | `/membership/non-renewal` | `src/lib/learnerAccounts.ts:148` |
| GET | `/learning` | `src/lib/learnerAccounts.ts:153` |
| GET | `/study/:lessonId` | `src/lib/learnerAccounts.ts:173` |
| PUT | `/study/:lessonId` | `src/lib/learnerAccounts.ts:178` |
| POST | `/visits/:lessonId` | `src/lib/learnerAccounts.ts:185` |
| POST | `/enroll/:courseId` | `src/lib/learnerAccounts.ts:192` |
| GET | `/progress/:courseId` | `src/lib/learnerAccounts.ts:211` |
| POST | `/lessons/:lessonId/complete` | `src/lib/learnerAccounts.ts:212` |
| POST | `/assignments/:assignmentId/submit` | `src/lib/learnerAccounts.ts:230` |
| PUT | `/progress/:courseId` | `src/lib/learnerAccounts.ts:251` |
| POST | `/exam/:courseId` | `src/lib/learnerAccounts.ts:271` |
| POST | `/certificate/:courseId` | `src/lib/learnerAccounts.ts:287` |
| POST | `/checkout` | `src/lib/learnerAccounts.ts:343` |
| POST | `/checkout/confirm` | `src/lib/learnerAccounts.ts:394` |
| GET | `/insights` | `src/lib/learnerAccounts.ts:460` |
| GET | `/` | `src/lib/learnerAccounts.ts:468` |
| PUT | `/:id/membership` | `src/lib/learnerAccounts.ts:469` |
| POST | `/:id/reset-password` | `src/lib/learnerAccounts.ts:477` |
| GET | `/admin/stats` | `src/lib/platformRoutes.ts:67` |
| GET | `/summary/:subject` | `src/lib/platformRoutes.ts:95` |
| GET | `/portal-course/:courseId` | `src/lib/platformRoutes.ts:159` |
| GET | `/portal-learning/:organizationId/:scopedUserId/:courseId` | `src/lib/platformRoutes.ts:166` |

UI/source locators:

- `src/App.tsx`
- `src/components/AICourseAssistantModal.tsx`
- `src/components/AcademyAppearance.tsx`
- `src/components/AcademyLandingPage.tsx`
- `src/components/AssetManager.tsx`
- `src/components/BusinessAdvantageProgramme.tsx`
- `src/components/BusinessFinanceLab.tsx`
- `src/components/CertificateVerification.tsx`
- `src/components/CourseEditor.tsx`
- `src/components/CourseList.tsx`
- `src/components/CoursePreview.tsx`
- `src/components/CreateCourseForm.tsx`
- `src/components/Dashboard.tsx`
- `src/components/ExportModal.tsx`
- `src/components/Header.tsx`
- `src/components/ImportCurriculum.tsx`
- `src/components/JuniorAcademyManagement.tsx`
- `src/components/JuniorTeamStudio.tsx`
- `src/components/LearnerManagement.tsx`
- `src/components/LearningDashboard.tsx`
- `src/components/LessonReviewPanel.tsx`
- `src/components/MediaLibrary.tsx`
- `src/components/ModuleLessonManager.tsx`
- `src/components/NetworkingLab.tsx`
- `src/components/PublicCourseCard.tsx`
- `src/components/PublishingManager.tsx`
- `src/components/QuizBuilder.tsx`
- `src/components/Sidebar.tsx`
- `src/components/StudentPortal.tsx`
- `src/components/StudyTools.tsx`
- `src/components/VersionHistory.tsx`

## POS — `5dc97e46f1686b9244d54b473f8281ae177fd26d`

| Method | Literal route | Source |
|---|---|---|
| GET | `/v1/audit` | `apps/api/src/modules/audit/routes.ts:7` |
| GET | `/v1/products` | `apps/api/src/modules/catalogue/routes.ts:27` |
| POST | `/v1/products` | `apps/api/src/modules/catalogue/routes.ts:36` |
| GET | `/v1/customers` | `apps/api/src/modules/customers/routes.ts:17` |
| POST | `/v1/customers` | `apps/api/src/modules/customers/routes.ts:35` |
| GET | `/v1/fulfillments` | `apps/api/src/modules/fulfillment/routes.ts:11` |
| POST | `/v1/fulfillments` | `apps/api/src/modules/fulfillment/routes.ts:17` |
| PATCH | `/v1/fulfillments/:id/pick` | `apps/api/src/modules/fulfillment/routes.ts:30` |
| POST | `/v1/fulfillments/:id/dispatch` | `apps/api/src/modules/fulfillment/routes.ts:35` |
| POST | `/v1/fulfillments/:id/deliver` | `apps/api/src/modules/fulfillment/routes.ts:40` |
| GET | `/v1/integrations/endpoints` | `apps/api/src/modules/integrations/routes.ts:11` |
| POST | `/v1/integrations/endpoints` | `apps/api/src/modules/integrations/routes.ts:15` |
| PATCH | `/v1/integrations/endpoints/:id` | `apps/api/src/modules/integrations/routes.ts:23` |
| GET | `/v1/integrations/deliveries` | `apps/api/src/modules/integrations/routes.ts:36` |
| POST | `/v1/stock-counts` | `apps/api/src/modules/inventory/counts.ts:15` |
| GET | `/v1/stock-counts` | `apps/api/src/modules/inventory/counts.ts:40` |
| GET | `/v1/stock-counts/:id` | `apps/api/src/modules/inventory/counts.ts:44` |
| PATCH | `/v1/stock-counts/:id/lines/:lineId` | `apps/api/src/modules/inventory/counts.ts:55` |
| POST | `/v1/stock-counts/:id/submit` | `apps/api/src/modules/inventory/counts.ts:67` |
| POST | `/v1/stock-counts/:id/complete` | `apps/api/src/modules/inventory/counts.ts:76` |
| GET | `/v1/locations` | `apps/api/src/modules/inventory/routes.ts:24` |
| POST | `/v1/locations` | `apps/api/src/modules/inventory/routes.ts:33` |
| GET | `/v1/inventory` | `apps/api/src/modules/inventory/routes.ts:53` |
| GET | `/v1/inventory/lots` | `apps/api/src/modules/inventory/routes.ts:67` |
| GET | `/v1/inventory/serials` | `apps/api/src/modules/inventory/routes.ts:75` |
| POST | `/v1/inventory/adjustments` | `apps/api/src/modules/inventory/routes.ts:82` |
| GET | `/v1/transfers` | `apps/api/src/modules/inventory/transfers.ts:26` |
| POST | `/v1/transfers` | `apps/api/src/modules/inventory/transfers.ts:33` |
| POST | `/v1/transfers/:id/allocate` | `apps/api/src/modules/inventory/transfers.ts:61` |
| POST | `/v1/transfers/:id/approve` | `apps/api/src/modules/inventory/transfers.ts:131` |
| POST | `/v1/transfers/:id/dispatch` | `apps/api/src/modules/inventory/transfers.ts:152` |
| POST | `/v1/transfers/:id/receive` | `apps/api/src/modules/inventory/transfers.ts:213` |
| GET | `/v1/shipments` | `apps/api/src/modules/logistics/routes.ts:31` |
| POST | `/v1/shipments` | `apps/api/src/modules/logistics/routes.ts:40` |
| PATCH | `/v1/shipments/:id/status` | `apps/api/src/modules/logistics/routes.ts:70` |
| GET | `/v1/orders` | `apps/api/src/modules/orders/routes.ts:27` |
| POST | `/v1/orders` | `apps/api/src/modules/orders/routes.ts:32` |
| POST | `/v1/orders/:id/send` | `apps/api/src/modules/orders/routes.ts:58` |
| POST | `/v1/orders/:id/accept` | `apps/api/src/modules/orders/routes.ts:63` |
| POST | `/v1/orders/:id/payments` | `apps/api/src/modules/orders/routes.ts:72` |
| POST | `/v1/orders/:id/complete` | `apps/api/src/modules/orders/routes.ts:96` |
| POST | `/v1/orders/:id/cancel` | `apps/api/src/modules/orders/routes.ts:112` |
| GET | `/v1/payment-connections` | `apps/api/src/modules/payments/routes.ts:10` |
| POST | `/v1/payment-connections` | `apps/api/src/modules/payments/routes.ts:15` |
| POST | `/v1/payment-intents` | `apps/api/src/modules/payments/routes.ts:20` |
| POST | `/v1/payment-intents/:id/confirm-terminal` | `apps/api/src/modules/payments/routes.ts:40` |
| POST | `/v1/payments/webhooks/:connectionId` | `apps/api/src/modules/payments/routes.ts:51` |
| POST | `/api/platform/provision` | `apps/api/src/modules/platform/routes.ts:58` |
| POST | `/api/platform/members/provision` | `apps/api/src/modules/platform/routes.ts:88` |
| POST | `/api/platform/members/deprovision` | `apps/api/src/modules/platform/routes.ts:152` |
| GET | `/api/platform/admin/stats` | `apps/api/src/modules/platform/routes.ts:226` |
| GET | `/api/platform/admin/tenants` | `apps/api/src/modules/platform/routes.ts:250` |
| GET | `/v1/price-lists` | `apps/api/src/modules/pricing/routes.ts:9` |
| POST | `/v1/price-lists` | `apps/api/src/modules/pricing/routes.ts:13` |
| PUT | `/v1/price-lists/:id/items/:variantId` | `apps/api/src/modules/pricing/routes.ts:18` |
| GET | `/v1/promotions` | `apps/api/src/modules/pricing/routes.ts:27` |
| POST | `/v1/promotions` | `apps/api/src/modules/pricing/routes.ts:31` |
| PATCH | `/v1/customers/:id/price-list` | `apps/api/src/modules/pricing/routes.ts:45` |
| GET | `/v1/suppliers` | `apps/api/src/modules/procurement/routes.ts:56` |
| POST | `/v1/suppliers` | `apps/api/src/modules/procurement/routes.ts:60` |
| POST | `/v1/suppliers/:supplierId/products` | `apps/api/src/modules/procurement/routes.ts:65` |
| GET | `/v1/purchase-orders` | `apps/api/src/modules/procurement/routes.ts:83` |
| POST | `/v1/purchase-orders` | `apps/api/src/modules/procurement/routes.ts:92` |
| POST | `/v1/purchase-orders/:id/approve` | `apps/api/src/modules/procurement/routes.ts:127` |
| POST | `/v1/purchase-orders/:id/receive` | `apps/api/src/modules/procurement/routes.ts:142` |
| GET | `/v1/registers` | `apps/api/src/modules/registers/routes.ts:42` |
| POST | `/v1/registers/:id/open` | `apps/api/src/modules/registers/routes.ts:51` |
| GET | `/v1/registers/:id/current-session` | `apps/api/src/modules/registers/routes.ts:69` |
| POST | `/v1/register-sessions/:id/cash-movements` | `apps/api/src/modules/registers/routes.ts:80` |
| POST | `/v1/register-sessions/:id/close` | `apps/api/src/modules/registers/routes.ts:93` |
| GET | `/v1/register-sessions/:id/reconciliation` | `apps/api/src/modules/registers/routes.ts:113` |
| GET | `/v1/replenishment` | `apps/api/src/modules/replenishment/routes.ts:26` |
| PUT | `/v1/replenishment/policies` | `apps/api/src/modules/replenishment/routes.ts:45` |
| POST | `/v1/replenishment/recalculate` | `apps/api/src/modules/replenishment/routes.ts:61` |
| POST | `/v1/replenishment/create-draft-pos` | `apps/api/src/modules/replenishment/routes.ts:66` |
| GET | `/v1/notifications` | `apps/api/src/modules/replenishment/routes.ts:113` |
| GET | `/v1/reports/dashboard` | `apps/api/src/modules/reports/routes.ts:12` |
| GET | `/v1/reports/inventory/slow-moving` | `apps/api/src/modules/reports/routes.ts:47` |
| GET | `/v1/reports/suppliers` | `apps/api/src/modules/reports/routes.ts:59` |
| GET | `/v1/intelligence/briefing` | `apps/api/src/modules/reports/routes.ts:72` |
| GET | `/v1/reports/trends` | `apps/api/src/modules/reports/trends.ts:208` |
| GET | `/v1/reports/trends.csv` | `apps/api/src/modules/reports/trends.ts:213` |
| GET | `/v1/sales` | `apps/api/src/modules/sales/routes.ts:54` |
| POST | `/v1/sales` | `apps/api/src/modules/sales/routes.ts:80` |
| POST | `/v1/sales/:id/returns` | `apps/api/src/modules/sales/routes.ts:398` |
| POST | `/v1/workspace-search` | `apps/api/src/modules/search/routes.ts:9` |
| POST | `/v1/devices` | `apps/api/src/modules/sync/routes.ts:13` |
| POST | `/v1/sync/bootstrap` | `apps/api/src/modules/sync/routes.ts:36` |
| POST | `/v1/sync/reconcile-register` | `apps/api/src/modules/sync/routes.ts:100` |
| GET | `/v1/inventory/exceptions` | `apps/api/src/modules/sync/routes.ts:123` |
| POST | `/v1/inventory/exceptions/:id/resolve` | `apps/api/src/modules/sync/routes.ts:127` |
| GET | `/v1/me` | `apps/api/src/modules/team/routes.ts:15` |
| GET | `/v1/team` | `apps/api/src/modules/team/routes.ts:24` |
| POST | `/v1/team` | `apps/api/src/modules/team/routes.ts:37` |
| GET | `/v1/workforce/profiles` | `apps/api/src/modules/team/workforce.ts:14` |
| PUT | `/v1/workforce/profiles/:userId` | `apps/api/src/modules/team/workforce.ts:26` |
| POST | `/v1/workforce/pin/verify` | `apps/api/src/modules/team/workforce.ts:37` |
| POST | `/v1/shifts/clock-in` | `apps/api/src/modules/team/workforce.ts:44` |
| POST | `/v1/shifts/:id/clock-out` | `apps/api/src/modules/team/workforce.ts:45` |
| GET | `/v1/shifts` | `apps/api/src/modules/team/workforce.ts:46` |
| GET | `/v1/commissions` | `apps/api/src/modules/team/workforce.ts:47` |
| POST | `/v1/technician/assign` | `apps/api/src/modules/technician/routes.ts:60` |
| GET | `/v1/technician/workspace` | `apps/api/src/modules/technician/routes.ts:88` |
| POST | `/v1/technician/requests` | `apps/api/src/modules/technician/routes.ts:122` |
| POST | `/v1/technician/use` | `apps/api/src/modules/technician/routes.ts:196` |
| PUT | `/v1/loyalty/program` | `apps/api/src/modules/value/routes.ts:10` |
| GET | `/v1/customers/:id/value` | `apps/api/src/modules/value/routes.ts:15` |
| POST | `/v1/customers/:id/store-credit` | `apps/api/src/modules/value/routes.ts:26` |
| POST | `/v1/gift-cards` | `apps/api/src/modules/value/routes.ts:46` |
| POST | `/v1/gift-cards/balance` | `apps/api/src/modules/value/routes.ts:54` |
| GET | `/brand/` | `apps/api/src/server.ts:95` |
| GET | `/health` | `apps/api/src/server.ts:102` |
| GET | `/ready` | `apps/api/src/server.ts:103` |
| POST | `/auth/launch` | `apps/api/src/server.ts:116` |
| POST | `/auth/exchange` | `apps/api/src/server.ts:147` |
| POST | `/auth/logout` | `apps/api/src/server.ts:164` |

UI/source locators:

- `apps/api/public/app.js`
- `apps/api/src/modules/audit/routes.ts`
- `apps/api/src/modules/auth/context.ts`
- `apps/api/src/modules/auth/plugin.ts`
- `apps/api/src/modules/catalogue/routes.ts`
- `apps/api/src/modules/customers/routes.ts`
- `apps/api/src/modules/fulfillment/routes.ts`
- `apps/api/src/modules/integrations/routes.ts`
- `apps/api/src/modules/inventory/costing.ts`
- `apps/api/src/modules/inventory/counts.ts`
- `apps/api/src/modules/inventory/expiry.ts`
- `apps/api/src/modules/inventory/routes.ts`
- `apps/api/src/modules/inventory/service.ts`
- `apps/api/src/modules/inventory/tiquetJobStock.ts`
- `apps/api/src/modules/inventory/tiquetJobStockRoutes.ts`
- `apps/api/src/modules/inventory/transferCostLineage.ts`
- `apps/api/src/modules/inventory/transfers.ts`
- `apps/api/src/modules/logistics/routes.ts`
- `apps/api/src/modules/orders/routes.ts`
- `apps/api/src/modules/payments/routes.ts`
- `apps/api/src/modules/platform/organization-name-sync.ts`
- `apps/api/src/modules/platform/routes.ts`
- `apps/api/src/modules/platform/team-provisioning.ts`
- `apps/api/src/modules/pricing/routes.ts`
- `apps/api/src/modules/pricing/service.ts`
- `apps/api/src/modules/procurement/routes.ts`
- `apps/api/src/modules/registers/routes.ts`
- `apps/api/src/modules/replenishment/routes.ts`
- `apps/api/src/modules/replenishment/service.ts`
- `apps/api/src/modules/reports/periods.ts`
- `apps/api/src/modules/reports/routes.ts`
- `apps/api/src/modules/reports/trends.ts`
- `apps/api/src/modules/sales/offlineCashReplay.ts`
- `apps/api/src/modules/sales/routes.ts`
- `apps/api/src/modules/search/routes.ts`
- `apps/api/src/modules/sync/offlineStock.ts`
- `apps/api/src/modules/sync/routes.ts`
- `apps/api/src/modules/team/commission.ts`
- `apps/api/src/modules/team/routes.ts`
- `apps/api/src/modules/team/workforce.ts`
- `apps/api/src/modules/technician/routes.ts`
- `apps/api/src/modules/technician/validation.ts`
- `apps/api/src/modules/value/routes.ts`
- `apps/api/src/modules/value/service.ts`

## Tiquet — `df24fc2c16e6de2ff7aa760ae678298800546050`

| Method | Literal route | Source |
|---|---|---|
| GET | `/health` | `server/healthcheck.js:26` |
| GET | `/api/health` | `server/healthcheck.js:27` |
| GET | `/health/ready` | `server/healthcheck.js:34` |
| GET | `/report` | `server/hubHelpSupport.js:98` |
| POST | `/` | `server/hubHelpSupport.js:110` |
| GET | `/api/files/:accountId/*` | `server/index.js:367` |
| GET | `/api/platform/start` | `server/index.js:526` |
| GET | `/api/platform/launch` | `server/index.js:532` |
| POST | `/api/auth/logout` | `server/index.js:571` |
| POST | `/api/gateway/ffpro/planning/ready` | `server/index.js:626` |
| POST | `/api/auth/register` | `server/index.js:655` |
| POST | `/api/auth/login` | `server/index.js:717` |
| POST | `/api/auth/login/2fa` | `server/index.js:822` |
| POST | `/api/auth/forgot-password` | `server/index.js:876` |
| POST | `/api/auth/reset-password` | `server/index.js:921` |
| GET | `/api/auth/me` | `server/index.js:963` |
| POST | `/api/auth/2fa/generate` | `server/index.js:981` |
| POST | `/api/auth/2fa/verify` | `server/index.js:998` |
| POST | `/api/auth/2fa/disable` | `server/index.js:1031` |
| GET | `/api/jobs` | `server/index.js:1387` |
| GET | `/api/notifications` | `server/index.js:1408` |
| PUT | `/api/notifications/read` | `server/index.js:1418` |
| POST | `/api/jobs` | `server/index.js:1435` |
| POST | `/api/public/intake` | `server/index.js:1652` |
| PUT | `/api/jobs/:id` | `server/index.js:1769` |
| PUT | `/api/jobs/:id/due-date` | `server/index.js:1952` |
| POST | `/api/jobs/:id/customer-confirmation` | `server/index.js:1985` |
| POST | `/api/jobs/:id/retry-acknowledgement` | `server/index.js:2072` |
| DELETE | `/api/jobs/:id` | `server/index.js:2098` |
| POST | `/api/jobs/:id/cancel` | `server/index.js:2130` |
| POST | `/api/jobs/:id/reopen` | `server/index.js:2161` |
| GET | `/api/jobs/:id/materials` | `server/index.js:2203` |
| GET | `/api/job-materials/catalogue` | `server/index.js:2211` |
| GET | `/api/jobs/:id/material-allocations/:reservation` | `server/index.js:2222` |
| PUT | `/api/jobs/:id/material-plan` | `server/index.js:2235` |
| POST | `/api/jobs/:id/material-action` | `server/index.js:2239` |
| GET | `/api/jobs/:id/commercial-status` | `server/index.js:2244` |
| GET | `/api/jobs/:id/customer-portal-link` | `server/index.js:2258` |
| POST | `/api/jobs/:id/submit-delivery` | `server/index.js:2269` |
| POST | `/api/portal/:token/accept-delivery` | `server/index.js:2274` |
| POST | `/api/jobs/:id/invoice-draft` | `server/index.js:2288` |
| POST | `/api/jobs/:id/approve-invoice` | `server/index.js:2294` |
| GET | `/api/jobs/:id/invoice.pdf` | `server/index.js:2300` |
| POST | `/api/jobs/:id/send-invoice` | `server/index.js:2330` |
| GET | `/api/jobs/:id/invoice-dispatch` | `server/index.js:2334` |
| POST | `/api/jobs/:id/invoice-dispatch/reconcile` | `server/index.js:2338` |
| POST | `/api/jobs/:id/send-portal` | `server/index.js:2348` |
| POST | `/api/jobs/:id/send-quote` | `server/index.js:2384` |
| POST | `/api/jobs/:id/revoke-portal` | `server/index.js:2426` |
| GET | `/api/payments` | `server/index.js:2444` |
| GET | `/api/payments/summary` | `server/index.js:2460` |
| GET | `/api/planning/review-deposits` | `server/index.js:2472` |
| POST | `/api/jobs/:id/review-deposit-policy` | `server/index.js:2492` |
| GET | `/api/payments/positions` | `server/index.js:2512` |
| GET | `/api/jobs/:id/payment-adjustments` | `server/index.js:2519` |
| POST | `/api/jobs/:id/payment-adjustments` | `server/index.js:2526` |
| POST | `/api/jobs/:id/payment-adjustments/:adjustmentId/approve` | `server/index.js:2532` |
| POST | `/api/payments` | `server/index.js:2537` |
| GET | `/api/settings` | `server/index.js:2648` |
| PUT | `/api/settings` | `server/index.js:2660` |
| POST | `/api/settings/logo` | `server/index.js:2722` |
| GET | `/public/logos/:filename` | `server/index.js:2759` |
| GET | `/api/employees` | `server/index.js:2771` |
| POST | `/api/employees` | `server/index.js:2788` |
| PUT | `/api/employees/:id` | `server/index.js:2824` |
| DELETE | `/api/employees/:id` | `server/index.js:2874` |
| GET | `/api/payroll` | `server/index.js:2894` |
| POST | `/api/payroll` | `server/index.js:2904` |
| PUT | `/api/payroll/:id` | `server/index.js:2935` |
| GET | `/api/team-management-mode` | `server/index.js:2964` |
| GET | `/api/users` | `server/index.js:2992` |
| POST | `/api/users` | `server/index.js:3008` |
| PUT | `/api/users/:id` | `server/index.js:3050` |
| DELETE | `/api/users/:id` | `server/index.js:3078` |
| GET | `/api/files` | `server/index.js:3109` |
| POST | `/api/files` | `server/index.js:3119` |
| GET | `/api/files/:id/download` | `server/index.js:3155` |
| DELETE | `/api/files/:id` | `server/index.js:3177` |
| GET | `/api/clients` | `server/index.js:3200` |
| POST | `/api/clients` | `server/index.js:3261` |
| PUT | `/api/clients/:id` | `server/index.js:3331` |
| DELETE | `/api/clients/:id` | `server/index.js:3360` |
| GET | `/api/industries` | `server/index.js:3381` |
| POST | `/api/industries` | `server/index.js:3391` |
| PUT | `/api/industries/:id` | `server/index.js:3406` |
| DELETE | `/api/industries/:id` | `server/index.js:3426` |
| GET | `/api/templates` | `server/index.js:3453` |
| PUT | `/api/templates/:type` | `server/index.js:3463` |
| POST | `/api/templates/:type/test` | `server/index.js:3491` |
| GET | `/api/newsletter/confirm/:token` | `server/index.js:3536` |
| GET | `/api/newsletter/sends` | `server/index.js:3566` |
| POST | `/api/newsletter/broadcast` | `server/index.js:3576` |
| GET | `/api/jobs/:id/agent-drafts` | `server/index.js:3645` |
| POST | `/api/jobs/:id/agent-drafts` | `server/index.js:3657` |
| GET | `/api/jobs/:id/messages` | `server/index.js:3676` |
| POST | `/api/jobs/:id/messages` | `server/index.js:3691` |
| POST | `/api/jobs/:id/files` | `server/index.js:3765` |
| GET | `/api/jobs/:id/files` | `server/index.js:3806` |
| DELETE | `/api/jobs/:id/files/:filename` | `server/index.js:3849` |
| GET | `/api/portal/:token/planning/files` | `server/index.js:3934` |
| GET | `/api/portal/:token/planning/files/:fileId` | `server/index.js:3935` |
| GET | `/api/portal/:token` | `server/index.js:3938` |
| POST | `/api/portal/:token/approve-quote` | `server/index.js:4014` |
| POST | `/api/portal/:token/pay-deposit` | `server/index.js:4095` |
| POST | `/api/portal/:token/pay-final` | `server/index.js:4096` |
| POST | `/api/portal/:token/payment-confirm` | `server/index.js:4098` |
| GET | `/api/billing/return/:token` | `server/index.js:4128` |
| POST | `/api/portal/:token/messages` | `server/index.js:4146` |
| POST | `/api/superadmin/login` | `server/index.js:4188` |
| GET | `/api/superadmin/stats` | `server/index.js:4227` |
| GET | `/api/superadmin/accounts` | `server/index.js:4267` |
| GET | `/api/superadmin/accounts/:id` | `server/index.js:4292` |
| PUT | `/api/superadmin/accounts/:id/suspend` | `server/index.js:4317` |
| PUT | `/api/superadmin/accounts/:id/unsuspend` | `server/index.js:4332` |
| DELETE | `/api/superadmin/accounts/:id` | `server/index.js:4347` |
| GET | `/api/superadmin/subscriptions` | `server/index.js:4373` |
| PUT | `/api/superadmin/accounts/:id/change-plan` | `server/index.js:4385` |
| POST | `/api/auth/google` | `server/oauth.js:150` |
| POST | `/api/auth/apple/callback` | `server/oauth.js:213` |
| GET | `/api/auth/apple/config` | `server/oauth.js:274` |
| GET | `/api/auth/google/config` | `server/oauth.js:288` |
| POST | `/api/auth/facebook` | `server/oauth.js:303` |
| GET | `/api/auth/facebook/config` | `server/oauth.js:346` |
| POST | `/organization/name/sync` | `server/platform.js:64` |
| POST | `/private-pricing/rates` | `server/platform.js:71` |
| POST | `/workspace-search` | `server/platform.js:81` |
| POST | `/provision` | `server/platform.js:89` |
| POST | `/members/provision` | `server/platform.js:140` |
| POST | `/members/deprovision` | `server/platform.js:199` |
| GET | `/summary/:accountId` | `server/platform.js:247` |
| GET | `/admin/stats` | `server/platform.js:303` |
| GET | `/admin/accounts` | `server/platform.js:340` |
| PUT | `/admin/accounts/:id/suspend` | `server/platform.js:377` |
| PUT | `/admin/accounts/:id/unsuspend` | `server/platform.js:391` |
| PUT | `/admin/accounts/:id/plan/:plan` | `server/platform.js:404` |
| GET | `/conversion-proof/:organizationId/:jobId/:acceptanceDigest` | `server/platform.js:421` |
| POST | `/` | `server/sentinelIngress.js:156` |
| GET | `/api/stripe/plans` | `server/stripe.js:30` |
| GET | `/api/stripe/subscription-status` | `server/stripe.js:33` |
| POST | `/api/stripe/create-checkout-session` | `server/stripe.js:47` |
| POST | `/api/stripe/simulate-subscribe` | `server/stripe.js:48` |
| POST | `/api/stripe/cancel-subscription` | `server/stripe.js:49` |
| POST | `/api/stripe/create-portal-session` | `server/stripe.js:50` |
| GET | `/api/stripe/plans` | `server/stripe.js:57` |
| GET | `/api/stripe/subscription-status` | `server/stripe.js:63` |
| POST | `/api/stripe/create-checkout-session` | `server/stripe.js:87` |
| POST | `/api/stripe/simulate-subscribe` | `server/stripe.js:111` |
| POST | `/api/stripe/cancel-subscription` | `server/stripe.js:147` |
| POST | `/api/stripe/create-portal-session` | `server/stripe.js:165` |

UI/source locators:

- `src/App.tsx`
- `src/components/AgentReplyDraftPanel.tsx`
- `src/components/AuthGate.tsx`
- `src/components/ClientPortal.tsx`
- `src/components/ClientReviewDocuments.tsx`
- `src/components/Clients.tsx`
- `src/components/CommandPalette.tsx`
- `src/components/D3PieChartWidget.tsx`
- `src/components/Dashboard.tsx`
- `src/components/FileRepository.tsx`
- `src/components/GoogleAuthButton.tsx`
- `src/components/Invoices.tsx`
- `src/components/JobBoard.tsx`
- `src/components/JobDetailModal.tsx`
- `src/components/JobMaterialsPanel.tsx`
- `src/components/JobModal.tsx`
- `src/components/JobRequestForm.tsx`
- `src/components/Payroll.tsx`
- `src/components/ResetPasswordPage.tsx`
- `src/components/Settings.tsx`
- `src/components/Sidebar.tsx`
- `src/components/SupportMailReviewPanel.tsx`
- `src/components/UserManagement.tsx`
- `src/components/WebsiteEnquiryConfirmation.tsx`

## Website — `67b2df769b70bfc1b7bb45c9d6b2de8e273f7ee3`

| Method | Literal route | Source |
|---|---|---|
| GET | `/api/config` | `server.ts:1020` |
| GET | `/api/ready` | `server.ts:1021` |
| GET | `/api/health` | `server.ts:1030` |
| GET | `/api/platform/crm-lead/:id` | `server.ts:1097` |
| GET | `/api/platform/summary/:subject` | `server.ts:1104` |
| GET | `/api/platform/admin/stats` | `server.ts:1115` |
| GET | `/api/version` | `server.ts:1120` |
| GET | `/api/apps` | `server.ts:1220` |
| GET | `/api/admin/hub-sso/config` | `server.ts:1266` |
| GET | `/api/admin/hub-sso/start` | `server.ts:1271` |
| GET | `/api/admin/hub-sso/callback` | `server.ts:1288` |
| GET | `/api/admin/verify-session` | `server.ts:1323` |
| POST | `/api/admin/login` | `server.ts:1343` |
| POST | `/api/admin/logout` | `server.ts:1386` |
| POST | `/api/admin/change-password` | `server.ts:1403` |
| GET | `/api/admin/launch-trends` | `server.ts:1458` |
| POST | `/api/upload` | `server.ts:1496` |
| POST | `/api/apps` | `server.ts:1517` |
| PUT | `/api/apps/:id` | `server.ts:1595` |
| GET | `/api/courses` | `server.ts:1666` |
| POST | `/api/courses` | `server.ts:1671` |
| GET | `/api/courses/:id` | `server.ts:1701` |
| PUT | `/api/courses/:id` | `server.ts:1708` |
| DELETE | `/api/courses/:id` | `server.ts:1740` |
| GET | `/api/courses/:courseId/modules` | `server.ts:1758` |
| POST | `/api/courses/:courseId/modules` | `server.ts:1765` |
| PUT | `/api/modules/:id` | `server.ts:1784` |
| DELETE | `/api/modules/:id` | `server.ts:1803` |
| GET | `/api/modules/:moduleId/lessons` | `server.ts:1819` |
| POST | `/api/modules/:moduleId/lessons` | `server.ts:1826` |
| GET | `/api/lessons/:id` | `server.ts:1857` |
| PUT | `/api/lessons/:id` | `server.ts:1864` |
| DELETE | `/api/lessons/:id` | `server.ts:1891` |
| GET | `/api/lessons/:lessonId/quiz` | `server.ts:1903` |
| POST | `/api/lessons/:lessonId/quiz` | `server.ts:1909` |
| GET | `/api/courses/:courseId/assets` | `server.ts:1935` |
| POST | `/api/courses/:courseId/assets` | `server.ts:1941` |
| DELETE | `/api/assets/:id` | `server.ts:1963` |
| GET | `/api/courses/:id/export-package` | `server.ts:1973` |
| POST | `/api/courses/:id/publish` | `server.ts:2058` |
| POST | `/api/gemini/assist` | `server.ts:2110` |
| POST | `/api/apps/increment` | `server.ts:2141` |
| DELETE | `/api/apps/:id` | `server.ts:2162` |
| GET | `/api/instructors` | `server.ts:2179` |
| POST | `/api/instructors` | `server.ts:2190` |
| GET | `/api/exam/attempts` | `server.ts:2208` |
| GET | `/api/ads` | `server.ts:2226` |
| POST | `/api/ads` | `server.ts:2237` |
| DELETE | `/api/ads/:id` | `server.ts:2259` |
| GET | `/api/feedback` | `server.ts:2276` |
| POST | `/api/feedback` | `server.ts:2294` |
| GET | `/api/admin/feedback` | `server.ts:2331` |
| POST | `/api/admin/feedback/:id/onboard` | `server.ts:2343` |
| GET | `/downloads/V79_AI_Prompting_Guide_Premium_FIXED.pdf` | `server.ts:2632` |
| POST | `/api/newsletter/subscribe` | `server.ts:2657` |
| GET | `/api/admin/newsletter/subscribers` | `server.ts:2737` |
| POST | `/api/leads` | `server.ts:2754` |
| POST | `/api/admin/leads/:id/retry` | `server.ts:2842` |
| GET | `/api/admin/leads` | `server.ts:2845` |
| PUT | `/api/admin/leads/:id` | `server.ts:2855` |
| GET | `/api/admin/website/delivery-status` | `server.ts:2872` |
| GET | `/api/admin/crm/metrics` | `server.ts:2882` |
| GET | `/api/admin/crm/leads` | `server.ts:2892` |
| GET | `/api/admin/crm/leads/:id` | `server.ts:2909` |
| POST | `/api/admin/crm/leads` | `server.ts:2923` |
| PUT | `/api/admin/crm/leads/:id` | `server.ts:2933` |
| PUT | `/api/admin/crm/leads/:id/stage` | `server.ts:2952` |
| GET | `/api/admin/crm/leads/:id/accepted-proposal` | `server.ts:2966` |
| POST | `/api/admin/crm/leads/:id/accepted-proposal` | `server.ts:2982` |
| POST | `/api/admin/crm/leads/:id/convert` | `server.ts:3016` |
| GET | `/api/admin/crm/leads/:id/tiquet-sync` | `server.ts:3077` |
| POST | `/api/admin/crm/leads/:id/tiquet/retry` | `server.ts:3086` |
| POST | `/api/admin/crm/leads/:id/archive` | `server.ts:3104` |
| DELETE | `/api/admin/crm/leads/:id` | `server.ts:3131` |
| GET | `/api/admin/crm/leads/:id/activities` | `server.ts:3144` |
| POST | `/api/admin/crm/leads/:id/activities` | `server.ts:3153` |
| GET | `/api/admin/crm/leads/:id/calls` | `server.ts:3169` |
| POST | `/api/admin/crm/leads/:id/calls` | `server.ts:3178` |
| GET | `/api/admin/crm/tasks` | `server.ts:3194` |
| POST | `/api/admin/crm/tasks` | `server.ts:3203` |
| GET | `/api/admin/crm/prospects` | `server.ts:3232` |
| POST | `/api/admin/crm/prospects/search` | `server.ts:3247` |
| POST | `/api/admin/crm/directory` | `server.ts:3263` |
| GET | `/api/admin/crm/prospects/history` | `server.ts:3268` |
| POST | `/api/admin/crm/prospects/:id/analyze` | `server.ts:3277` |
| POST | `/api/admin/crm/prospects/:id/approve` | `server.ts:3291` |
| POST | `/api/admin/crm/prospects/bulk-approve` | `server.ts:3300` |
| POST | `/api/admin/crm/prospects/:id/reject` | `server.ts:3310` |
| POST | `/api/admin/crm/prospects/bulk-reject` | `server.ts:3319` |
| POST | `/api/admin/crm/ai/prepare-call` | `server.ts:3329` |
| GET | `/api/admin/crm/ai/status` | `server.ts:3344` |
| GET | `/api/articles` | `server.ts:3677` |
| GET | `/api/articles/:slug` | `server.ts:3704` |
| POST | `/api/admin/articles` | `server.ts:3773` |
| PUT | `/api/admin/articles/:slug` | `server.ts:3820` |
| DELETE | `/api/admin/articles/:slug` | `server.ts:3859` |
| GET | `/robots.txt` | `server.ts:3882` |
| GET | `/sitemap.xml` | `server.ts:3890` |
| GET | `/privacy.html` | `server.ts:3990` |
| GET | `/terms.html` | `server.ts:3991` |
| GET | `/blog` | `server.ts:3992` |
| GET | `/courses` | `server.ts:3993` |
| GET | `/marketplace` | `server.ts:3994` |
| GET | `/software` | `server.ts:3996` |
| GET | `/software/` | `server.ts:3998` |
| GET | `/{*path}` | `server.ts:4055` |
| GET | `/{*path}` | `server.ts:4106` |
| POST | `/api/student/register` | `server/learners.ts:70` |
| POST | `/api/student/login` | `server/learners.ts:87` |
| POST | `/api/student/recover` | `server/learners.ts:101` |
| GET | `/api/student/me` | `server/learners.ts:116` |
| POST | `/api/student/logout` | `server/learners.ts:117` |
| GET | `/api/student/courses/:id` | `server/learners.ts:122` |
| POST | `/api/student/courses/:id/enroll` | `server/learners.ts:123` |
| PUT | `/api/student/courses/:id/progress` | `server/learners.ts:135` |
| GET | `/api/student/courses/:id/questions` | `server/learners.ts:150` |
| POST | `/api/student/courses/:id/questions` | `server/learners.ts:155` |
| POST | `/api/exam/attempt` | `server/learners.ts:167` |
| GET | `/api/certificates/:id` | `server/learners.ts:188` |
| GET | `/api/admin/discussions` | `server/learners.ts:192` |
| POST | `/api/admin/discussions/:courseId/:questionId/reply` | `server/learners.ts:193` |
| GET | `/api/admin/enrollments` | `server/learners.ts:206` |
| POST | `/api/admin/enrollments` | `server/learners.ts:207` |

UI/source locators:

- `src/App.tsx`
- `src/components/AIPromptGuideLandingPage.tsx`
- `src/components/AboutPage.tsx`
- `src/components/AppLogo.tsx`
- `src/components/ArticleDetailPage.tsx`
- `src/components/ContactPage.tsx`
- `src/components/CourseBuilder/AICourseAssistantModal.tsx`
- `src/components/CourseBuilder/AssetManager.tsx`
- `src/components/CourseBuilder/CourseBuilderPanel.tsx`
- `src/components/CourseBuilder/CourseEditor.tsx`
- `src/components/CourseBuilder/CourseList.tsx`
- `src/components/CourseBuilder/CoursePreview.tsx`
- `src/components/CourseBuilder/Dashboard.tsx`
- `src/components/CourseBuilder/ExportModal.tsx`
- `src/components/CourseBuilder/Header.tsx`
- `src/components/CourseBuilder/ModuleLessonManager.tsx`
- `src/components/CourseBuilder/QuizBuilder.tsx`
- `src/components/CourseBuilder/Sidebar.tsx`
- `src/components/CourseBuilder/cbApi.ts`
- `src/components/CourseBuilder/courseBuilderTypes.ts`
- `src/components/CourseCertification.tsx`
- `src/components/CourseDetailPage.tsx`
- `src/components/ExamModule.tsx`
- `src/components/HomePage.tsx`
- `src/components/HybridHomePage.tsx`
- `src/components/IndustriesPage.tsx`
- `src/components/LearnerAccess.tsx`
- `src/components/LegalPage.tsx`
- `src/components/OfferingPages.tsx`
- `src/components/OnboardingFeedback.tsx`
- `src/components/OperationsPanel.tsx`
- `src/components/ResourcesPage.tsx`
- `src/components/ServiceExperience.tsx`
- `src/components/ServicesPage.tsx`
- `src/components/ServicesPriceList.tsx`
- `src/components/ShareButtons.tsx`
- `src/components/V79Appearance.tsx`
- `src/components/V79OfficialLogo.tsx`
- `src/components/V93WebsiteOperationsOverview.tsx`
- `src/components/blog/BlogManager.tsx`
- `src/components/certificateImage.ts`
- `src/components/crm/CrmColdCallCockpit.tsx`
- `src/components/crm/CrmHeader.tsx`
- `src/components/crm/CrmLeadDetailModal.tsx`
- `src/components/crm/CrmLeadTable.tsx`
- `src/components/crm/CrmManager.tsx`
- `src/components/crm/CrmMetricsDashboard.tsx`
- `src/components/crm/CrmNewLeadModal.tsx`
- `src/components/crm/CrmPipelineBoard.tsx`
- `src/components/crm/CrmProspectFinder.tsx`
- `src/components/crm/CrmSettings.tsx`
- `src/components/crm/CrmTasksList.tsx`
- `src/components/interactive/DowntimeRiskCalculator.tsx`
- `src/components/interactive/LiveNocTerminal.tsx`
- `src/components/interactive/StormFailoverSimulator.tsx`
- `src/components/solutionStories.d.ts`
- `src/components/solutionStories.js`
- `src/components/ui/Button.tsx`
- `src/components/ui/FieldError.tsx`
- `src/components/ui/Skeleton.tsx`

## Marketing — `5eb1e2d12f9cbe56b7034dabfb82373e69ef46ac`

| Method | Literal route | Source |
|---|---|---|
| PUT | `/api/businesses/:id` | `scripts/qa-profile-concurrency.mjs:16` |
| POST | `/api/auth/register` | `server.ts:348` |
| POST | `/api/auth/login` | `server.ts:357` |
| GET | `/api/auth/me` | `server.ts:399` |
| POST | `/api/auth/logout` | `server.ts:442` |
| POST | `/api/platform/provision` | `server.ts:454` |
| POST | `/api/platform/members/provision` | `server.ts:507` |
| POST | `/api/platform/members/deprovision` | `server.ts:562` |
| GET | `/api/platform/start` | `server.ts:600` |
| GET | `/api/platform/hub` | `server.ts:605` |
| GET | `/api/platform/launch` | `server.ts:610` |
| GET | `/api/platform/summary/:subject` | `server.ts:643` |
| GET | `/api/platform/admin/stats` | `server.ts:699` |
| GET | `/api/platform/admin/businesses` | `server.ts:728` |
| GET | `/api/health` | `server.ts:769` |
| GET | `/api/businesses/public/:slug` | `server.ts:786` |
| GET | `/api/businesses` | `server.ts:815` |
| GET | `/api/businesses/profile-media/:owner/:file` | `server.ts:845` |
| POST | `/api/businesses/:id/profile-media/:kind` | `server.ts:862` |
| PUT | `/api/businesses/:id` | `server.ts:908` |
| GET | `/api/credits/balance` | `server.ts:1063` |
| POST | `/api/credits/buy` | `server.ts:1068` |
| GET | `/api/posts` | `server.ts:1075` |
| POST | `/api/posts` | `server.ts:1097` |
| GET | `/api/post-deliveries` | `server.ts:1176` |
| POST | `/api/post-deliveries/:postId/:platform/retry` | `server.ts:1207` |
| GET | `/api/agent-drafts` | `server.ts:1229` |
| POST | `/api/agent-drafts` | `server.ts:1239` |
| POST | `/api/platform/agent-drafts` | `server.ts:1257` |
| GET | `/api/campaigns` | `server.ts:1292` |
| GET | `/api/campaigns/outcomes` | `server.ts:1314` |
| POST | `/api/campaigns` | `server.ts:1322` |
| POST | `/api/campaigns/:id/regenerate` | `server.ts:1356` |
| GET | `/api/social-providers` | `server.ts:1380` |
| GET | `/api/social-accounts` | `server.ts:1384` |
| POST | `/api/social-accounts/connect` | `server.ts:1436` |
| GET | `/api/social-accounts/oauth/:platform/callback` | `server.ts:1477` |
| GET | `/api/social-accounts/tiktok/creator-info` | `server.ts:1567` |
| DELETE | `/api/social-accounts/:id` | `server.ts:1584` |
| POST | `/api/social-accounts` | `server.ts:1634` |
| GET | `/api/competitors` | `server.ts:1643` |
| POST | `/api/competitors` | `server.ts:1662` |
| DELETE | `/api/competitors/:id` | `server.ts:1694` |
| GET | `/api/assets` | `server.ts:1703` |
| POST | `/api/assets` | `server.ts:1719` |
| POST | `/api/ai/generate-text` | `server.ts:1731` |
| POST | `/api/ai/generate-image` | `server.ts:1859` |
| POST | `/api/ai/generate-campaign-plan` | `server.ts:1916` |
| GET | `/api/customers` | `server.ts:2044` |
| POST | `/api/customers` | `server.ts:2074` |
| PATCH | `/api/customers/:id/status` | `server.ts:2133` |
| GET | `/api/memory` | `server.ts:2171` |
| PUT | `/api/memory` | `server.ts:2206` |
| GET | `/api/brain` | `server.ts:2285` |
| PUT | `/api/brain` | `server.ts:2295` |
| POST | `/api/ai/optimize-brain` | `server.ts:2310` |
| GET | `/api/admin/metrics` | `server.ts:2382` |
| GET | `/api/docs` | `server.ts:2405` |
| GET | `/api/creative/capabilities` | `src/lib/creativeMediaRoutes.ts:19` |
| GET | `/api/creative/verified-brief` | `src/lib/creativeMediaRoutes.ts:32` |
| POST | `/api/creative/local-video` | `src/lib/creativeMediaRoutes.ts:42` |
| POST | `/api/creative/import-image` | `src/lib/creativeMediaRoutes.ts:57` |
| POST | `/api/creative/personal-image` | `src/lib/creativeMediaRoutes.ts:69` |
| GET | `/api/media-provider-keys` | `src/lib/mediaProviderRoutes.ts:18` |
| PUT | `/api/media-provider-keys` | `src/lib/mediaProviderRoutes.ts:24` |
| DELETE | `/api/media-provider-keys/:provider` | `src/lib/mediaProviderRoutes.ts:32` |
| GET | `/api/my-marketing-skill` | `src/lib/personalMarketingSkillRoutes.ts:28` |
| GET | `/api/my-marketing-skill/template-update` | `src/lib/personalMarketingSkillRoutes.ts:32` |
| GET | `/api/my-marketing-skill/history/:version` | `src/lib/personalMarketingSkillRoutes.ts:36` |
| POST | `/api/my-marketing-skill/preview` | `src/lib/personalMarketingSkillRoutes.ts:42` |
| PUT | `/api/my-marketing-skill/draft` | `src/lib/personalMarketingSkillRoutes.ts:59` |
| POST | `/api/my-marketing-skill/save` | `src/lib/personalMarketingSkillRoutes.ts:65` |
| POST | `/api/my-marketing-skill/discard-draft` | `src/lib/personalMarketingSkillRoutes.ts:70` |
| POST | `/api/my-marketing-skill/reset` | `src/lib/personalMarketingSkillRoutes.ts:75` |
| POST | `/api/my-marketing-skill/restore` | `src/lib/personalMarketingSkillRoutes.ts:80` |
| POST | `/api/my-marketing-skill/merge-draft` | `src/lib/personalMarketingSkillRoutes.ts:85` |
| POST | `/api/my-marketing-skill/accept-template` | `src/lib/personalMarketingSkillRoutes.ts:96` |
| DELETE | `/api/my-marketing-skill` | `src/lib/personalMarketingSkillRoutes.ts:101` |
| POST | `/api/platform/marketing-production` | `src/lib/productionRoutes.ts:42` |
| GET | `/media/production/:jobId/:digest/:name` | `src/lib/productionRoutes.ts:89` |
| GET | `/api/studio/my-accounts` | `src/lib/studioCampaignRoutes.ts:24` |
| POST | `/api/campaigns/:campaignId/studio-asset` | `src/lib/studioCampaignRoutes.ts:30` |
| GET | `/api/campaigns/:campaignId/studio-assets` | `src/lib/studioCampaignRoutes.ts:41` |
| GET | `/api/campaigns/:campaignId/studio-assets/:assetId` | `src/lib/studioCampaignRoutes.ts:46` |
| POST | `/api/campaigns/:campaignId/studio-package` | `src/lib/studioCampaignRoutes.ts:55` |
| GET | `/api/campaigns/:campaignId/studio-package/:packageId` | `src/lib/studioCampaignRoutes.ts:65` |
| POST | `/api/campaigns/:campaignId/studio-package/:packageId/review` | `src/lib/studioCampaignRoutes.ts:74` |
| POST | `/api/platform/studio-publishing/inbox` | `src/lib/studioHubReadRoutes.ts:55` |
| POST | `/api/platform/studio-publishing/history` | `src/lib/studioHubReadRoutes.ts:88` |
| POST | `/api/platform/studio-publishing/asset` | `src/lib/studioHubReadRoutes.ts:102` |
| GET | `/api/studio/publishing/inbox` | `src/lib/studioPublishingRoutes.ts:31` |
| GET | `/api/studio/publishing/inbox/:packageId/asset/:assetId` | `src/lib/studioPublishingRoutes.ts:58` |
| POST | `/api/studio/publishing/approve` | `src/lib/studioPublishingRoutes.ts:87` |
| POST | `/api/platform/studio-publishing/approve` | `src/lib/studioPublishingRoutes.ts:102` |
| GET | `/api/studio/publishing/history` | `src/lib/studioPublishingRoutes.ts:165` |
| GET | `/media/studio/:deliveryId/:assetId/:expires/:token` | `src/lib/studioPublishingRoutes.ts:174` |

UI/source locators:

- `src/App.tsx`
- `src/components/AdminPortal.tsx`
- `src/components/AgentDraftsView.tsx`
- `src/components/AiBrainView.tsx`
- `src/components/AiBrandKitView.tsx`
- `src/components/AiContentGenerator.tsx`
- `src/components/AiImageGenerator.tsx`
- `src/components/AiReviewAssistantView.tsx`
- `src/components/AnalyticsDashboard.tsx`
- `src/components/AuthModal.tsx`
- `src/components/BusinessProfileBuilder.tsx`
- `src/components/CampaignBuilder.tsx`
- `src/components/CampaignStudioView.tsx`
- `src/components/CompetitorIntelligenceView.tsx`
- `src/components/ContentCalendar.tsx`
- `src/components/CustomerPipelineView.tsx`
- `src/components/DashboardView.tsx`
- `src/components/DevOpsPortal.tsx`
- `src/components/LandingPage.tsx`
- `src/components/MediaProviderKeysPanel.tsx`
- `src/components/MobileBottomNav.tsx`
- `src/components/MyMarketingSkillView.tsx`
- `src/components/Navbar.tsx`
- `src/components/OneIdeaCampaignView.tsx`
- `src/components/PublicBusinessProfile.tsx`
- `src/components/SeoHead.tsx`
- `src/components/SocialAccountsManager.tsx`
- `src/components/StudioApprovalsView.tsx`

## FFPRO — `99835c36f7e7668a15569488fb9ad2f731bc6ec4`

| Method | Literal route | Source |
|---|---|---|
| GET | `/api/live` | `server.ts:96` |
| GET | `/api/health` | `server.ts:97` |
| POST | `/api/platform/pos/job-cost` | `server.ts:104` |
| GET | `/api/auth/csrf` | `server.ts:135` |
| GET | `/api/platform/start` | `server.ts:144` |
| GET | `/api/platform/launch` | `server.ts:150` |
| GET | `/market-data` | `server/routes/ai.js:252` |
| POST | `/market-data` | `server/routes/ai.js:253` |
| GET | `/ollama/status` | `server/routes/ai.js:259` |
| POST | `/ollama/config` | `server/routes/ai.js:264` |
| POST | `/parse-statement` | `server/routes/ai.js:266` |
| POST | `/ollama/extract-quote` | `server/routes/ai.js:354` |
| POST | `/ollama/generate-card-image` | `server/routes/ai.js:505` |
| POST | `/generate-card-image` | `server/routes/ai.js:530` |
| POST | `/parse` | `server/routes/ai.js:558` |
| POST | `/business-copilot` | `server/routes/ai.js:631` |
| POST | `/insights` | `server/routes/ai.js:654` |
| POST | `/projection-analysis` | `server/routes/ai.js:727` |
| POST | `/bank-sync` | `server/routes/ai.js:794` |
| POST | `/investment-sync` | `server/routes/ai.js:795` |
| GET | `/` | `server/routes/aiNews.js:22` |
| GET | `/me` | `server/routes/auth.js:92` |
| GET | `/session-state` | `server/routes/auth.js:97` |
| GET | `/providers` | `server/routes/auth.js:102` |
| POST | `/register` | `server/routes/auth.js:120` |
| POST | `/login` | `server/routes/auth.js:200` |
| POST | `/forgot-password` | `server/routes/auth.js:260` |
| POST | `/reset-password` | `server/routes/auth.js:306` |
| POST | `/change-password` | `server/routes/auth.js:328` |
| POST | `/logout` | `server/routes/auth.js:370` |
| GET | `/google` | `server/routes/auth.js:394` |
| GET | `/google/callback` | `server/routes/auth.js:406` |
| GET | `/facebook` | `server/routes/auth.js:439` |
| GET | `/facebook/callback` | `server/routes/auth.js:440` |
| GET | `/apple` | `server/routes/auth.js:474` |
| POST | `/apple/callback` | `server/routes/auth.js:475` |
| POST | `/resend-verification` | `server/routes/auth.js:507` |
| POST | `/verify-email/send` | `server/routes/auth.js:536` |
| POST | `/verify-email` | `server/routes/auth.js:548` |
| PUT | `/` | `server/routes/data.js:26` |
| DELETE | `/` | `server/routes/data.js:27` |
| GET | `/` | `server/routes/data.js:29` |
| PUT | `/` | `server/routes/data.js:51` |
| DELETE | `/` | `server/routes/data.js:129` |
| POST | `/upload` | `server/routes/files.js:32` |
| GET | `/project/:projectId` | `server/routes/files.js:48` |
| GET | `/:id/download` | `server/routes/files.js:73` |
| GET | `/:id` | `server/routes/files.js:74` |
| DELETE | `/:id` | `server/routes/files.js:75` |
| GET | `/opportunities` | `server/routes/funding.js:28` |
| GET | `/opportunities/:id` | `server/routes/funding.js:81` |
| POST | `/match-project` | `server/routes/funding.js:97` |
| GET | `/research/status` | `server/routes/funding.js:239` |
| POST | `/research/trigger` | `server/routes/funding.js:250` |
| GET | `/notifications` | `server/routes/gmail.js:222` |
| GET | `/processed` | `server/routes/gmail.js:398` |
| GET | `/dismissed` | `server/routes/gmail.js:413` |
| POST | `/read` | `server/routes/gmail.js:429` |
| POST | `/dismiss` | `server/routes/gmail.js:463` |
| POST | `/mark-read` | `server/routes/gmail.js:497` |
| GET | `/status` | `server/routes/gmail.js:533` |
| POST | `/disconnect` | `server/routes/gmail.js:549` |
| GET | `/status` | `server/routes/googleCalendar.js:37` |
| GET | `/events` | `server/routes/googleCalendar.js:84` |
| GET | `/notifications` | `server/routes/googleCalendar.js:255` |
| POST | `/events` | `server/routes/googleCalendar.js:346` |
| DELETE | `/events/:id` | `server/routes/googleCalendar.js:438` |
| GET | `/:token` | `server/routes/invites.js:11` |
| POST | `/:token/accept` | `server/routes/invites.js:33` |
| GET | `/:id/job-financials` | `server/routes/jobFinancials.js:7` |
| POST | `/:id/job-financials` | `server/routes/jobFinancials.js:14` |
| GET | `/terms` | `server/routes/legal.js:87` |
| GET | `/privacy` | `server/routes/legal.js:157` |
| GET | `/unread-count` | `server/routes/notifications.js:23` |
| POST | `/sync-count` | `server/routes/notifications.js:58` |
| GET | `/push/config` | `server/routes/notifications.js:85` |
| POST | `/push/subscribe` | `server/routes/notifications.js:87` |
| POST | `/push/unsubscribe` | `server/routes/notifications.js:91` |
| POST | `/provision` | `server/routes/platform.js:62` |
| GET | `/summary/:userId` | `server/routes/platform.js:115` |
| GET | `/admin/stats` | `server/routes/platform.js:201` |
| GET | `/admin/accounts` | `server/routes/platform.js:225` |
| GET | `/portal-files/:organizationId/:projectId/:jobId` | `server/routes/platform.js:255` |
| GET | `/portal-files/:organizationId/:projectId/:jobId/:fileId` | `server/routes/platform.js:261` |
| GET | `/` | `server/routes/projects.js:53` |
| POST | `/` | `server/routes/projects.js:63` |
| GET | `/:id` | `server/routes/projects.js:89` |
| PUT | `/:id` | `server/routes/projects.js:111` |
| DELETE | `/:id` | `server/routes/projects.js:143` |
| GET | `/:id/members` | `server/routes/projects.js:160` |
| DELETE | `/:id/members/:userId` | `server/routes/projects.js:173` |
| PATCH | `/:id/members/:userId` | `server/routes/projects.js:194` |
| POST | `/:id/invites` | `server/routes/projects.js:213` |
| DELETE | `/:id/invites/:inviteId` | `server/routes/projects.js:249` |
| GET | `/:id/messages` | `server/routes/projects.js:270` |
| POST | `/:id/messages` | `server/routes/projects.js:282` |
| GET | `/stream` | `server/routes/realtime.js:14` |
| POST | `/watch` | `server/routes/realtime.js:34` |
| POST | `/unwatch` | `server/routes/realtime.js:53` |
| POST | `/tiquet/paid` | `server/routes/tiquetGateway.js:49` |
| POST | `/tiquet/planning/approved` | `server/routes/tiquetPlanning.js:12` |
| POST | `/:id/ready-for-review` | `server/routes/tiquetPlanningLifecycle.js:23` |
| POST | `/tiquet/planning/closed` | `server/routes/tiquetPlanningLifecycle.js:33` |
| POST | `/tiquet/planning/material-cost` | `server/routes/tiquetPlanningLifecycle.js:47` |
| GET | `/:id/cost-summary` | `server/routes/tiquetPlanningLifecycle.js:52` |
| POST | `/tiquet/planning/commercial-stage` | `server/routes/tiquetPlanningLifecycle.js:56` |
| POST | `/:id/finance-review` | `server/routes/tiquetPlanningLifecycle.js:62` |
| GET | `/tiquet/planning/:projectId/files` | `server/routes/tiquetPlanningSharedFiles.js:33` |
| GET | `/tiquet/planning/:projectId/files/:fileId` | `server/routes/tiquetPlanningSharedFiles.js:39` |

UI/source locators:

- `server/routes/ai.js`
- `server/routes/aiNews.js`
- `server/routes/auth.js`
- `server/routes/data.js`
- `server/routes/files.js`
- `server/routes/funding.js`
- `server/routes/gmail.js`
- `server/routes/googleCalendar.js`
- `server/routes/invites.js`
- `server/routes/jobFinancials.js`
- `server/routes/legal.js`
- `server/routes/notifications.js`
- `server/routes/platform.js`
- `server/routes/projects.js`
- `server/routes/realtime.js`
- `server/routes/tiquetGateway.js`
- `server/routes/tiquetPlanning.js`
- `server/routes/tiquetPlanningLifecycle.js`
- `server/routes/tiquetPlanningSharedFiles.js`
- `src/App.tsx`
- `src/components/AccessibleDialog.tsx`
- `src/components/AiNewsBriefing.tsx`
- `src/components/BankSyncModal.tsx`
- `src/components/BusinessCopilotPanel.tsx`
- `src/components/BusinessPlanForm.tsx`
- `src/components/Calendar.tsx`
- `src/components/CloseProjectModal.tsx`
- `src/components/CommandPalette.tsx`
- `src/components/Dashboard.tsx`
- `src/components/DocumentEditor.tsx`
- `src/components/EmailDetailModal.tsx`
- `src/components/EmailVerification.tsx`
- `src/components/EventPlanner.tsx`
- `src/components/ExcelEditor.tsx`
- `src/components/ExportBusinessPlanModal.tsx`
- `src/components/FileViewerModal.tsx`
- `src/components/FinanceWorkspaceChrome.tsx`
- `src/components/FundingFinder.tsx`
- `src/components/GmailPlanningNotifications.tsx`
- `src/components/ImportQuoteModal.tsx`
- `src/components/InviteAcceptScreen.tsx`
- `src/components/JobFinancialPanel.tsx`
- `src/components/KeyboardShortcutsModal.tsx`
- `src/components/Login.tsx`
- `src/components/LogsManager.tsx`
- `src/components/MagicInput.tsx`
- `src/components/NotificationsModal.tsx`
- `src/components/Planner/DependencyGraphView.tsx`
- `src/components/Planner/DependencyValidationModal.tsx`
- `src/components/Planner/PlannerChecklist.tsx`
- `src/components/Planner/PlannerDashboardSummary.tsx`
- `src/components/Planner/SchedulePropagationModal.tsx`
- `src/components/Planner/TaskDetailModal.tsx`
- `src/components/ProjectCardCoverModal.tsx`
- `src/components/ProjectChat.tsx`
- `src/components/ProjectDashboard.tsx`
- `src/components/ProjectGrantMatcher.tsx`
- `src/components/ProjectPlanningReviewPanel.tsx`
- `src/components/Projections.tsx`
- `src/components/PushSettings.tsx`
- `src/components/Settings.tsx`
- `src/components/ShareProjectModal.tsx`
- `src/components/SpendingCashflowIntelligence.tsx`
- `src/components/Toast.tsx`
- `src/components/TransactionForm.tsx`
- `src/components/UnifiedNotificationHub.tsx`
- `src/components/VerificationQueue.tsx`
- `src/components/startup/BusinessModelClassifier.tsx`
- `src/components/startup/CurrencyToggle.tsx`
- `src/components/startup/GoodsWorkflowPanel.tsx`
- `src/components/startup/ImportLandedCostCalculator.tsx`
- `src/components/startup/LoanAmortizationPanel.tsx`
- `src/components/startup/ServicesWorkflowPanel.tsx`
- `src/components/startup/SharedCostItemForm.tsx`
- `src/components/startup/SharedCostItemList.tsx`
- `src/components/startup/StartupFinancialSummary.tsx`

## Workforce — `7a938fcafa34dad88063291201413df2b35c09c0`

| Method | Literal route | Source |
|---|---|---|
| GET | `/health` | `agent-service/src/index.ts:44` |
| GET | `/api/agent/specialists` | `agent-service/src/index.ts:78` |
| GET | `/api/agent/executive-structure` | `agent-service/src/index.ts:84` |
| GET | `/api/agent/capabilities` | `agent-service/src/index.ts:89` |
| POST | `/api/policy/check` | `agent-service/src/index.ts:116` |
| POST | `/api/agent/specialist-integrations` | `agent-service/src/index.ts:133` |
| POST | `/api/agent/evidence` | `agent-service/src/index.ts:140` |
| POST | `/api/agent/investigate` | `agent-service/src/index.ts:160` |
| POST | `/api/agent/executive-handoff` | `agent-service/src/index.ts:182` |
| POST | `/api/agent/executive-preview` | `agent-service/src/index.ts:200` |
| POST | `/api/agent/development-proposal` | `agent-service/src/index.ts:224` |
| POST | `/api/agent/task-review` | `agent-service/src/index.ts:254` |
| POST | `/api/agent/chat` | `agent-service/src/index.ts:266` |
| GET | `/.well-known/jwks.json` | `server.ts:1659` |
| GET | `/api/health` | `server.ts:1663` |
| ALL | `/api/integrations/mcp/v1/apps` | `server.ts:1668` |
| POST | `/api/platform/entitlement/check` | `server.ts:1724` |
| POST | `/api/platform/session/status` | `server.ts:1753` |
| POST | `/api/platform/academy/session/consume` | `server.ts:1790` |
| POST | `/api/platform/academy/session/status` | `server.ts:1808` |
| POST | `/api/platform/session/consume` | `server.ts:1818` |
| POST | `/api/platform/events` | `server.ts:2034` |
| GET | `/api/admin/website-lead-events/:eventId` | `server.ts:2047` |
| GET | `/api/auth/google/config` | `server.ts:2472` |
| POST | `/api/auth/google/challenge` | `server.ts:2475` |
| POST | `/api/auth/google/login` | `server.ts:2491` |
| POST | `/api/auth/login` | `server.ts:2535` |
| POST | `/api/auth/mfa/complete-login` | `server.ts:2582` |
| POST | `/api/auth/register` | `server.ts:2632` |
| GET | `/api/onboarding/invitation` | `server.ts:2636` |
| POST | `/api/onboarding/invitation/accept` | `server.ts:2653` |
| GET | `/api/team-invitation` | `server.ts:2704` |
| POST | `/api/team-invitation/accept` | `server.ts:2724` |
| GET | `/api/auth/recovery-status` | `server.ts:2827` |
| POST | `/api/auth/password-reset/request` | `server.ts:2832` |
| POST | `/api/auth/password-reset/complete` | `server.ts:2867` |
| GET | `/api/auth/me` | `server.ts:2890` |
| GET | `/api/auth/session-status` | `server.ts:2901` |
| POST | `/api/auth/activity` | `server.ts:2907` |
| POST | `/api/auth/logout` | `server.ts:2924` |
| GET | `/api/billing/summary` | `server.ts:2944` |
| POST | `/api/billing/manual/request` | `server.ts:3097` |
| GET | `/api/admin/billing/manual/orders` | `server.ts:3145` |
| POST | `/api/admin/billing/manual/orders/:orderId/confirm` | `server.ts:3159` |
| POST | `/api/admin/billing/manual/orders/:orderId/reject` | `server.ts:3218` |
| POST | `/api/billing/internal/order` | `server.ts:3287` |
| POST | `/api/billing/internal/capabilities` | `server.ts:3371` |
| POST | `/api/billing/internal/status` | `server.ts:3399` |
| GET | `/api/billing/orders` | `server.ts:3426` |
| POST | `/api/billing/checkout` | `server.ts:3450` |
| POST | `/api/billing/sandbox-test` | `server.ts:3514` |
| GET | `/api/billing/wipay/return` | `server.ts:3561` |
| GET | `/api/security/mfa/status` | `server.ts:3690` |
| POST | `/api/security/mfa/setup` | `server.ts:3702` |
| POST | `/api/security/mfa/confirm` | `server.ts:3731` |
| POST | `/api/security/mfa/disable` | `server.ts:3751` |
| GET | `/api/website-sso/authorize` | `server.ts:3805` |
| POST | `/api/website-sso/exchange` | `server.ts:3832` |
| POST | `/api/website-sso/introspect` | `server.ts:3847` |
| POST | `/api/website-sso/conversion-handoff` | `server.ts:3858` |
| POST | `/api/website-sso/revoke` | `server.ts:3867` |
| POST | `/api/platform/organization/rename` | `server.ts:3875` |
| GET | `/api/team/invitations` | `server.ts:3917` |
| POST | `/api/team/invitations` | `server.ts:3939` |
| POST | `/api/team/invitations/:id/revoke` | `server.ts:4039` |
| GET | `/api/admin/customers` | `server.ts:4168` |
| POST | `/api/admin/customers/:organizationId/provision` | `server.ts:4211` |
| PUT | `/api/admin/customers/:organizationId/plan` | `server.ts:4253` |
| POST | `/api/admin/customers/:organizationId/status` | `server.ts:4344` |
| GET | `/api/admin/audit` | `server.ts:4368` |
| GET | `/api/admin/onboarding/invitations` | `server.ts:4411` |
| POST | `/api/admin/onboarding/invitations` | `server.ts:4448` |
| POST | `/api/admin/onboarding/invitations/:id/revoke` | `server.ts:4535` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/pos/provision` | `server.ts:4556` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/ffpro/provision` | `server.ts:4596` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/tiquet/provision` | `server.ts:4638` |
| POST | `/api/admin/onboarding/organizations/:organizationId/apps/marketing/provision` | `server.ts:4682` |
| GET | `/api/dashboard/summary` | `server.ts:4866` |
| GET | `/api/connections/status` | `server.ts:4941` |
| GET | `/api/admin/platform/overview` | `server.ts:5154` |
| POST | `/api/security/mfa/step-up` | `server.ts:5275` |
| GET | `/customer/portal/:organizationId` | `server.ts:5376` |
| GET | `/operations/centre` | `server.ts:5396` |
| GET | `/api/agent/model-settings` | `server.ts:5416` |
| PUT | `/api/agent/model-settings` | `server.ts:5417` |
| GET | `/workforce/command` | `server.ts:5502` |
| POST | `/internal/marketing-production/authorization` | `server.ts:5567` |
| GET | `/api/agent/sources/tiquet/metrics` | `server.ts:5590` |
| GET | `/api/agent/proposals/:proposalId/handoff` | `server.ts:5620` |
| POST | `/api/agent/proposals/:proposalId/marketing-draft` | `server.ts:5642` |
| GET | `/api/agent/proposals` | `server.ts:5691` |
| GET | `/api/agent/approval-audit-checkpoint` | `server.ts:5715` |
| POST | `/api/agent/proposals` | `server.ts:5727` |
| POST | `/api/agent/proposals/:proposalId/decision` | `server.ts:5770` |
| GET | `/api/agent/access` | `server.ts:5804` |
| POST | `/internal/agent/review-knowledge` | `server.ts:5843` |
| GET | `/internal/agent/snapshot` | `server.ts:5867` |
| POST | `/api/agent/chat` | `server.ts:5912` |
| GET | `/api/agent/specialist-integrations` | `server.ts:5993` |
| GET | `/api/agent/executive-structure` | `server.ts:5995` |
| POST | `/api/agent/executive-handoff` | `server.ts:5997` |
| POST | `/api/agent/executive-preview` | `server.ts:5999` |
| ALL | `/api/agent/workforce-briefings` | `server.ts:6004` |
| GET | `/api/agent/coo-workboard` | `server.ts:6012` |
| GET | `/api/apps/pos/launch` | `server.ts:6036` |
| GET | `/api/apps/academy/launch` | `server.ts:6082` |
| GET | `/api/apps/:product/launch` | `server.ts:6096` |
| GET | `/api/users` | `server.ts:6208` |
| POST | `/api/users` | `server.ts:6213` |
| PUT | `/api/users/:id` | `server.ts:6254` |
| DELETE | `/api/users/:id` | `server.ts:6369` |
| GET | `/api/ecosystem/apps` | `server.ts:6427` |
| PUT | `/api/ecosystem/apps/:id` | `server.ts:6488` |
| POST | `/api/ecosystem/apps` | `server.ts:6535` |
| GET | `/catalog` | `server/customer-help-routes.mjs:20` |
| POST | `/support/tickets` | `server/customer-help-routes.mjs:21` |
| GET | `/articles/:id` | `server/customer-help-routes.mjs:35` |
| GET | `/feedback/report` | `server/customer-help-routes.mjs:39` |
| POST | `/feedback` | `server/customer-help-routes.mjs:48` |
| POST | `/chat` | `server/customer-help-routes.mjs:63` |
| GET | `/api/operations-centre/customer-portals` | `server/customer-portal.mjs:400` |
| POST | `/api/operations-centre/customer-portals/care-decision` | `server/customer-portal.mjs:401` |
| GET | `/api/operations-centre/customer-portals/care-report` | `server/customer-portal.mjs:402` |
| POST | `/api/operations-centre/customer-portals/qualification` | `server/customer-portal.mjs:403` |
| POST | `/api/operations-centre/customer-portals/grant` | `server/customer-portal.mjs:404` |
| GET | `/api/operations-centre/customer-portals/crm-lead/:id` | `server/customer-portal.mjs:405` |
| POST | `/api/operations-centre/customer-portals/conversion-handoff` | `server/customer-portal.mjs:406` |
| POST | `/api/operations-centre/customer-portals/project-mapping` | `server/customer-portal.mjs:407` |
| POST | `/api/operations-centre/customer-portals/project` | `server/customer-portal.mjs:408` |
| POST | `/api/operations-centre/customer-portals/content` | `server/customer-portal.mjs:409` |
| GET | `/api/operations-centre/customer-portals/approved-files/:organizationId/:projectId` | `server/customer-portal.mjs:410` |
| POST | `/api/operations-centre/customer-portals/drive-preview` | `server/customer-portal.mjs:411` |
| POST | `/api/operations-centre/customer-portals/drive-attachment` | `server/customer-portal.mjs:412` |
| POST | `/api/operations-centre/customer-portals/attachment` | `server/customer-portal.mjs:413` |
| GET | `/api/customer-portal/:organizationId/attachments/:shareId` | `server/customer-portal.mjs:415` |
| POST | `/api/operations-centre/customer-portals/training` | `server/customer-portal.mjs:426` |
| GET | `/api/customer-portal/:organizationId/training` | `server/customer-portal.mjs:428` |
| POST | `/api/customer-portal/:organizationId/accept-proposal` | `server/customer-portal.mjs:432` |
| GET | `/api/customer-portal/:organizationId/content/:recordId` | `server/customer-portal.mjs:436` |
| GET | `/api/customer-portal/:organizationId` | `server/customer-portal.mjs:437` |
| GET | `/api/customer-portal/:organizationId/events` | `server/customer-portal.mjs:440` |
| POST | `/api/customer-portal/:organizationId/support` | `server/customer-portal.mjs:458` |
| GET | `/api/customer-portal/:organizationId/support-history` | `server/customer-portal.mjs:469` |
| POST | `/api/customer-portal/:organizationId/confirm-resolution` | `server/customer-portal.mjs:470` |
| POST | `/api/customer-portal/:organizationId/feedback` | `server/customer-portal.mjs:474` |
| GET | `/internal/evidence-gateway/owner-active` | `server/evidence-gateway-owner-bridge.mjs:18` |
| GET | `/api/agent/evidence-gateway/authorize` | `server/evidence-gateway-owner-bridge.mjs:23` |
| POST | `/api/agent/evidence-gateway/authorize` | `server/evidence-gateway-owner-bridge.mjs:32` |
| GET | `/api/agent/evidence-gateway/access` | `server/evidence-gateway-owner-bridge.mjs:48` |
| POST | `/api/agent/evidence-gateway/revoke` | `server/evidence-gateway-owner-bridge.mjs:52` |
| GET | `/` | `server/executive-governance.mjs:113` |
| POST | `/policy` | `server/executive-governance.mjs:122` |
| POST | `/` | `server/marketing-production-routes.mjs:6` |
| GET | `/api/operations-centre` | `server/operations-centre.mjs:219` |
| POST | `/api/operations-centre/transformation` | `server/operations-centre.mjs:220` |
| POST | `/api/operations-centre/drafts` | `server/operations-centre.mjs:221` |
| POST | `/api/operations-centre/decisions` | `server/operations-centre.mjs:222` |
| GET | `/api/operations-centre/employees` | `server/operations-centre.mjs:223` |
| POST | `/api/operations-centre/employee-grants` | `server/operations-centre.mjs:224` |
| GET | `/api/operations-centre/published-sops` | `server/operations-centre.mjs:228` |
| GET | `/api/operations-centre/knowledge-search` | `server/operations-centre.mjs:229` |
| GET | `/api/operations-centre/service-catalogue` | `server/operations-centre.mjs:230` |
| GET | `/api/operations-centre/review-due` | `server/operations-centre.mjs:231` |
| GET | `/api/operations-centre/review-request/:id` | `server/operations-centre.mjs:232` |
| POST | `/challenge` | `server/owner-step-up.mjs:15` |
| POST | `/complete` | `server/owner-step-up.mjs:16` |
| GET | `/catalog` | `server/pricing-request-routes.mjs:11` |
| POST | `/quote` | `server/pricing-request-routes.mjs:12` |
| GET | `/requests` | `server/pricing-request-routes.mjs:17` |
| POST | `/requests` | `server/pricing-request-routes.mjs:24` |
| POST | `/requests/:id/review` | `server/pricing-request-routes.mjs:44` |
| GET | `/api/private-pricing/rates` | `server/private-pricing-routes.mjs:34` |
| GET | `/api/private-pricing/estimates` | `server/private-pricing-routes.mjs:35` |
| POST | `/api/private-pricing/estimates` | `server/private-pricing-routes.mjs:38` |
| POST | `/api/private-pricing/preview` | `server/private-pricing-routes.mjs:44` |
| POST | `/api/private-pricing/actual-labour-preview` | `server/private-pricing-routes.mjs:51` |
| POST | `/api/private-pricing/rates` | `server/private-pricing-routes.mjs:55` |
| GET | `/api/admin/sentinel-qa/status` | `server/sentinel-qa-routes.mjs:40` |
| POST | `/api/admin/sentinel-qa/organizations` | `server/sentinel-qa-routes.mjs:81` |
| GET | `/api/admin/sentinel-qa/organizations/:organizationId/cleanup-preview` | `server/sentinel-qa-routes.mjs:127` |
| POST | `/api/admin/sentinel-qa/organizations/:organizationId/cleanup` | `server/sentinel-qa-routes.mjs:144` |
| POST | `/` | `server/sentinel-service-entitlement.mjs:44` |
| GET | `/status` | `server/workforce-google-routes.mjs:55` |
| GET | `/inbox` | `server/workforce-google-routes.mjs:60` |
| GET | `/threads/:id` | `server/workforce-google-routes.mjs:64` |
| GET | `/appointments` | `server/workforce-google-routes.mjs:65` |
| POST | `/run-once` | `server/workforce-google-routes.mjs:74` |
| GET | `/` | `server/workforce-skill-routes.mjs:33` |
| GET | `/builtins` | `server/workforce-skill-routes.mjs:36` |
| GET | `/builtins/:role` | `server/workforce-skill-routes.mjs:37` |
| GET | `/packages` | `server/workforce-skill-routes.mjs:40` |
| GET | `/packages/scheduled/:job` | `server/workforce-skill-routes.mjs:44` |
| GET | `/packages/:id` | `server/workforce-skill-routes.mjs:48` |
| POST | `/packages/import` | `server/workforce-skill-routes.mjs:52` |
| GET | `/packages/:id/download` | `server/workforce-skill-routes.mjs:57` |
| POST | `/packages/:id/stage-revision` | `server/workforce-skill-routes.mjs:67` |
| POST | `/packages/:id/approve` | `server/workforce-skill-routes.mjs:84` |
| POST | `/packages/:id/revoke` | `server/workforce-skill-routes.mjs:90` |
| POST | `/packages/:id/configure` | `server/workforce-skill-routes.mjs:96` |
| GET | `/:id` | `server/workforce-skill-routes.mjs:102` |
| POST | `/validate` | `server/workforce-skill-routes.mjs:103` |
| POST | `/` | `server/workforce-skill-routes.mjs:109` |
| POST | `/:id/revise` | `server/workforce-skill-routes.mjs:113` |
| POST | `/:id/activate` | `server/workforce-skill-routes.mjs:118` |
| POST | `/:id/pause` | `server/workforce-skill-routes.mjs:124` |
| POST | `/:id/restore` | `server/workforce-skill-routes.mjs:136` |
| GET | `/:job` | `server/workforce-skill-scheduled.mjs:13` |
| GET | `/documents/:id` | `server/workforce-workspace-routes.mjs:40` |
| POST | `/run-once` | `server/workforce-workspace-routes.mjs:47` |

UI/source locators:

- `src/App.tsx`
- `src/components/AcademyImport.tsx`
- `src/components/AcademyJuniorAdmin.tsx`
- `src/components/AcademyLearners.tsx`
- `src/components/AcademyPublishing.tsx`
- `src/components/AdminConsole.tsx`
- `src/components/AgentApprovalInbox.tsx`
- `src/components/AiProviderSettings.tsx`
- `src/components/AppSwitcher.tsx`
- `src/components/BillingHistory.tsx`
- `src/components/CustomerOnboardingAdmin.tsx`
- `src/components/ExecutiveReviewPanel.tsx`
- `src/components/FFPROPlatformAdmin.tsx`
- `src/components/GoogleSignIn.tsx`
- `src/components/GoogleWorkforcePanel.tsx`
- `src/components/HubOverview.tsx`
- `src/components/InviteAcceptance.tsx`
- `src/components/Login.tsx`
- `src/components/MarketingPlatformAdmin.tsx`
- `src/components/MarketingProductionPanel.tsx`
- `src/components/MfaSetupQr.tsx`
- `src/components/OwnerAssistant.tsx`
- `src/components/OwnerCooWorkboardPanel.tsx`
- `src/components/OwnerToday.tsx`
- `src/components/POSPlatformAdmin.tsx`
- `src/components/PlatformAdminOverview.tsx`
- `src/components/PlatformAuditAdmin.tsx`
- `src/components/PlatformCustomersAdmin.tsx`
- `src/components/PlatformManualPaymentsAdmin.tsx`
- `src/components/PlatformPlansAdmin.tsx`
- `src/components/PricingConfigurator.tsx`
- `src/components/PricingRequestsAdmin.tsx`
- `src/components/SentinelQaAdmin.tsx`
- `src/components/Sidebar.tsx`
- `src/components/SignedTiquetEvidencePanel.tsx`
- `src/components/SkillPackageManager.tsx`
- `src/components/SupervisedTiquetTicketPicker.tsx`
- `src/components/TeamInviteAcceptance.tsx`
- `src/components/TiquetPlatformAdmin.tsx`
- `src/components/UserManagement.tsx`
- `src/components/WorkforceActionPanel.tsx`
- `src/components/WorkforceBriefingHistory.tsx`
- `src/components/WorkforceSkillManager.tsx`
- `src/components/WorkspaceBilling.tsx`
- `src/components/WorkspaceConnections.tsx`
- `src/components/WorkspaceSecurity.tsx`
- `src/components/WorkspaceTeam.tsx`
