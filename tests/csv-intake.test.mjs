import {test} from 'node:test';import assert from 'node:assert/strict';import {parseCreditCsv} from '../lib/csv-intake.mjs';
const mapping={id:'id',date:'date',reference:'ref',amount:'amount'};
test('parses quoted Indian-grouped INR amounts exactly',async()=>{const rows=await parseCreditCsv('id,date,ref,amount\n1,2024-01-01,R1,"1,23,456.78"',mapping);assert.equal(rows[0].amount_paise,12345678)});
test('rejects invalid dates and negative amounts',async()=>{await assert.rejects(parseCreditCsv('id,date,ref,amount\n1,2024-02-30,R1,5',mapping));await assert.rejects(parseCreditCsv('id,date,ref,amount\n1,2024-01-01,R1,-5',mapping))});
test('rejects missing columns and malformed comma grouping',async()=>{await assert.rejects(parseCreditCsv('id,date,amount\n1,2024-01-01,5',mapping));await assert.rejects(parseCreditCsv('id,date,ref,amount\n1,2024-01-01,R1,"1,2,3"',mapping))});
