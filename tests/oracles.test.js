import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateCase,parseCase} from '../src/core/index.js';

const load = name => JSON.parse(readFileSync(new URL(`../cases/${name}.json`,import.meta.url),'utf8'));
const cgl=load('ssc-cgl-2026'), selection=load('ssc-selection-xiv'), synthetic=load('synthetic-conflict');
const report=(data,facts={})=>{const r=evaluateCase(data,facts);assert.ok(r.caseId,JSON.stringify(r.errors));return r;};
const rule=(r,id)=>r.rules.find(rule=>rule.id===id);
const check=(r,id)=>r.checks.find(check=>check.id===id);
const values=(r,id)=>[rule(r,id).original.value,rule(r,id).amended.value];
const outcomes=(r,id)=>{const x=check(r,id);return [x.original.status,x.amended.status,x.impact];};
const t=(date,time='23:00:00')=>`${date}T${time}+05:30`;
const w=(start,end,precision='date')=>({start:{precision,value:start},end});
const literal=value=>({type:'literal',value});
const baseWindow=w('2026-05-21',t('2026-06-22'));
const cglValues=[
 ['C01','application',[baseWindow],[baseWindow,w(t('2026-06-23'),t('2026-06-25'),'instant')]],
 ['C02','fee',t('2026-06-23'),t('2026-06-26')],
 ['C03','correction',[w('2026-06-29',t('2026-07-01'))],[w('2026-07-01',t('2026-07-03'))]],
 ['C04','closing','2026-06-22','2026-06-25'],['C05','category','2026-06-22','2026-06-25'],['C06','obc','2026-06-22','2026-06-25'],['C07','esm','2027-06-22','2027-06-25'],['C08','age','2026-08-01','2026-08-01'],['C09','education','2026-08-01','2026-08-01']
];
for(const [id,key,before,after] of cglValues) test(id,()=>assert.deepEqual(values(report(cgl),key),[before,after]));
const gain=['unmet','met','gained'], loss=['met','unmet','lost'], no=['unmet','unmet','unchanged'], yes=['met','met','unchanged'], unknown=['unknown','unknown','unresolved'], conflict=['unmet','conflict','unresolved'];
const timeline=[{from:'2026-06-01',through:'2026-06-23',status:'unmet'},{from:'2026-06-24',through:'2026-06-30',status:'met'}];
const cglChecks=[
 ['C10','application-timing',{submission:t('2026-06-24','12:00:00')},gain],['C11','application-timing',{submission:t('2026-06-23','12:00:00')},no],['C12','application-timing',{submission:t('2026-06-23')},gain],['C13','application-timing',{submission:t('2026-06-25')},gain],['C14','application-timing',{submission:t('2026-06-25','23:00:01')},no],['C15','application-timing',{submission:t('2026-06-22')},yes],['C16','application-timing',{submission:t('2026-05-21','12:00:00')},unknown],['C17','fee-timing',{payment:t('2026-06-26')},gain],['C18','fee-timing',{payment:t('2026-06-26','23:00:01')},no],['C19','correction-timing',{'correction-at':t('2026-06-30','12:00:00')},loss],['C20','correction-timing',{'correction-at':t('2026-07-02','12:00:00')},gain],['C21','category-status',{'category-history':timeline},gain],['C22','obc-status',{claim:'OBC','obc-history':timeline},gain],['C23','obc-status',{claim:'OBC','obc-history':[{from:'2026-06-01',through:'2026-06-22',status:'met'}]},['met','unknown','unresolved']],['C24','category-status',{},unknown],['C25','education-timing',{'education-date':'2026-08-02'},no],['C26','education-timing',{'education-date':'2026-08-01'},yes],['C27','education-timing',{},unknown]
];
for(const [id,key,facts,expected] of cglChecks) test(id,()=>assert.deepEqual(outcomes(report(cgl,facts),key),expected));
const selectionValues=[
 ['S01',['ER11126-HH','ER11326-HH','ER14426-HH','ER14526-HH'],[],['HH']],['S02',['ER13026-HH','ER13126-HH','ER13626-HH','ER13926-HH','ER14026-HH','ER14326-HH'],[],['D','HH']],['S03',['ER11526-OH'],['OL','BA','AAV','CP','LC','Dw'],['OL','BL','AAV','CP','LC','Dw']],['S04',['ER11526-HH'],[],['D','HH']],['S05',['ER12726-OH'],[],['OL','LC','Dw','AAV']],['S06',['ER12726-HH'],[],['D','HH']],['S07',['ER12726-Others'],[],['MD','MI','ASD-M','SLD']]
];
for(const [id,keys,before,after] of selectionValues) test(id,()=>{const r=report(selection);for(const key of keys)assert.deepEqual(values(r,key),[[...before].sort(),[...after].sort()]);});
const selectionChecks=[['S08','ER11526','OH','BL',gain],['S09','ER11526','OH','BA',loss],['S10','ER11526','OH','OL',yes],['S11','ER11526','HH','D',gain],['S12','ER11126','HH','HH',gain],['S13','ER11126','HH','D',no],['S14','ER12726','OH','LC',gain],['S15','ER12726','Others','SLD',gain],['S16','ER12726','Others',null,unknown],['S17','ER11526','OH','D',unknown]];
for(const [id,post,group,code,expected] of selectionChecks) test(id,()=>assert.deepEqual(outcomes(report(selection,{post,group,code}),`check-${post}-${group}`),expected));
test('S18',()=>assert.deepEqual(outcomes(report(selection,{post:'ER11326',group:'HH',code:'HH'}),'check-ER11126-HH'),['notApplicable','notApplicable','notApplicable']));
test('S19',()=>assert.equal(report(selection,{post:'ER11126',group:'OH',code:'BL'}).coverage.status,'unknown'));

