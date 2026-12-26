import type {Credit} from './reconcile.mjs';
export function parseCreditCsv(input:string,mapping:Record<string,string>):Promise<Credit[]>;
