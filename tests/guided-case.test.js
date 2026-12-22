import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGuidedCase} from '../src/ui/guided-case.js';
import {parseCase,evaluateCase} from '../src/core/index.js';

const shared = {
  title:'Northbank archivist recruitment',origin:'synthetic',pattern:'deadline',
  originalTitle:'Northbank archivist notice',originalDate:'2026-10-01',
  amendmentTitle:'Northbank amendment',amendmentDate:'2026-10-08',
  originalLocator:'Clause 2',originalClause:'Applications close on 12 October.',
  amendmentLocator:'Clause 1',amendmentClause:'Applications now close on 19 October.',
  deadlineType:'application',oldDate:'2026-10-12',newDate:'2026-10-19',
  dependent:'yes',dependentLabel:'Certificate cutoff',dependentLocator:'Clause 4',
  dependentClause:'Certificate required by application closing date.',
  fixed:'yes',fixedLabel:'Education cutoff',fixedDate:'2026-10-15',
  fixedLocator:'Clause 5',fixedClause:'Education completion remains fixed on 15 October.',
  primaryFact:'Submission date',dependentFact:'Certificate date',fixedFact:'Education completion date'
};
const profile = {primary:'2026-10-17',dependent:'2026-10-19',fixed:'2026-10-16'};
function canonical(fields) {
  const result = buildGuidedCase(fields);
  assert.ok(result.case,JSON.stringify(result.errors));
  return result.case;
}
const impacts = report => Object.fromEntries(report.checks.map(c=>[c.id,[c.original.status,c.amended.status,c.impact]]));
const rules = report => Object.fromEntries(report.rules.map(r=>[r.id,[r.original.value,r.amended.value]]));

test('guided independent calendar-date case resolves the linked and fixed cutoffs',()=>{
  const c = canonical(shared);
  const report = evaluateCase(c,profile);
  assert.deepEqual(rules(report),{primary:['2026-10-12','2026-10-19'],dependent:['2026-10-12','2026-10-19'],fixed:['2026-10-15','2026-10-15']});
  assert.deepEqual(impacts(report),{primary:['unmet','met','gained'],dependent:['unmet','met','gained'],fixed:['unmet','unmet','unchanged']});
  const dep = report.rules.find(r=>r.id==='dependent');
  assert.equal(dep.definitionChanged,false);
  assert.deepEqual(new Set(dep.amended.evidenceIds),new Set(['dependent-clause','original-value','revised-value']));
  assert.deepEqual(report.rules.find(r=>r.id==='fixed').amended.evidenceIds,['fixed-clause']);
  assert.equal(report.evidence.find(e=>e.id==='revised-value').statement,shared.amendmentClause);
  assert.deepEqual(impacts(evaluateCase(c,{...profile,fixed:'2026-10-15'})).fixed,['met','met','unchanged']);
  assert.ok(evaluateCase(c).checks.every(r=>r.impact==='unresolved'));
  const imported = parseCase(JSON.stringify(c));
  assert.ok(imported.case);
  assert.deepEqual(evaluateCase(imported.case,profile),report);
});
test('correction deadline can be shortened with no optional rules',()=>{
  const c = canonical({...shared,deadlineType:'correction',oldDate:'2026-10-19',newDate:'2026-10-12',dependent:'no',fixed:'no'});
  assert.equal(c.original.rules.length,1);
  assert.equal(c.original.rules[0].label,'Correction deadline');
  assert.deepEqual(impacts(evaluateCase(c,{primary:'2026-10-17'})).primary,['met','unmet','lost']);
});
const suitability = {...shared,title:'Northbank technician',pattern:'suitability',post:'NT-4',group:'Vision',domain:'A, B, C',oldCodes:'A,C',newCodes:'B,C',primaryFact:'Category code'};
test('post suitability independently checks gain, loss, unchanged and unknown coverage',()=>{
  const c = canonical(suitability);
  for (const [code,expected] of [['A',['met','unmet','lost']],['B',['unmet','met','gained']],['C',['met','met','unchanged']],['',['unknown','unknown','unresolved']]]) {
    assert.deepEqual(impacts(evaluateCase(c,{post:'NT-4',group:'Vision',primary:code})).primary,expected);
  }
  assert.equal(impacts(evaluateCase(c,{primary:'B'})).primary[2],'unresolved');
  assert.deepEqual(c.original.rules[0].domain,['A','B','C']);
  const empty = canonical({...suitability,oldCodes:'-'});
  assert.deepEqual(empty.original.rules[0].value.members,[]);
});
test('source claims remain unverified and unsafe URLs are rejected by the shared validator',()=>{
  const c = canonical({...shared,origin:'official',originalUrl:'https://example.org/original',amendmentUrl:'https://example.org/update'});
  assert.match(c.scope,/unverified/);
  assert.equal(c.evidence[0].representation,'manual-normalization');
  for (const url of ['javascript:alert(1)','https://user:secret@example.org','http://example.org','']) {
    assert.equal(buildGuidedCase({...shared,origin:'official',originalUrl:url,amendmentUrl:'https://example.org/update'}).case,null);
  }
});
test('required, malformed, oversized and invalid dates fail shared validation',()=>{
  for (const overrides of [
    {title:''},{originalTitle:' '},{oldDate:'2026-02-30'},{amendmentDate:'2026-09-30'},
    {amendmentLocator:''},{dependentClause:''},{fixedDate:''},{primaryFact:''},
    {title:'a'.repeat(2001)},{notes:'a'.repeat(1024*1024)},
    {originalUrl:'javascript:alert(1)'},{origin:'unknown'},{deadlineType:'unknown'},{dependent:'unknown'}
  ]) assert.equal(buildGuidedCase({...shared,...overrides}).case,null,JSON.stringify(Object.keys(overrides)));
  for (const overrides of [{post:''},{group:''},{oldCodes:''},{newCodes:'A,,C'},{newCodes:'B,B'},{newCodes:'D'},{domain:''},{domain:'A,-'}])
    assert.equal(buildGuidedCase({...suitability,...overrides}).case,null,JSON.stringify(overrides));
});
test('hostile content is preserved as literal data and cannot introduce keys',()=>{
  const c = canonical({...shared,title:'<img src=x onerror=alert(1)>',originalClause:'__proto__',notes:'<script>alert(1)</script>'});
  assert.equal(c.title,'<img src=x onerror=alert(1)>');
  assert.equal(c.evidence.find(e=>e.id==='original-value').statement,'__proto__');
  assert.equal({}.polluted,undefined);
  assert.ok(evaluateCase(c,profile).caseId);
});