function variants(id) {
  const c=structuredClone(synthetic), [a,b]=c.amendments, change=b.changes[0];
  if(['X01','X03','X04'].includes(id)){b.after=['A'];if(id!=='X03')change.expectedVersion='A:deadline';if(id==='X01')change.before=literal('2026-06-15');}
  if(id==='X05'){change.ruleId='fixed';change.expectedVersion='original:fixed';change.before=literal('2026-08-01');change.after=literal('2026-08-02');}
  if(id==='X06')change.after=literal('2026-06-15');
  if(id==='X07'||id==='X08'){c.amendments=[a];a.changes[0].after=id==='X07'?{type:'ref',ruleId:'dependent'}:{type:'unknown',reason:'Synthetic missing evidence.'};}
  if(id==='X10')change.expectedVersion='A:deadline';
  if(id==='X11')c.amendments.push({id:'C',documentId:'synthetic-c',after:['A','B'],summary:'Fictional attempted override.',changes:[{ruleId:'deadline',expectedVersion:'B:deadline',before:literal('2026-06-20'),after:literal('2026-06-30'),evidenceIds:['c-rule']}]});
  return c;
}
const xr=id=>report(variants(id),{attempt:'2026-06-16'});
function verifyBlocked(r,status,expected){for(const id of ['deadline','dependent']){assert.equal(rule(r,id).amended.status,status);assert.equal(rule(r,id).amended.value,null);}assert.deepEqual(outcomes(r,'deadline-check'),expected);assert.equal(rule(r,'fixed').amended.value,'2026-08-01');}
test('X01',()=>{const r=xr('X01');assert.equal(rule(r,'deadline').amended.value,'2026-06-20');assert.equal(rule(r,'dependent').amended.value,'2026-06-20');assert.deepEqual(outcomes(r,'deadline-check'),gain);});
test('X02',()=>{const r=xr('X02');verifyBlocked(r,'conflict',conflict);assert.ok(['a-rule','b-rule'].every(id=>rule(r,'deadline').amended.evidenceIds.includes(id)));});
test('X03',()=>{const r=xr('X03');verifyBlocked(r,'conflict',conflict);assert.deepEqual(rule(r,'deadline').amended.lastConfirmed,{version:'A:deadline',definition:literal('2026-06-15')});assert.ok(r.diagnostics.some(d=>d.code==='STALE_VERSION'));});
test('X04',()=>{const r=xr('X04');verifyBlocked(r,'conflict',conflict);assert.ok(r.diagnostics.some(d=>d.code==='BEFORE_MISMATCH'));});
test('X05',()=>{const r=xr('X05');assert.equal(rule(r,'deadline').amended.value,'2026-06-15');assert.equal(rule(r,'dependent').amended.value,'2026-06-15');assert.equal(rule(r,'fixed').amended.value,'2026-08-02');assert.deepEqual(outcomes(r,'deadline-check'),no);assert.equal(r.diagnostics.length,0);});
test('X06',()=>verifyBlocked(xr('X06'),'conflict',conflict));
test('X07',()=>{const r=xr('X07');verifyBlocked(r,'unknown',['unmet','unknown','unresolved']);for(const id of ['deadline','dependent'])assert.ok(rule(r,id).amended.diagnostics.some(d=>d.code==='DEPENDENCY_CYCLE'));});
test('X08',()=>verifyBlocked(xr('X08'),'unknown',['unmet','unknown','unresolved']));
test('X09',()=>{for(const id of ['X02','X05']){const c=variants(id), original=report(c);c.amendments.reverse();assert.deepEqual(report(c),original);}});
test('X10',()=>{const r=xr('X10');verifyBlocked(r,'conflict',conflict);assert.ok(r.diagnostics.some(d=>d.code==='INCOMPARABLE_BASE'));});
test('X11',()=>{const r=xr('X11');verifyBlocked(r,'conflict',conflict);assert.equal(rule(r,'deadline').amended.history.at(-1).outcome,'blocked');});

