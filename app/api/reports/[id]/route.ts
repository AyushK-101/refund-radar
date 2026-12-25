import {NextResponse} from 'next/server';
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {getInvestigations} from '../../../../lib/store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const printable=(text:string)=>text.replace(/[^\x20-\x7e]/g,'?');
const amount=(paise:number)=>`INR ${(paise/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params; const data=getInvestigations(); const item=data.investigations.find(c=>c.id===id);
 if(!item)return NextResponse.json({error:'Investigation not found'},{status:404});
 const pdf=await PDFDocument.create();let page=pdf.addPage([595,842]);const regular=await pdf.embedFont(StandardFonts.Helvetica);const bold=await pdf.embedFont(StandardFonts.HelveticaBold);let y=790;
 const line=(text:string,size=11,emphasis=false)=>{if(y<55){page=pdf.addPage([595,842]);y=790}const safe=printable(text);for(let start=0;start<safe.length;start+=84){page.drawText(safe.slice(start,start+84),{x:45,y,size,font:emphasis?bold:regular,color:rgb(.08,.15,.22)});y-=size+7}};
 line('REFUND RADAR',11,true);line('Investigation report',22,true);line(`Case ${item.id} | ${item.status.replaceAll('_',' ')} | Reference date ${data.referenceDate}`);y-=12;
 line('Summary',14,true);line(`Invoice: ${item.invoice}`);line(`Description: ${item.description}`);line(`Cancellation date: ${item.cancellation_date}`);line(`Expected refund deadline: ${item.deadline}`);line(`Expected refund: ${amount(item.expected_paise)}`);line(`Matched credits: ${amount(item.received_paise)}`);line(`Outstanding: ${amount(item.outstanding_paise)}`);y-=10;
 line('Evidence',14,true);line(`Cancellation evidence reference: ${item.email_id}`);line(`Payment reference: ${item.debit_id}`);if(item.matched_credits?.length)for(const c of item.matched_credits)line(`Credit ${c.id} | ${c.date} | ${amount(c.amount_paise)}`);else line('No credit matched by unique reference.');y-=10;
 line('Limitations',14,true);line('Matching relies on a unique exact reference and available records. A missing match');line('does not establish that money is lost or that a merchant acted improperly.');if(item.origin!=='uploaded'){line('Demo case: refund evidence is synthetic. INR values use an assumed GBP conversion.');}
 const bytes=await pdf.save();return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="refund-radar-report.pdf"`,'Cache-Control':'no-store'}});
}