test('date-only guided predicates remain explicit after export and import',()=>{
  const c = canonical(shared);
  const exported = JSON.stringify(c);
  const imported = parseCase(exported).case;
  assert.ok(imported);
  assert.deepEqual(imported,c);
  for (const check of imported.checks) {
    assert.equal(check.operator,'dateOnOrBefore');
    assert.match(check.label,/calendar date/i);
    const fact = imported.factDefinitions.find(f=>f.id===check.factId);
    assert.match(fact.description,/on or before/i);
    assert.match(fact.description,/exact times/i);
  }
});

test('guided dates use inclusive calendar boundaries and reject exact-time facts',()=>{
  const c = canonical({...shared,oldDate:'2028-02-28',newDate:'2028-02-29',fixedDate:'2028-02-29'});
  const scenarios = [
    ['2028-02-27',['met','met','unchanged']],
    ['2028-02-28',['met','met','unchanged']],
    ['2028-02-29',['unmet','met','gained']],
    ['2028-03-01',['unmet','unmet','unchanged']],
    ['2028-02-29T23:00:00+05:30',['unknown','unknown','unresolved']]
  ];
  for (const [date,expected] of scenarios) {
    const result = impacts(evaluateCase(c,{primary:date,dependent:date,fixed:date}));
    assert.deepEqual(result.primary,expected);
    assert.deepEqual(result.dependent,expected);
    assert.deepEqual(result.fixed,date.includes('T') ? expected : date<='2028-02-29'
      ? ['met','met','unchanged'] : ['unmet','unmet','unchanged']);
  }
  assert.equal(buildGuidedCase({...shared,oldDate:'2026-10-12T23:00:00+05:30'}).case,null);
});
