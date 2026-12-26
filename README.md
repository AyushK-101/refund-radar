# Refund Radar

**Find the money you forgot you were owed.** A local-first prototype that connects refund promises to bank credits, highlights cases requiring review, and explains the available evidence.

Refund Radar combines UCI retail cancellation records with fictional refund evidence. It is a rule-based demonstration, not a banking integration or an AI model. No account, external API, or credentials are required.

## Demo walkthrough

1. Run the app and open **Try live demo**. The dashboard seeds 100 synthetic investigation cases into a local SQLite database on first use.
2. Search or filter the queue, open a case, and inspect its expected refund, matched credits, and evidence IDs.
3. Open the money graph to explore the relationships. Select a case or node to inspect it.
4. Extract and review text locally from a PDF, EML or TXT file, then enter a refund promise manually or import structured JSON cases and credits. Import a **credit-only** bank CSV with manually mapped columns. ISO dates and positive INR values are required.
5. Download a case-specific PDF, draft and edit a follow-up, or mark a case resolved. Resolution persists locally.

## Quick start

Install Node.js 22.13+ (SQLite support is required), then from the project directory:

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To check the project:

```powershell
npm test
npm run benchmark
npm run build
npm run test:integration
```

The local database is created at `data/runtime/refund-radar.sqlite`, which is ignored by Git. Back it up before removing it. Set `REFUND_RADAR_DATA_DIR` to select a different directory; set `REFUND_RADAR_REFERENCE_DATE` to an ISO date to reproduce deadline calculations. Otherwise the reference date is the current UTC date.

## How matching works

Each case contains an expected refund and payment reference. Credits are stored independently. A credit is assigned only when its reference uniquely identifies a case, its date falls between cancellation and the reference date, and it does not exceed the remaining expected amount. A credit is used at most once. Multiple partial credits can be assigned to one case; unmatched and ambiguous credits are not included in credited totals. Unmatched credits with an exact outstanding amount and a date within the expected window are shown as suggestions, not matched automatically. All monetary calculations use integer paise.

The dashboard displays amounts requiring review, pending amounts, matched credits and case status counts. The graph illustrates a selected case; dashed relationships represent inferred associations. Status is a decision-support signal, not proof that money was lost or a merchant acted improperly.

## Data and currency

The demo uses [UCI Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail), Chen (2015), DOI 10.24432/C5BW33, licensed CC BY 4.0. UCI records retail cancellations, **not bank credits, refund promises, or emails**. Those supporting records and their references are generated. UCI prices are in GBP; demo amounts use the illustrative fixed assumption **£1 = ₹105**, not historical rates or actual INR transactions. See [data/README.md](data/README.md) for regeneration instructions and data provenance.

## Benchmark

`npm run benchmark` evaluates 400 constructed synthetic cases, with missing and unrelated references, date conflicts, partial credits and overpayments. A recorded run produced 100 true positives, 0 false positives and 50 false negatives: **precision 1.00, recall 0.667, F1 0.80**. Missing-reference positive cases account for the false negatives. This constructed benchmark is not a real-world accuracy estimate; generated references make many examples easier than real statements. Results are written to the locally ignored `artifacts/matching-benchmark.json`.

## Architecture

```mermaid
flowchart LR
  A[JSON cases / credit-only CSV] --> B[Validation and local SQLite]
  B --> C[Reference-based reconciliation]
  C --> D[Dashboard and investigation]
  C --> E[Interactive graph]
  C --> F[PDF report]
  G[UCI cancellation data + synthetic evidence] --> B
```

Built with Next.js, TypeScript, SQLite, React Flow, Recharts and pdf-lib. The UCI import script uses ExcelJS. An older Python FastAPI prototype remains in `backend/`; it is **not connected** to the application.

## Limitations and privacy

- CSV upload accepts credit-only rows; it does not infer transaction direction. PDF, EML and TXT extraction is a temporary text preview; files and extracted text are not stored, evidence must be manually entered, scanned PDFs need OCR, and email attachments and HTML-only bodies are not parsed. JSON cases must be supplied in the documented shape shown in the app.
- Automatic matching without a unique reference, duplicate-debit detection, ML training, RAG and hosted agents are not implemented. No model accuracy or agent capability is claimed.
- The PDF uses `INR` text rather than a rupee glyph. The complaint draft is editable and never sent automatically.
- Uploaded data is stored locally without authentication or encryption. Use fictional data for a public demo; do not expose the local app or its database to the internet.
- Dependency advisories remain in the spreadsheet import dependency tree. Only process trusted source workbooks. See `npm audit` for current details.
- Unit tests cover reconciliation rules and CSV parsing. The isolated integration test exercises PDF/EML extraction, JSON case import, CSV credit matching, duplicate rejection, PDF generation and resolution. The dashboard was visually inspected at desktop and 390px mobile viewport; this is not a full browser end-to-end test. The manual-entry form records user-supplied facts and does not verify documents.

## Résumé description

Built a local-first transaction-reconciliation prototype using Next.js and SQLite, with integer-paise accounting, reference-based partial-refund matching, interactive evidence graphs and PDF reports. Evaluated matching on a 400-case constructed synthetic benchmark; documented limitations and data provenance.
