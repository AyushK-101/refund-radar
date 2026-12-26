import {NextResponse} from 'next/server';
import {parseCreditCsv} from '../../../lib/csv-intake.mjs';
import {importRecords} from '../../../lib/store';
export const runtime='nodejs';
export async function POST(request:Request){try{const body=await request.json();const credits=await parseCreditCsv(body.csv,body.mapping);importRecords([],credits);return NextResponse.json({credits:credits.length});}catch(e){const msg=e instanceof Error?e.message:'Invalid CSV.';return NextResponse.json({error:msg.includes('UNIQUE constraint')?'A transaction ID already exists; no rows were imported.':msg},{status:400});}}
