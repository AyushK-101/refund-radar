import {matchCredits} from '../lib/reconcile.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
// Deterministic constructed test set; labels never enter the matcher.
const cases=[],credits=[],truth=new Map();
for(let i=0;i<400;i++){
 const id=`CASE-${i}`,ref=`PAY-${i}`,kind=i%8;
 cases.push({id,payment_ref:ref,cancellation_date:'2024-01-01',deadline:'2024-01-10',expected_paise:100000+(i%13)*100,received_paise:0,resolved:0});
 if(kind===0)continue;
 const credit={id:`CR-${i}`,payment_ref:ref,date:'2024-01-05',amount_paise:100000+(i%13)*100};
 if(kind===2)credit.payment_ref=null;
 if(kind===3)credit.payment_ref=`UNRELATED-${i}`;
 if(kind===4)credit.date='2023-12-31';
 if(kind===5)credit.amount_paise+=1;
 if(kind===6)credit.amount_paise=Math.floor(credit.amount_paise/2);
 if(kind===7)credit.date='2024-03-01';
 credits.push(credit);
 if([1,2,6].includes(kind))truth.set(credit.id,id);
}
const start=performance.now();const result=matchCredits(cases,credits,'2024-02-01');const latencyMs=performance.now()-start;
const predicted=new Map();for(const c of result.cases)for(const credit of c.matched_credits)predicted.set(credit.id,c.id);
let tp=0,fp=0,fn=0;for(const [id,caseId] of predicted){if(truth.get(id)===caseId)tp++;else fp++}for(const [id,caseId] of truth)if(predicted.get(id)!==caseId)fn++;
const precision=tp/(tp+fp),recall=tp/(tp+fn);const output={dataset:'Constructed synthetic reference-matching challenge v1',cases:cases.length,credits:credits.length,truthPairs:truth.size,tp,fp,fn,precision,recall,f1:2*precision*recall/(precision+recall),latencyMs,limitations:'Constructed labels; missing-reference positives cannot be matched by this ruleset. Not real-world performance.'};mkdirSync('artifacts',{recursive:true});writeFileSync('artifacts/matching-benchmark.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output,null,2));
