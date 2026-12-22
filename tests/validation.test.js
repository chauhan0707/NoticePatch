import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateCase,parseCase,validateCase} from '../src/core/index.js';
import {validDate,validInstant,addCalendarYears} from '../src/core/values.js';
const fixture=()=>JSON.parse(readFileSync(new URL('../cases/synthetic-conflict.json',import.meta.url),'utf8'));
const invalid=[
 ['unsupported version',c=>c.schemaVersion=2],['duplicate document',c=>c.documents.push(c.documents[0])],['duplicate evidence',c=>c.evidence.push(c.evidence[0])],['duplicate rule',c=>c.original.rules.push(c.original.rules[0])],['duplicate amendment',c=>c.amendments.push(c.amendments[0])],['duplicate check',c=>c.checks.push(c.checks[0])],['duplicate fact',c=>c.factDefinitions.push(c.factDefinitions[0])],['duplicate rule change',c=>c.amendments[0].changes.push(c.amendments[0].changes[0])],['missing source',c=>c.original.documentId='missing'],['missing evidence',c=>c.original.rules[0].evidenceIds=['missing']],['unsafe URL',c=>c.documents[0].url='javascript:alert(1)'],['credentialed URL',c=>c.documents[0].url='https://a:b@example.com'],['invalid calendar date',c=>c.original.rules[0].value.value='2026-02-30'],['missing dependency',c=>c.original.rules[1].value.ruleId='missing'],['incompatible check',c=>c.checks[0].operator='codeInSet'],['missing predecessor',c=>c.amendments[0].after=['missing']],['amendment cycle',c=>{c.documents[2].publishedOn=c.documents[1].publishedOn;c.amendments[0].after=['B'];c.amendments[1].after=['A'];}],['chronological predecessor',c=>c.amendments[0].after=['B']],['malformed value',c=>c.original.rules[0].value={type:'script',value:'alert(1)'}],['unsupported offset',c=>{c.original.rules[0].kind='instant';c.original.rules[0].value.value='2026-06-10T00:00:00Z';}],['wrong dependency kind',c=>{c.original.rules[0].kind='instant';c.original.rules[0].value.value='2026-06-10T00:00:00+05:30';}],['missing amendment evidence',c=>c.amendments[0].changes[0].evidenceIds=['original-rule']]
];
for(const [name,modify] of invalid)test(name,()=>{const c=fixture();modify(c);assert.equal(validateCase(c).case,null);assert.ok(evaluateCase(c).errors.length);});
test('malformed JSON and duplicate decoded keys',()=>{assert.equal(parseCase('{').case,null);assert.equal(parseCase('{"a":1,"\\u0061":2}').errors[0].code,'DUPLICATE_KEY');assert.equal(parseCase('{"__proto__":{}}').errors[0].code,'UNSAFE_KEY');});
test('bounded text and nested data',()=>{assert.equal(parseCase(' '.repeat(1024*1024+1)).errors[0].code,'LIMIT_EXCEEDED');assert.equal(parseCase('['.repeat(34)+'null'+']'.repeat(34)).errors[0].code,'LIMIT_EXCEEDED');});
test('strict Gregorian and exact local instants',()=>{assert.equal(validDate('2024-02-29'),true);assert.equal(validDate('2026-02-29'),false);assert.equal(validDate('0000-01-01'),false);assert.equal(validInstant('2026-06-01T24:00:00+05:30'),false);assert.equal(validInstant('2026-06-01T12:00:00+05:30'),true);assert.equal(addCalendarYears('2024-02-29',1),null);});
test('invalid and missing candidate facts preserve independent results',()=>{const c=fixture();const r=evaluateCase(c,{attempt:'2026-02-30'});assert.equal(r.factErrors.length,1);assert.equal(r.checks.find(x=>x.id==='fixed-check').amended.status,'unknown');assert.equal(r.rules.find(x=>x.id==='fixed').amended.value,'2026-08-01');});
test('invalid overlapping status intervals and windows',()=>{const c=JSON.parse(readFileSync(new URL('../cases/ssc-cgl-2026.json',import.meta.url),'utf8'));const r=evaluateCase(c,{'category-history':[{from:'2026-06-01',through:'2026-06-20',status:'met'},{from:'2026-06-20',through:'2026-06-30',status:'unmet'}]});assert.equal(r.factErrors.length,1);assert.equal(r.checks.find(x=>x.id==='category-status').amended.status,'unknown');c.original.rules[0].value.intervals.push({...c.original.rules[0].value.intervals[0]});assert.equal(validateCase(c).case,null);});
test('unsupported expected version stays a semantic stale conflict',()=>{const c=fixture();c.amendments=[c.amendments[0]];c.amendments[0].changes[0].expectedVersion='missing:deadline';const r=evaluateCase(c);assert.ok(r.diagnostics.some(d=>d.code==='STALE_VERSION'));assert.equal(r.rules.find(x=>x.id==='deadline').amended.status,'conflict');});
test('plain object accessors are not executed',()=>{const c=fixture();let invoked=false;Object.defineProperty(c,'title',{enumerable:true,get(){invoked=true;throw Error('accessor');}});assert.equal(validateCase(c).case,null);assert.equal(invoked,false);});
test('nested candidate accessors are not executed and missing facts are diagnosed',()=>{
  const c=JSON.parse(readFileSync(new URL('../cases/ssc-cgl-2026.json',import.meta.url),'utf8'));
  let invoked=false;const interval={through:'2026-06-25',status:'met'};
  Object.defineProperty(interval,'from',{enumerable:true,get(){invoked=true;throw Error('accessor');}});
  const r=evaluateCase(c,{'category-history':[interval]});
  assert.equal(invoked,false);
  assert.equal(r.factErrors.length,1);
  assert.equal(r.checks.find(x=>x.id==='category-status').amended.diagnostic.code,'MISSING_OR_INVALID_FACT');
});
