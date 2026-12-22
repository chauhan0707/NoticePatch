import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateCase, parseCase, validateCase} from '../src/core/index.js';

const load = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const driver = load('./fixtures/ssc-driver-2025.json');
const synthetic = () => load('../cases/synthetic-conflict.json');
const library = () => load('../cases/import-example.json');
const cgl = () => load('../cases/ssc-cgl-2026.json');
const lit = value => ({type:'literal',value});
const outcome = (report,id) => {
  const check = report.checks.find(c => c.id === id);
  return [check.original.status,check.amended.status,check.impact];
};
const final = (report,id) => report.rules.find(r => r.id === id).amended;
const evaluate = (c,facts={}) => {
  const report = evaluateCase(c,facts);
  assert.equal(report.caseId,c.id,JSON.stringify(report.errors));
  return report;
};

const driverOracle = [
  ['24 Oct interior','correction-at','2025-10-24T12:00:00+05:30','correction-timing',['met','unmet','lost']],
  ['28 Oct gap','correction-at','2025-10-28T12:00:00+05:30','correction-timing',['unmet','unmet','unchanged']],
  ['31 Oct unknown opening','correction-at','2025-10-31T12:00:00+05:30','correction-timing',['unmet','unknown','unresolved']],
  ['1 Nov interior','correction-at','2025-11-01T12:00:00+05:30','correction-timing',['unmet','met','gained']],
  ['2 Nov inclusive end','correction-at','2025-11-02T23:00:00+05:30','correction-timing',['unmet','met','gained']],
  ['2 Nov one second late','correction-at','2025-11-02T23:00:01+05:30','correction-timing',['unmet','unmet','unchanged']],
  ['fee at original cutoff','fee-at','2025-10-16T23:00:00+05:30','fee-timing',['met','met','unchanged']],
  ['fee one day late','fee-at','2025-10-17T12:00:00+05:30','fee-timing',['unmet','unmet','unchanged']]
];
for (const [name,key,value,check,expected] of driverOracle) {
  test('official holdout: '+name, () => assert.deepEqual(outcome(evaluate(driver,{[key]:value}),check),expected));
}

function transitiveCase() {
  const c = synthetic();
  c.original.rules.push({id:'third',label:'Third reference',kind:'date',value:{type:'addCalendarYears',ruleId:'dependent',years:1},evidenceIds:['original-rule']});
  c.checks.push({id:'third-check',label:'Third date timing',ruleId:'third',factId:'attempt',operator:'dateOnOrBefore',evidenceIds:['original-rule']});
  const [,b] = c.amendments;
  b.after = ['A'];
  b.changes[0].expectedVersion = 'A:deadline';
  b.changes[0].before = lit('2026-06-15');
  c.amendments.push({id:'C',documentId:'synthetic-c',after:['B','A'],summary:'Third fictional update.',changes:[
    {ruleId:'deadline',expectedVersion:'B:deadline',before:lit('2026-06-20'),after:lit('2026-06-25'),evidenceIds:['c-rule']}
  ]});
  return c;
}

test('synthetic holdout: three ordered writes and transitive calendar reference with redundant DAG path', () => {
  const c = transitiveCase();
  const facts = {attempt:'2027-06-22'};
  const before = JSON.stringify({c,facts});
  const report = evaluate(c,facts);
  assert.equal(final(report,'deadline').value,'2026-06-25');
  assert.equal(final(report,'dependent').value,'2026-06-25');
  assert.equal(final(report,'third').value,'2027-06-25');
  assert.equal(final(report,'fixed').value,'2026-08-01');
  assert.deepEqual(outcome(report,'third-check'),['unmet','met','gained']);
  assert.deepEqual(final(report,'third').evidenceIds,['a-rule','b-rule','c-rule','original-rule']);
  assert.equal(JSON.stringify({c,facts}),before);
  c.amendments.reverse();
  assert.deepEqual(evaluate(c,facts),report);
});

test('synthetic holdout: stale third write blocks three references but independent sibling update succeeds', () => {
  const c = transitiveCase();
  const third = c.amendments.at(-1);
  third.changes[0].expectedVersion = 'A:deadline';
  third.changes.push({ruleId:'fixed',expectedVersion:'original:fixed',before:lit('2026-08-01'),after:lit('2026-08-02'),evidenceIds:['c-rule']});
  const report = evaluate(c,{attempt:'2026-08-02'});
  for (const id of ['deadline','dependent','third']) {
    assert.equal(final(report,id).status,'conflict');
    assert.equal(final(report,id).value,null);
    assert.ok(final(report,id).diagnostics.some(d => d.code==='STALE_VERSION'));
  }
  assert.deepEqual(outcome(report,'fixed-check'),['unmet','met','gained']);
  assert.equal(final(report,'fixed').value,'2026-08-02');
});

