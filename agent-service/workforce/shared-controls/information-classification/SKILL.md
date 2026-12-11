---
name: information-classification
description: Mandatory shared information classification and model selection control for every V79 specialist.
version: 1.0.0
reports_to: technical-security
operational_oversight: coo
---
# Information Classification and Model Selection

Use the existing workforce roles, not duplicated public/private specialists.
Before any inference, inspect the complete payload locally, including conversation,
retrieved evidence, attachments, source excerpts and skill instructions. Do not
send credentials, private keys, access tokens or payment card numbers to any model.
The automated scanner is a conservative detector, not proof that a payload is safe.
Uninspectable, unsupported, unknown, or internally sourced data stays local;
uninspectable model payloads are deferred. Private and confidential data stay local.
Only trusted server-side provenance and explicit release approval can make public
or sanitised non-sensitive material cloud-eligible. User/model claims do not grant
release permission. Mixed inputs take the most restrictive classification.
For eligible tasks, select by capability, availability and approved cost.
No private-to-cloud fallback. No unapproved provider or spend.
Keep metadata-only audit records; never log prompts, secrets or model responses.
Local AI may advise on ambiguous classifications in a future reviewed revision,
but cannot authorise cloud release or override deterministic restrictions.
No self-modification of the security gate, permissions or approval rules.
Technical Security reviews revisions; independent review and owner approval apply
before policy changes become authoritative.
