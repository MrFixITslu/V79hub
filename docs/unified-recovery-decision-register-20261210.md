# Remaining recovery and release decisions — proposed, not approved

## Secure cold offline restart
A. Verified online sign-in after device/browser restart, keep encrypted export and reserve cash/stock during existing authenticated offline tab. Current implemented design, smallest attack surface; does not meet cold offline restart acceptance.
B. Enrolled device-bound offline authorization with server-signed scoped limited-duration capability, local operator unlock, hardware-backed non-exportable key where supported, encrypted local queue, no offline remote actions, reserved stock only. Recommended design for review if cold restart is a required launch feature. Explicitly define device support, revocation exposure, offline maximum, operator identity, key recovery and theft/loss handling. Server must always recheck before replay; cannot promise live revocation while disconnected. Never persist reusable Hub session token or silently re-enable cached permissions.
C. Dedicated native POS client using OS keystore and hardware device identity. Stronger device assurance on supported devices but substantially greater implementation and support costs. Defer unless browser device limits require it.
No implementation of B or C without agreed offline authorization boundary. Existing A remains safe fallback.

## Lost device
Recommended: freeze register obligation and reserved stock, retrieve encrypted backup and reconcile under the original verified cashier where possible. If device or queue is irrecoverable, require recorded incident, physical cash/stock count, independent evidence of already posted sales, manager review and founder-authorized compensating movement (never fabricate a sale or delete a receipt). Define authority, segregation of duties, receipt IDs, audit retention and exact compensation semantics before adding any forced-reconciliation API. No expiry-only release. This policy also protects rollback from bypassing active leases.

## Durable commercial commitment
Reference checkpoint060. Prefer approved durable obligation with exact immutable provider/customer mapping; later withdrawal requires reviewed cancellation/compensation. No change to current commercial business rules without owner approval.

## Independent work and operational gate
Remaining code/feature parity and exact source reconciliation can proceed independently. Current inventory is static; no feature-completion claim. Acer capacity remains below policy, source freeze not approved, release CI/build/staging/backup/approval/deploy/verify still outstanding. New search credentials must be distinct and configured only with appropriate scope. No production changes.
