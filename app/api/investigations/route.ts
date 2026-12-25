import { NextResponse } from 'next/server';
import { getInvestigations, setResolved } from '../../../lib/store';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() { try {return NextResponse.json(getInvestigations());} catch {return NextResponse.json({error:'Could not load local investigations.'},{status:500});} }
export async function PATCH(request:Request) { try {const body=await request.json(); if(typeof body.id!=='string'||typeof body.resolved!=='boolean') return NextResponse.json({error:'Invalid request'},{status:400}); if(!setResolved(body.id,body.resolved)) return NextResponse.json({error:'Not found'},{status:404}); return NextResponse.json({ok:true});} catch {return NextResponse.json({error:'Could not update investigation.'},{status:500});} }