test('provenance and immutable original',()=>{const original=JSON.stringify(cgl),r=report(cgl);assert.equal(JSON.stringify(cgl),original);assert.deepEqual(r,report(cgl));assert.ok(rule(r,'esm').amended.evidenceIds.includes('new-closing'));assert.ok(rule(r,'esm').amended.evidenceIds.includes('esm'));assert.equal(rule(r,'category').definitionChanged,false);assert.equal(rule(r,'category').valueChanged,true);assert.deepEqual(rule(r,'age').amended.evidenceIds,['age']);assert.ok(Object.isFrozen(r));});

test('bundled cases parse as immutable plain data',()=>{for(const data of [cgl,selection,synthetic]){const parsed=parseCase(JSON.stringify(data));assert.deepEqual(parsed.errors,[]);assert.ok(Object.isFrozen(parsed.case.original.rules));}});

test('new unrelated structured case, no engine changes',()=>{const data={schemaVersion:1,id:'example-import',title:'Fictional library recruitment',scope:'Synthetic timing and code demonstration.',asOf:'2027-01-01',timeZone:'Asia/Kolkata',documents:[{id:'library-source',title:'Fictional library',publishedOn:'2027-01-01',origin:'synthetic'}],evidence:[{id:'library-evidence',documentId:'library-source',locator:'Fictional paragraph',statement:'Plain synthetic source',representation:'synthetic'}],original:{documentId:'library-source',rules:[{id:'library-code',label:'Shift choice',kind:'codeSet',domain:['Morning','Evening'],value:{type:'codes',members:['Evening']},evidenceIds:['library-evidence']}]},amendments:[],factDefinitions:[{id:'shift',label:'Shift',kind:'code',options:['Morning','Evening']}],checks:[{id:'shift-check',label:'Shift timing',ruleId:'library-code',factId:'shift',operator:'codeInSet',evidenceIds:['library-evidence']}]};assert.deepEqual(outcomes(report(data,{shift:'Evening'}),'shift-check'),yes);});