test('synthetic holdout: three-member cycle and incoming dependent blocked, fixed still succeeds', () => {
  const c = transitiveCase();
  c.amendments = c.amendments.slice(0,1);
  c.amendments[0].changes[0].after = {type:'ref',ruleId:'third'};
  c.original.rules.push({id:'incoming',label:'References cycle',kind:'date',value:{type:'ref',ruleId:'third'},evidenceIds:['original-rule']});
  const report = evaluate(c);
  for (const id of ['deadline','dependent','third','incoming']) {
    assert.equal(final(report,id).status,'unknown');
    assert.equal(final(report,id).value,null);
    assert.ok(final(report,id).diagnostics.some(d => d.code==='DEPENDENCY_CYCLE'));
  }
  assert.equal(final(report,'fixed').value,'2026-08-01');
});

for (const [base,years,expected] of [
  ['2000-02-29',100,null], ['2000-02-29',4,'2004-02-29'],
  ['0001-01-01',-1,null], ['9999-12-31',1,null], ['2024-02-29',-4,'2020-02-29']
]) {
  test('synthetic calendar arithmetic '+base+' offset '+years, () => {
    const c = synthetic();
    c.amendments = [];
    c.original.rules[0].value = lit(base);
    c.original.rules[1].value = {type:'addCalendarYears',ruleId:'deadline',years};
    const selected = final(evaluate(c),'dependent');
    assert.equal(selected.value,expected);
    assert.equal(selected.status,expected===null?'unknown':'resolved');
    assert.equal(selected.diagnostics.some(d => d.code==='INVALID_DATE_ARITHMETIC'),expected===null);
  });
}

test('duplicate causal dependency rejected; two distinct paths allowed above', () => {
  const c = transitiveCase();
  c.amendments.at(-1).after = ['A','A'];
  assert.equal(validateCase(c).errors[0].code,'DUPLICATE_ID');
});

test('contradictory and malformed facts remain unknown while exact independent payment is satisfied', () => {
  const facts = {submission:'2026-06-24T24:00:00+05:30',payment:'2026-06-23T23:00:00+05:30',claim:'OBC',
    'obc-history':[{from:'2026-06-01',through:'2026-06-25',status:'met'},{from:'2026-06-25',through:'2026-06-30',status:'unmet'}]};
  const snapshot = JSON.stringify(facts);
  const report = evaluate(cgl(),facts);
  assert.deepEqual(outcome(report,'application-timing'),['unknown','unknown','unresolved']);
  assert.deepEqual(outcome(report,'obc-status'),['unknown','unknown','unresolved']);
  assert.deepEqual(outcome(report,'fee-timing'),['met','met','unchanged']);
  assert.equal(report.factErrors.length,2);
  assert.equal(JSON.stringify(facts),snapshot);
});

for (const [name,text,code] of [
  ['escaped dangerous property','{"\\u005f_proto__":{}}','UNSAFE_KEY'],
  ['escaped duplicate property','{"id":1,"\\u0069d":2}','DUPLICATE_KEY'],
  ['trailing data','{} {}','INVALID_JSON'],
  ['too-deep nesting','['.repeat(34)+'0'+']'.repeat(34),'LIMIT_EXCEEDED'],
  ['oversized UTF-8','"'+'é'.repeat(524288)+'"','LIMIT_EXCEEDED']
]) {
  test('hostile import: '+name, () => assert.equal(parseCase(text).errors[0].code,code));
}
for (const url of ['http://example.org/','data:text/html,x','javascript:alert(1)','https://user:pass@example.org/','https://user%40host@example.org/','//example.org/']) {
  test('unsafe source '+url, () => {
    const c = library(); c.documents[0].url = url;
    assert.equal(parseCase(JSON.stringify(c)).errors[0].code,'UNSAFE_URL');
  });
}

test('regression: the largest ordinary code-set case accepted by import also evaluates', () => {
  const c = library();
  c.amendments = [];
  c.checks = [];
  c.factDefinitions = [];
  const domain = Array.from({length:256},(_,i)=>'code-'+i);
  c.original.rules = Array.from({length:128},(_,i)=>({
    id:'rule-'+i,label:'Fictional code group '+i,kind:'codeSet',domain,
    value:{type:'codes',members:domain},evidenceIds:['old-date']
  }));
  const text = JSON.stringify(c);
  assert.ok(Buffer.byteLength(text)<1024*1024);
  const imported = parseCase(text);
  assert.deepEqual(imported.errors,[]);
  const report = evaluate(imported.case);
  assert.equal(report.rules.length,128);
  assert.equal(final(report,'rule-127').value.length,256);
});
