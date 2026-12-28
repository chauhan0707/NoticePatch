import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateCase} from '../src/core/index.js';
import {guidance,reopening,fieldHelp} from '../src/ui/guidance.js';

const load = name => JSON.parse(readFileSync(new URL('../cases/'+name+'.json',import.meta.url)));
const cgl = load('ssc-cgl-2026'), selection = load('ssc-selection-xiv');
const presets = load('presets');
const example = presets[cgl.id][0].facts;
const model = (data,facts) => guidance(data,evaluateCase(data,facts),facts);

test('reopening track requires a retained interval and an exact second opening',()=>{
  const rule = evaluateCase(cgl).rules.find(r => r.id === 'application');
  assert.deepEqual(reopening(rule).map(e=>e[1]),['2026-06-22T23:00:00+05:30','2026-06-23T23:00:00+05:30','2026-06-25T23:00:00+05:30']);
  const other = structuredClone(rule);
  other.amended.value[1].start.precision = 'date';
  assert.equal(reopening(other),null);
  other.amended.value[1].start.precision = 'instant';
  other.amended.value[0].end = '2026-06-21T23:00:00+05:30';
  assert.equal(reopening(other),null);
});

test('historical plan names the exact gap, includes endpoints and makes no live offer',()=>{
  for (const [time,kind,gap] of [['23T12:00:00','unmet',true],['23T22:59:00','unmet',true],
    ['23T23:00:00','met',false],['24T12:00:00','met',false],['25T23:00:00','met',false],['25T23:00:01','unmet',false]]) {
    const item = model(cgl,{submission:'2026-06-'+time+'+05:30'}).lead;
    assert.equal(item.kind,kind);
    assert.equal(item.text.includes('fell in the gap'),gap);
    assert.doesNotMatch(item.text,/apply now|eligible|still open/i);
    if (gap) assert.match(item.text,/22 Jun 2026, 23:00 IST.*23 Jun 2026, 23:00 IST/);
  }
});

test('loss, unmet fixed date and missing status carry different actions',()=>{
  const m = model(cgl,example);
  assert.equal(m.plan[0].id,'correction-timing');
  assert.equal(m.lost.length,1);
  assert.equal(m.gained.length,3);
  assert.match(m.plan[0].text,/30 Jun.*1 Jul.*3 Jul.*No remedy/);
  assert.match(m.items.find(i=>i.id==='education-timing').text,/2 Aug.*1 Aug/);
  assert.match(m.items.find(i=>i.target==='obc-history').text,/25 Jun/);
  assert.match(fieldHelp(cgl,evaluateCase(cgl),'education-date'),/1 Aug/);
});

test('incomplete history coverage points at the revised date',()=>{
  const item = model(cgl,{'category-history':example['category-history'].slice(0,1)}).plan.find(i=>i.target==='category-history');
  assert.equal(item.kind,'missing');
  assert.match(item.text,/25 Jun/);
});

test('invalid period wins priority and identifies both fields in original order',()=>{
  const [early,late] = example['category-history'];
  const plan = periods => model(cgl,{...example,'category-history':periods}).plan;
  assert.deepEqual(plan([late,{...early,through:late.from}])[0].controls,['1:through','0:from']);
  assert.deepEqual(plan([{...early,from:late.from}])[0].controls,['0:through','0:from']);
  assert.deepEqual(plan([{...early,status:''}])[0].controls,['0:status']);
  assert.equal(plan([late,{...early,through:late.from}]).filter(i=>i.target==='category-history').length,1);
});

test('bad calendar date is a correction, not a rejection or blank',()=>{
  const m = model(cgl,{'education-date':'2026-02-29'});
  assert.equal(m.plan[0].kind,'invalid');
  assert.equal(m.plan[0].target,'education-date');
  assert.equal(m.lead,undefined);
});

test('one scope prompt rather than a rejection for every possible post',()=>{
  const blank = model(selection,{});
  assert.equal(blank.plan.length,1);
  assert.equal(blank.plan[0].target,'post');
  assert.equal(blank.plan[0].id,undefined);
  assert.equal(model(selection,{post:'ER11526'}).plan[0].target,'group');
  assert.equal(model(selection,{post:'ER11126',group:'OH'}).plan[0].kind,'coverage');
});

test('one post, five distinct explanations, no advice to change a code',()=>{
  const check = code => model(selection,{post:'ER11526',group:'OH',code}).plan[0];
  for (const [code,kind,title] of [['BL','met','Newly met'],['BA','unmet','No longer met'],['OL','met','Still met'],
    ['D','source','Code outside this check'],[null,'missing','Answer needed']]) {
    const item = check(code);
    assert.equal(item.kind,kind);
    assert.equal(item.title,title);
    if (code) assert.ok(item.text.includes(code));
    else assert.equal(item.target,'code');
  }
});

test('source gaps cannot be fixed by collecting more candidate information',()=>{
  const m = model(load('ssc-driver-2025'),{'correction-at':'2025-10-31T12:00:00+05:30'});
  assert.equal(m.lead.kind,'source');
  assert.match(m.lead.text,/unspecified on 31 Oct/);
  assert.equal(m.lead.target,undefined);
  assert.doesNotMatch(m.lead.text,/00:00|midnight/);
});

test('competing changes and their dependency retain both claims alongside independent checks',()=>{
  const m = model(load('synthetic-conflict'),{attempt:'2026-06-16'});
  for (const item of m.items.filter(i=>i.kind==='source')) assert.match(item.text,/A proposes 15 Jun.*B proposes 20 Jun/);
  assert.match(m.items.find(i=>i.id==='dependent-check').text,/depends on/);
  assert.equal(m.items.find(i=>i.id==='fixed-check').kind,'met');
});

test('every example guidance item retains the actual outcome and a real destination',()=>{
  for (const name of ['ssc-cgl-2026','ssc-selection-xiv','ssc-driver-2025','synthetic-conflict','rcf-mt-2026']) {
    const data = load(name);
    for (const {facts} of [{facts:{}},...presets[data.id]]) {
      const report = evaluateCase(data,facts);
      const view = guidance(data,report,facts);
      assert.deepEqual(view,guidance(data,report,facts));
      for (const item of view.plan) {
        if (item.target) assert.ok(data.factDefinitions.some(f=>f.id===item.target));
        if (!item.id) continue;
        const check = report.checks.find(c=>c.id===item.id);
        assert.equal(item.status,check.amended.status);
        assert.equal(item.impact,check.impact);
        assert.ok(check.amended.evidenceIds.length);
      }
    }
  }
});

test('deliberately unknown answers stay unresolved but let other work come first',()=>{
  const report = evaluateCase(cgl,{});
  const view = guidance(cgl,report,{},new Set(['submission']));
  assert.equal(view.plan[0].target,'payment');
  assert.equal(view.plan.at(-1).status,'unknown');
  assert.equal(view.plan.at(-1).title,'Marked unknown');
  assert.equal(guidance(cgl,report,{}).plan[0].target,'submission');
});

test('an unmatched conditional check cannot erase independent timing results',()=>{
  const m = model(cgl,{submission:example.submission,claim:'Other'});
  assert.equal(m.lead.impact,'gained');
  assert.match(m.items.find(i=>i.kind==='coverage').text,/Other checks still apply/);
});
