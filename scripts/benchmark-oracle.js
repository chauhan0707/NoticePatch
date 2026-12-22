import {readFileSync} from 'node:fs';

// Frozen values and facts from tests/oracles.test.js and docs/acceptance.md.
// Kept here as data for the separate benchmark; the original tests remain intact.
const load = name => JSON.parse(readFileSync(new URL(`../cases/${name}.json`, import.meta.url), 'utf8'));
const cgl=load('ssc-cgl-2026'), selection=load('ssc-selection-xiv'), synthetic=load('synthetic-conflict');
const t=(date,time='23:00:00')=>`${date}T${time}+05:30`;
const w=(start,end,precision='date')=>({start:{precision,value:start},end});
const literal=value=>({type:'literal',value});
const baseWindow=w('2026-05-21',t('2026-06-22'));
const cglValues=[
 ['C01','application',[baseWindow],[baseWindow,w(t('2026-06-23'),t('2026-06-25'),'instant')]],
 ['C02','fee',t('2026-06-23'),t('2026-06-26')],
 ['C03','correction',[w('2026-06-29',t('2026-07-01'))],[w('2026-07-01',t('2026-07-03'))]],
 ['C04','closing','2026-06-22','2026-06-25'],
 ['C05','category','2026-06-22','2026-06-25'],
 ['C06','obc','2026-06-22','2026-06-25'],
 ['C07','esm','2027-06-22','2027-06-25'],
 ['C08','age','2026-08-01','2026-08-01'],
 ['C09','education','2026-08-01','2026-08-01']
];
const gain=['unmet','met','gained'], loss=['met','unmet','lost'], no=['unmet','unmet','unchanged'], yes=['met','met','unchanged'], unknown=['unknown','unknown','unresolved'], conflict=['unmet','conflict','unresolved'];
const timeline=[{from:'2026-06-01',through:'2026-06-23',status:'unmet'},{from:'2026-06-24',through:'2026-06-30',status:'met'}];
const cglChecks=[
 ['C10','application-timing',{submission:t('2026-06-24','12:00:00')},gain],
 ['C11','application-timing',{submission:t('2026-06-23','12:00:00')},no],
 ['C12','application-timing',{submission:t('2026-06-23')},gain],
 ['C13','application-timing',{submission:t('2026-06-25')},gain],
 ['C14','application-timing',{submission:t('2026-06-25','23:00:01')},no],
 ['C15','application-timing',{submission:t('2026-06-22')},yes],
 ['C16','application-timing',{submission:t('2026-05-21','12:00:00')},unknown],
 ['C17','fee-timing',{payment:t('2026-06-26')},gain],
 ['C18','fee-timing',{payment:t('2026-06-26','23:00:01')},no],
 ['C19','correction-timing',{'correction-at':t('2026-06-30','12:00:00')},loss],
 ['C20','correction-timing',{'correction-at':t('2026-07-02','12:00:00')},gain],
 ['C21','category-status',{'category-history':timeline},gain],
 ['C22','obc-status',{claim:'OBC','obc-history':timeline},gain],
 ['C23','obc-status',{claim:'OBC','obc-history':[{from:'2026-06-01',through:'2026-06-22',status:'met'}]},['met','unknown','unresolved']],
 ['C24','category-status',{},unknown],
 ['C25','education-timing',{'education-date':'2026-08-02'},no],
 ['C26','education-timing',{'education-date':'2026-08-01'},yes],
 ['C27','education-timing',{},unknown]
];
const selectionValues=[
 ['S01',['ER11126-HH','ER11326-HH','ER14426-HH','ER14526-HH'],[],['HH']],
 ['S02',['ER13026-HH','ER13126-HH','ER13626-HH','ER13926-HH','ER14026-HH','ER14326-HH'],[],['D','HH']],
 ['S03',['ER11526-OH'],['OL','BA','AAV','CP','LC','Dw'],['OL','BL','AAV','CP','LC','Dw']],
 ['S04',['ER11526-HH'],[],['D','HH']],
 ['S05',['ER12726-OH'],[],['OL','LC','Dw','AAV']],
 ['S06',['ER12726-HH'],[],['D','HH']],
 ['S07',['ER12726-Others'],[],['MD','MI','ASD-M','SLD']]
];
const selectionChecks=[['S08','ER11526','OH','BL',gain],
 ['S09','ER11526','OH','BA',loss],
 ['S10','ER11526','OH','OL',yes],
 ['S11','ER11526','HH','D',gain],
 ['S12','ER11126','HH','HH',gain],
 ['S13','ER11126','HH','D',no],
 ['S14','ER12726','OH','LC',gain],
 ['S15','ER12726','Others','SLD',gain],
 ['S16','ER12726','Others',null,unknown],
 ['S17','ER11526','OH','D',unknown]];
