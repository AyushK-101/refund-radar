export type Credit = {id:string; payment_ref:string|null; date:string; amount_paise:number};
export type RecordData = {id:string; invoice:string; description:string; cancellation_date:string; deadline:string; expected_paise:number; received_paise:number; debit_id:string; email_id:string; resolved:number; payment_ref?:string; origin?:string};
export type Investigation = RecordData & {outstanding_paise:number;status:string;matched_credits?:Credit[]};
export function reconcile(record:RecordData, referenceDate:string):Investigation;
export function summarize(records:Investigation[]):{requires_review_paise:number;pending_paise:number;received_paise:number;open_count:number};
export function matchCredits(cases:RecordData[],credits:Credit[],referenceDate:string):{cases:Investigation[];unmatched:(Credit & {reason:string})[];suggestions:{credit_id:string;case_id:string;reason:string}[]};
