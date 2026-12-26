import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { matchCredits, summarize, type RecordData, type Credit } from './reconcile.mjs';

const referenceDate = process.env.REFUND_RADAR_REFERENCE_DATE || new Date().toISOString().slice(0,10);
type Seed = { id:string; source:{invoice:string;description:string;cancellationDate:string}; syntheticEvidence:{bankDebitId:string;cancellationEmailId:string;expectedRefundPaise:number;receivedCreditPaise:number} };
function database() {
  const directory = process.env.REFUND_RADAR_DATA_DIR || path.join(process.cwd(), 'data', 'runtime');
  mkdirSync(directory, {recursive:true});
  const db = new DatabaseSync(path.join(directory,'refund-radar.sqlite'));
  db.exec('PRAGMA foreign_keys = ON; CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, invoice TEXT NOT NULL, description TEXT NOT NULL, cancellation_date TEXT NOT NULL, deadline TEXT NOT NULL, expected_paise INTEGER NOT NULL CHECK(expected_paise > 0), received_paise INTEGER NOT NULL CHECK(received_paise >= 0), debit_id TEXT NOT NULL UNIQUE, email_id TEXT NOT NULL UNIQUE, resolved INTEGER NOT NULL DEFAULT 0 CHECK(resolved IN (0,1)))');
  db.exec('CREATE TABLE IF NOT EXISTS bank_credits (id TEXT PRIMARY KEY, payment_ref TEXT, date TEXT NOT NULL, amount_paise INTEGER NOT NULL CHECK(amount_paise > 0)); CREATE INDEX IF NOT EXISTS credits_ref_idx ON bank_credits(payment_ref); CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  if (!(db.prepare('PRAGMA table_info(cases)').all() as {name:string}[]).some(c=>c.name==='origin')) db.exec("ALTER TABLE cases ADD COLUMN origin TEXT NOT NULL DEFAULT 'synthetic'");
  const count = db.prepare('SELECT COUNT(*) as n FROM cases').get() as {n:number};
  if (count.n === 0) {
    const seed = JSON.parse(readFileSync(path.join(process.cwd(), 'data/generated/synthetic-cases.json'),'utf8')) as {cases:Seed[]};
    const insert = db.prepare('INSERT INTO cases(id, invoice, description, cancellation_date, deadline, expected_paise, received_paise, debit_id, email_id) VALUES (?,?,?,?,?,?,?,?,?)');
    db.exec('BEGIN');
    try { for (const c of seed.cases) { const d = new Date(`${c.source.cancellationDate}T00:00:00Z`); d.setUTCDate(d.getUTCDate()+7); insert.run(c.id,c.source.invoice,c.source.description,c.source.cancellationDate,d.toISOString().slice(0,10),c.syntheticEvidence.expectedRefundPaise,c.syntheticEvidence.receivedCreditPaise,c.syntheticEvidence.bankDebitId,c.syntheticEvidence.cancellationEmailId); } db.exec('COMMIT'); } catch(e) { db.exec('ROLLBACK'); throw e; }
  }
  if (!db.prepare("SELECT value FROM metadata WHERE key='credits_seed_v1'").get()) {
    const seed = JSON.parse(readFileSync(path.join(process.cwd(), 'data/generated/synthetic-cases.json'),'utf8')) as {cases:Seed[]};
    const insert = db.prepare('INSERT INTO bank_credits(id, payment_ref, date, amount_paise) VALUES (?,?,?,?)');
    db.exec('BEGIN');
    try { for (const c of seed.cases) { if (!c.syntheticEvidence.receivedCreditPaise) continue; const d=new Date(`${c.source.cancellationDate}T00:00:00Z`); d.setUTCDate(d.getUTCDate()+3); insert.run(`${c.id}-CREDIT`, c.syntheticEvidence.bankDebitId, d.toISOString().slice(0,10), c.syntheticEvidence.receivedCreditPaise); } db.prepare("INSERT INTO metadata(key,value) VALUES ('credits_seed_v1','done')").run(); db.exec('COMMIT'); } catch(e) { db.exec('ROLLBACK'); throw e; }
  }
  return db;
}
export function getInvestigations() { const db=database(); try {const rows=db.prepare('SELECT * FROM cases ORDER BY id').all() as RecordData[]; const credits=db.prepare('SELECT * FROM bank_credits ORDER BY date,id').all() as Credit[]; const result=matchCredits(rows.map(row=>({...row,payment_ref:row.debit_id})),credits,referenceDate);return {investigations:result.cases,unmatchedCredits:result.unmatched,suggestions:result.suggestions,summary:summarize(result.cases),referenceDate};} finally {db.close()} }
export function setResolved(id:string,resolved:boolean) {const db=database();try {const result=db.prepare('UPDATE cases SET resolved=? WHERE id=?').run(resolved?1:0,id);return result.changes>0;}finally{db.close()}}
export function importRecords(cases:RecordData[],credits:Credit[]) {const db=database();try {db.exec('BEGIN'); const addCase=db.prepare("INSERT INTO cases(id,invoice,description,cancellation_date,deadline,expected_paise,received_paise,debit_id,email_id,origin) VALUES (?,?,?,?,?,?,0,?,?,'uploaded')");const addCredit=db.prepare('INSERT INTO bank_credits(id,payment_ref,date,amount_paise) VALUES (?,?,?,?)');for(const c of cases)addCase.run(c.id,c.invoice,c.description,c.cancellation_date,c.deadline,c.expected_paise,c.debit_id,c.email_id);for(const c of credits)addCredit.run(c.id,c.payment_ref,c.date,c.amount_paise);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}}