function variants(id) {
  const c=structuredClone(synthetic), [a,b]=c.amendments, change=b.changes[0];
  if(['X01','X03','X04'].includes(id)){b.after=['A'];if(id!=='X03')change.expectedVersion='A:deadline';if(id==='X01')change.before=literal('2026-06-15');}
  if(id==='X05'){change.ruleId='fixed';change.expectedVersion='original:fixed';change.before=literal('2026-08-01');change.after=literal('2026-08-02');}
  if(id==='X06')change.after=literal('2026-06-15');
  if(id==='X07'||id==='X08'){c.amendments=[a];a.changes[0].after=id==='X07'?{type:'ref',ruleId:'dependent'}:{type:'unknown',reason:'Synthetic missing evidence.'};}
  return c;
}

const rule = (r,id) => r.rules.find(item => item.id === id);
const values = (r,id) => [rule(r,id).original.value,rule(r,id).amended.value];
const outcomes = (r,id) => {
  const check = r.checks.find(item => item.id === id);
  return [check.original.status,check.amended.status,check.impact];
};
const valueRow = (id, family, input, keys, before, after) => ({
  id, family, input, facts: {}, expected: keys.map(() => [before,after]),
  observe: result => keys.map(key => values(result,key))
});
const checkRow = (id, family, input, key, facts, expected) => ({
  id, family, input, facts, expected, observe: result => outcomes(result,key)
});
const blocked = (status, outcome) => ({
  deadline: [status,null], dependent: [status,null], fixed: '2026-08-01', outcome
});
const syntheticExpected = {
  X01: {deadline:['resolved','2026-06-20'],dependent:['resolved','2026-06-20'],outcome:gain},
  X02: blocked('conflict',conflict),
  X03: blocked('conflict',conflict),
  X04: blocked('conflict',conflict),
  X05: {deadline:['resolved','2026-06-15'],dependent:['resolved','2026-06-15'],fixed:'2026-08-02',outcome:no},
  X06: blocked('conflict',conflict),
  X07: {...blocked('unknown',['unmet','unknown','unresolved']),cycle:[true,true]},
  X08: blocked('unknown',['unmet','unknown','unresolved'])
};

export const rows = [
  ...cglValues.map(([id,key,before,after]) => valueRow(id,'CGL',cgl,[key],before,after)),
  ...cglChecks.map(([id,key,facts,expected]) => checkRow(id,'CGL',cgl,key,facts,expected)),
  ...selectionValues.map(([id,keys,before,after]) => valueRow(id,'Selection Post',selection,keys,[...before].sort(),[...after].sort())),
  ...selectionChecks.map(([id,post,group,code,expected]) => checkRow(id,'Selection Post',selection,`check-${post}-${group}`,{post,group,code},expected)),
  checkRow('S18','Selection Post',selection,'check-ER11126-HH',{post:'ER11326',group:'HH',code:'HH'},['notApplicable','notApplicable','notApplicable']),
  ...Object.entries(syntheticExpected).map(([id,expected]) => ({
    id, family:'Synthetic replay', input:variants(id), facts:{attempt:'2026-06-16'}, expected,
    observe: result => {
      const snapshot = key => rule(result,key).amended;
      const observed = {
        deadline:[snapshot('deadline').status,snapshot('deadline').value],
        dependent:[snapshot('dependent').status,snapshot('dependent').value],
        outcome:outcomes(result,'deadline-check')
      };
      if ('fixed' in expected) observed.fixed = snapshot('fixed').value;
      if ('cycle' in expected) observed.cycle = ['deadline','dependent'].map(key => snapshot(key).diagnostics.some(d => d.code === 'DEPENDENCY_CYCLE'));
      return observed;
    }
  }))
];
