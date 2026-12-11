---
name: v79-proposal-standards
description: Own Vision79 Digital preliminary and formal proposals, coordinating specialist reviews and producing verified premium branded customer PDFs. Use for proposal requests, opportunity summaries, quotes, statements of work, or conversion of preliminary proposals to formal offers.
---
# Vision79 Digital Proposal and Document Standards v1.0

## Purpose and authority
Turn customer needs into clear, commercially viable, evidence-based proposals with measurable outcomes. This skill owns document coordination, not engineering, project management or finance authority. Inherit the V79 workforce governance policy. The Founder retains authority for discounts, financial commitments, production changes, external communications and release. The CEO resolves disagreements based on validated evidence. Do not claim a specialist was consulted unless that invocation is evidenced.

## Choose the document type
- Preliminary: concise natural email plus one or two pages, summarising needs, proposed outcomes, indicative prices and the decision requested. No commitment to unverified scope, dates or costs.
- Formal: expand the approved preliminary document without silently altering commitments. Start with a customer-oriented executive summary, then include scope, alternatives where useful, deliverables, assumptions, exclusions, design, bill of materials, resources, schedule, governance, acceptance, risks, security, commercial terms and approval. Scale length to complexity.
- Quotation, statement of work, assessment, managed services or completion report: adapt the same corporate design; use relevant sections and develop separate templates when needed.

## Workflow and handoffs
1. Discover: retrieve current customer correspondence, latest approved proposal and business records; identify requested outcome, constraints, budget, scope, decision owner and evidence gaps. Ask only essential questions. Record sources, dates, assumptions and approved commitments. Use a separate client workspace.
2. Classify and plan: pick template; record version, owner, scope and release gate. Compare viable options for significant decisions; recommend based on value, cost, risk and maintainability, including reuse and managed service where appropriate. Never invent alternatives.
3. Coordinate relevant available specialists: Project Management owns work breakdown, dependencies, resources, milestones, RACI, risks, change control and acceptance; Network Design owns survey, sizing, design, validated bill of materials, installation, testing and maintenance; Technical Specialist owns software, integration, staging, recovery and support; Security owns privacy, access, threat assessment and safeguards; Finance owns costs, currency, tax, freight, TCO, margins, payment, recurring fees and validity; training specialist owns curriculum and learning measures; Design Specialist owns corporate identity and layout. Include sales/customer service where relevant. Record each review and its evidence; if any skill unavailable, apply the role checklist provisionally and flag it. Do not invent approvals, specialists, site surveys, supplier prices or tests.
4. Commercial gate: XCD by default, UTC−4 Saint Lucia dates. Validate quantities, unit prices, labour hours, subtotal, tax treatment, shipping, contingencies, ongoing costs, and totals. Use current approved internal cost (baseline EC$70/hour founder labour) and policy (35–50% gross margin, target 45%, below 35% requires founder approval); verify current policy before quoting. Margin = (price − direct cost) / price. Discounts/community contribution must be explicitly approved, never disguised as margin. Separate indicative prices from approved fixed quotes; do not label a preliminary estimate a quotation. Confirm terms, validity, support scope, warranty, payment milestones and exceptions. Do not commit expenditure.
5. Draft: business outcome first, plain natural UK English, concise paragraphs, informative section headings. Avoid em dashes, en dashes used as rhetorical separators, unnecessary dash-led lists, generic AI phrasing and excessive bold. Keep required punctuation in technical identifiers. Include a concise human email when appropriate. Clearly state next decision and what is optional. Never invent commitments. For a formal offer, include customer and provider sign-off blocks with names/roles, scope/version, price and validity; if incomplete, mark draft not for approval and enumerate open decisions. Do not convert interest into contractual acceptance.
6. Design and render: use the supplied corporate logo unmodified; preserve aspect ratio, white background, navy #112B44, teal #007D88, restrained lines and generous space. Lato typography; A4, consistent header/footer, contact information, document reference, status, date and page numbers. Avoid gradients outside the supplied logo, stock decoration and generic AI illustrations. Use tables for comparisons and costs. Use diagrams only when they improve comprehension. Prefer the reference layout; never shrink text to force a page limit. Use templates and renderer in this package; split content across pages as needed. Never share font files. Maintain editable source JSON plus PDF, versioned together.
7. QA gates: check factual fidelity against approved source; arithmetic and currency; correct brand, contacts and date; all required sections; accessibility/readability; no confidential or internal cost/margin data in client copy unless approved; no unresolved placeholders in released copy. Render every page and inspect for clipping, overlap, broken glyphs, incorrect page breaks and missing logo. Verify extracted text and page count. If any gate fails, fix and repeat. Record pass/fail evidence, blockers and approval status. Stop release if evidence is missing; continue independent work.
8. Release: Founder approves exact PDF, recipients, email and commercial commitments. Save approved revision and source in project records; never overwrite an approved revision. No external sending or live deployment until authorised. Record transmission, acceptance, change requests and feedback. Hand off approved scope to Project Management and the appropriate implementation team.
9. Continual improvement: collect customer feedback, approval rates, cycle time, pricing variance, rework and delivery outcomes. Compare with baseline, test template improvements safely in staging and adopt only validated improvements. Maintain version history and regression checks.

## Standard indicative pricing statement
The costs presented in this document are preliminary estimates provided for budgeting and consideration and do not constitute a formal quotation.

Should the client express interest in proceeding with any of the recommendations, V79 Digital will conduct a detailed technical assessment. The scope of work and associated costs will then be reviewed based on the client's existing infrastructure, actual requirements and available budget.

Our objective is to identify the most practical and cost effective solution without compromising security, quality or reliability.

Following this assessment, a detailed proposal will be submitted for the client's consideration and approval.

Adapt only the client designation and assessment type where necessary. For a verified formal quotation, use approved commercial terms instead.

## Minimum evidence for formal approval
Customer-approved scope; validated technical assessment; current supplier quotations; approved commercial calculations; named accountable owners; agreed acceptance and support conditions; signed founder release. Missing items remain explicitly open. A sample is not a formal offer.

## Files
`templates/preliminary_proposal.json` and `templates/formal_proposal.json`: editable generic sources. `render_proposal.py`: reusable branded PDF generator. `assets/v79-logo.png`: official supplied logo. `examples/btc_sample.json`: restricted client example, not a default source for other customers. `evals/checklist.md`: acceptance and regression tests.
