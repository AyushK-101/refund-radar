import {parseString} from '@fast-csv/parse';

export function parseCreditCsv(input, mapping) {
  if (typeof input !== 'string' || Buffer.byteLength(input, 'utf8') > 1000000) return Promise.reject(new Error('CSV exceeds 1 MB or is invalid.'));
  const fields=['id','date','reference','amount'];
  if (!mapping || !fields.every(k => typeof mapping[k] === 'string' && mapping[k].trim())) return Promise.reject(new Error('Map all four columns.'));
  if (new Set(fields.map(k=>mapping[k])).size !== 4) return Promise.reject(new Error('Each field needs a different column.'));
  return new Promise((resolve,reject)=>{
    const credits=[];
    const parser=parseString(input,{headers:true,ignoreEmpty:true,trim:true,strictColumnHandling:true});
    parser.on('error',reject).on('data-invalid',()=>reject(new Error('A row has the wrong number of columns.'))).on('data',row=>{
      try {
        if(credits.length>=1000) throw Error('Maximum 1,000 rows.');
        for(const key of fields) if(!(mapping[key] in row)) throw Error(`Column ${mapping[key]} was not found.`);
        const id=row[mapping.id],date=row[mapping.date],ref=row[mapping.reference],value=row[mapping.amount];
        if(!id || id.length>200 || ref.length>200 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date+'T00:00:00Z')) || new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date) throw Error(`Invalid ID or ISO date in row ${credits.length+2}.`);
        if(!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(value)) throw Error('Amounts must be positive INR values with at most two decimal places.');
        const [rupees,p='']=value.replace(/,/g,'').split('.');const amount=Number(rupees)*100+Number(p.padEnd(2,'0'));
        if(!Number.isSafeInteger(amount)||amount<=0)throw Error('Invalid credit amount.');
        credits.push({id,date,payment_ref:ref||null,amount_paise:amount});
      } catch(e) {parser.destroy(e);}
    }).on('end',()=>credits.length?resolve(credits):reject(new Error('No rows found.')));
  });
}
