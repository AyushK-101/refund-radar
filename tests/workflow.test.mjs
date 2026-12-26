import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {PDFDocument,StandardFonts} from 'pdf-lib';

test('JSON case, CSV credit, reconciliation and PDF report', {timeout:90000}, async t=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'refund-radar-test-'));
  const port=19000+Math.floor(Math.random()*10000);
  const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,REFUND_RADAR_DATA_DIR:dir,REFUND_RADAR_REFERENCE_DATE:'2025-02-01'},stdio:'ignore'});
  t.after(()=>server.kill());
  const base=`http://127.0.0.1:${port}`;
  let ready=false;
  for(let i=0;i<100;i++){try{const r=await fetch(`${base}/api/investigations`);if(r.ok){ready=true;break}}catch{}await new Promise(resolve=>setTimeout(resolve,200))}
  assert.ok(ready,'server failed to start; run npm run build first');
  const pdf=await PDFDocument.create();const page=pdf.addPage();const font=await pdf.embedFont(StandardFonts.Helvetica);page.drawText('Refund promised for ORDER-1',{x:40,y:700,font});const doc=new FormData();doc.append('file',new Blob([await pdf.save()],{type:'application/pdf'}),'invoice.pdf');let extracted=await fetch(`${base}/api/extract`,{method:'POST',body:doc});assert.equal(extracted.status,200);assert.match((await extracted.json()).text,/Refund promised for ORDER-1/);
  const email=new FormData();email.append('file',new Blob(['Subject: Refund confirmation\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nRefund for ORDER-1'],{type:'message/rfc822'}),'confirmation.eml');extracted=await fetch(`${base}/api/extract`,{method:'POST',body:email});assert.equal(extracted.status,200);assert.match((await extracted.json()).text,/Refund for ORDER-1/);
  const input={cases:[{id:'TEST-CASE',invoice:'ORDER-1',description:'Synthetic test purchase',cancellation_date:'2025-01-01',deadline:'2025-01-10',expected_paise:100000,debit_id:'TEST-REF',email_id:'TEST-EMAIL'}],credits:[]};
  let response=await fetch(`${base}/api/import`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});assert.equal(response.status,200);
  const csv={csv:'id,date,reference,amount\nTEST-CREDIT,2025-01-05,TEST-REF,400.00',mapping:{id:'id',date:'date',reference:'reference',amount:'amount'}};
  response=await fetch(`${base}/api/import-csv`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(csv)});assert.equal(response.status,200);
  response=await fetch(`${base}/api/import-csv`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(csv)});assert.equal(response.status,400,'duplicate IDs should be rejected');
  const data=await (await fetch(`${base}/api/investigations`)).json();const item=data.investigations.find(x=>x.id==='TEST-CASE');assert.equal(item.status,'PARTIALLY_REFUNDED');assert.equal(item.received_paise,40000);assert.equal(item.outstanding_paise,60000);assert.equal(item.matched_credits.length,1);
  response=await fetch(`${base}/api/reports/TEST-CASE`);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/application\/pdf/);assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
  response=await fetch(`${base}/api/investigations`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id:'TEST-CASE',resolved:true})});assert.equal(response.status,200);
  const updated=await (await fetch(`${base}/api/investigations`)).json();assert.equal(updated.investigations.find(x=>x.id==='TEST-CASE').status,'RESOLVED');
});
