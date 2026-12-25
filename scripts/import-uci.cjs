const ExcelJS = require('exceljs');
const fs = require('node:fs');
const path = require('node:path');

// Illustration only: a fixed assumed rate, not a historical FX series.
const INR_PER_GBP = 105;
const input = process.argv[2] || 'data/uci/Online Retail.xlsx';
const months = new Map();
const syntheticCases = [];
let rows = 0, cancellations = 0, skipped = 0;
async function main() {
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(input, { sharedStrings: 'cache', styles: 'cache', worksheets: 'emit' });
  for await (const sheet of reader) {
    for await (const row of sheet) {
      if (row.number === 1) continue;
      const invoice = String(row.getCell(1).value || '');
      const quantity = Number(row.getCell(4).value);
      const date = row.getCell(5).value;
      const unitPrice = Number(row.getCell(6).value);
      if (!(date instanceof Date) || !Number.isFinite(quantity) || !Number.isFinite(unitPrice)) { skipped++; continue; }
      rows++;
      const month = date.toISOString().slice(0, 7);
      const current = months.get(month) || { month, salesPaise: 0, cancellationPaise: 0, rows: 0 };
      // Round the original GBP unit price to pence, then apply the fixed integer rate.
      const valuePaise = Math.round(unitPrice * 100) * Math.abs(quantity) * INR_PER_GBP;
      if (invoice.toUpperCase().startsWith('C')) { cancellations++; current.cancellationPaise += valuePaise; }
      else if (quantity > 0) current.salesPaise += valuePaise;
      if (invoice.toUpperCase().startsWith('C') && valuePaise > 0 && syntheticCases.length < 100) {
        const id = `SYN-${String(syntheticCases.length + 1).padStart(4, '0')}`;
        const scenario = ['missing', 'received', 'partial', 'pending'][syntheticCases.length % 4];
        const receivedPaise = scenario === 'received' ? valuePaise : scenario === 'partial' ? Math.floor(valuePaise / 2) : 0;
        syntheticCases.push({ id, source: { invoice, description: String(row.getCell(3).value || ''), cancellationDate: date.toISOString().slice(0,10), illustrativeAmountPaise: valuePaise }, syntheticEvidence: { bankDebitId: `${id}-DEBIT`, cancellationEmailId: `${id}-EMAIL`, expectedRefundPaise: valuePaise, receivedCreditPaise: receivedPaise }, syntheticGroundTruth: { scenario, outstandingPaise: valuePaise - receivedPaise } });
      }
      current.rows++;
      months.set(month, current);
    }
  }
  const output = { source: 'UCI Online Retail', sourceUrl: 'https://archive.ics.uci.edu/dataset/352/online+retail', license: 'CC BY 4.0', currency: 'INR', conversion: 'Illustrative fixed assumption: £1 = ₹105; not historical FX', rows, cancellations, skipped, months: [...months.values()].sort((a,b)=>a.month.localeCompare(b.month)) };
  fs.mkdirSync('data/generated', { recursive: true });
  fs.writeFileSync('data/generated/uci-summary.json', JSON.stringify(output, null, 2) + '\n');
  fs.writeFileSync('data/generated/synthetic-cases.json', JSON.stringify({ disclaimer: 'Synthetic evidence derived from UCI cancellation rows; no actual bank credits, emails, or refund outcomes are observed.', cases: syntheticCases.map(({syntheticGroundTruth, ...visible}) => visible) }, null, 2) + '\n');
  fs.writeFileSync('data/generated/synthetic-ground-truth.json', JSON.stringify({ disclaimer: 'Evaluation labels only; never use as inference input.', cases: syntheticCases.map(({id, syntheticGroundTruth}) => ({id, ...syntheticGroundTruth})) }, null, 2) + '\n');
  console.log(`Imported ${rows} rows, ${cancellations} cancellation rows, ${months.size} months; skipped ${skipped}.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
