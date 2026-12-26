export function reconcile(record, referenceDate) {
  const expected = record.expected_paise;
  const received = record.received_paise;
  if (!Number.isSafeInteger(expected) || expected <= 0 || !Number.isSafeInteger(received) || received < 0) throw new Error('Invalid paise amounts');
  const outstanding = Math.max(0, expected - received);
  let status = outstanding === 0 ? 'MATCHED' : received > 0 ? 'PARTIALLY_REFUNDED' : referenceDate <= record.deadline ? 'PENDING' : 'POTENTIALLY_MISSING';
  if (record.resolved) status = 'RESOLVED';
  return {...record, outstanding_paise: outstanding, status};
}

// Only explicit, unique payment references are auto-matched. Equal amounts alone
// are intentionally insufficient: they can represent unrelated transactions.
export function matchCredits(cases, credits, referenceDate) {
  const byReference = new Map();
  for (const c of cases) {
    if (!c.payment_ref) continue;
    const key = c.payment_ref.trim().toUpperCase();
    byReference.set(key, [...(byReference.get(key) || []), c]);
  }
  const allocations = new Map(cases.map(c => [c.id, []]));
  const unmatched = [];
  const seen = new Set();
  for (const credit of [...credits].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))) {
    if (seen.has(credit.id)) throw new Error('Duplicate credit ID');
    seen.add(credit.id);
    if (!Number.isSafeInteger(credit.amount_paise) || credit.amount_paise <= 0) throw new Error('Invalid credit amount');
    if (credit.date > referenceDate) { unmatched.push({...credit, reason:'AFTER_REFERENCE_DATE'}); continue; }
    const candidates = credit.payment_ref ? byReference.get(credit.payment_ref.trim().toUpperCase()) || [] : [];
    if (candidates.length !== 1) { unmatched.push({...credit, reason:candidates.length ? 'AMBIGUOUS_REFERENCE' : 'NO_REFERENCE_MATCH'}); continue; }
    const order = candidates[0];
    if (credit.date < order.cancellation_date) { unmatched.push({...credit,reason:'BEFORE_CANCELLATION'}); continue; }
    const prior = allocations.get(order.id);
    const total = prior.reduce((sum,c)=>sum+c.amount_paise,0);
    if (total + credit.amount_paise > order.expected_paise) { unmatched.push({...credit,reason:'EXCEEDS_EXPECTED'}); continue; }
    prior.push(credit);
  }
  const reconciled=cases.map(c=>{const matched=allocations.get(c.id);return reconcile({...c,received_paise:matched.reduce((sum,x)=>sum+x.amount_paise,0),matched_credits:matched},referenceDate)});
  // Equal value and a plausible date are only suggestions, never automatic matches.
  const suggestions=unmatched.filter(c=>c.reason==='NO_REFERENCE_MATCH').flatMap(credit=>reconciled.filter(c=>!c.resolved && c.outstanding_paise===credit.amount_paise && credit.date>=c.cancellation_date && credit.date<=c.deadline).map(c=>({credit_id:credit.id,case_id:c.id,reason:'Exact outstanding amount within expected window; reference not verified'})));
  return {cases:reconciled,unmatched,suggestions};
}

export function summarize(records) {
  const open = records.filter(x => !['MATCHED', 'RESOLVED'].includes(x.status));
  return {requires_review_paise: open.filter(x=>x.status !== 'PENDING').reduce((n,x)=>n+x.outstanding_paise,0), pending_paise: open.filter(x=>x.status === 'PENDING').reduce((n,x)=>n+x.outstanding_paise,0), received_paise: records.reduce((n,x)=>n+x.received_paise,0), open_count: open.length};
}
