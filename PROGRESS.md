# Build progress

## Completed
- Added local extractable PDF, plain-text EML and TXT previews; manual entry remains necessary. Added non-binding amount/date suggestions and tested extraction using generated PDF and EML fixtures.
- Added a manual refund-promise form and an isolated integration test for JSON case import, CSV credit matching, duplicate rejection, PDF generation and resolution.
- Extracted CSV intake validation and added tests for quoted Indian-formatted values, invalid dates, negative amounts, missing columns and malformed grouping.
- Added a downloadable case-specific PDF report based on computed investigation data and matched credit IDs. The report uses INR text (Helvetica lacks the rupee glyph).
- Dashboard now exposes the first 10 unmatched credits and the reason each was excluded. Unit tests and TypeScript checks pass; this UI change has not been browser-tested.
- Added local credit-only CSV intake with explicit column mapping and atomic persistence. This does not infer transaction direction or extract PDFs/emails.
- Added a local validated JSON case/credit importer with database transactions and a reproducible constructed matching benchmark (precision 1.00, recall 0.667 on its synthetic cases).
- Added separately stored synthetic credits and conservative unique-reference matching, with tests for partial credits, ambiguous references, date bounds, over-allocation and reuse.
- Next.js server API seeds local SQLite from generated evidence, calculates statuses and INR totals using integer paise, persists resolution, and serves the dashboard, case detail and graph. See README for limitations.
- Imported 541,909 UCI Online Retail rows and created INR-converted monthly aggregates and 100 synthetic cancellation-based examples; labels are stored separately. Added a research visualization with conversion disclosure.
- Next.js App Router UI, dashboard visualizations, React Flow knowledge graph, investigation timeline, complaint TXT download, report print workflow.
- FastAPI offline demo endpoints and basic API tests.

## Next steps
1. Test CSV import end to end against an isolated database, including duplicate IDs, malformed rows, quoting and rollback; add mixed debit/credit support.
2. Implement PDF/email evidence ingestion, non-reference matching, duplicate detection, and report PDF generation.
3. Build a realistic held-out benchmark, add measured ML/retrieval experiments, security fixes, and browser/mobile testing.
