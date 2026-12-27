import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateCase} from '../src/core/index.js';
import {decisionNote, explanation} from '../src/ui/decision.js';

const load = name => JSON.parse(readFileSync(new URL('../cases/'+name+'.json',import.meta.url)));
const cgl = load('ssc-cgl-2026');
const history = load('presets')[cgl.id][0].facts['category-history'];

function result(data,facts,id) {
  const report = evaluateCase(data,facts);
  const check = report.checks.find(c => c.id === id);
  const rule = report.rules.find(r => r.id === check.ruleId);
  const note = decisionNote(check,data.factDefinitions,report.factErrors);
  return {check,note,errors:report.factErrors,
    before:explanation(check.original,rule.original,decisionNote(check,data.factDefinitions,report.factErrors,check.original)),
    after:explanation(check.amended,rule.amended,note)};
}

test('reopening decisions identify the exact interval and never bridge the gap',()=>{
  for (const [input,status] of [['23T22:59:00','unmet'],['23T23:00:00','met'],['25T23:00:00','met'],['25T23:00:01','unmet']]) {
    const {check,after} = result(cgl,{submission:'2026-06-'+input+'+05:30'},'application-timing');
    assert.equal(check.amended.status,status);
    assert.equal(check.amended.basis,status==='met' ? 'insideWindow' : 'outsideWindows');
    assert.match(after,/23 Jun 2026, 23:00 IST.*25 Jun 2026, 23:00 IST/);
    assert.equal(check.amended.window?.start.value,status==='met' ? '2026-06-23T23:00:00+05:30' : undefined);
    assert.ok(Object.isFrozen(check.amended));
  }
});

test('opening-day uncertainty is distinct from a missing fact',()=>{
  const driver = load('ssc-driver-2025');
  const {after,check} = result(driver,{'correction-at':'2025-10-31T12:00:00+05:30'},'correction-timing');
  assert.equal(check.amended.basis,'openingTime');
  assert.match(after,/unspecified on 31 Oct 2025/);
  assert.equal(result(driver,{},'correction-timing').check.amended.basis,'missing');
});

test('one supplied history can cover different periods and leave a gap',()=>{
  const {before,after} = result(cgl,{'category-history':history},'category-status');
  assert.match(before,/22 Jun 2026.*Unmet.*23 Jun 2026/);
  assert.match(after,/25 Jun 2026.*Met.*24 Jun 2026/);
  assert.match(result(cgl,{'category-history':history.slice(0,1)},'category-status').after,/No supplied period covers 25 Jun/);
});

test('overlap diagnostics refer to original input order, including a shared endpoint',()=>{
  const periods = [history[1],{...history[0],through:'2026-06-24'}];
  const {note,errors,check} = result(cgl,{'category-history':periods},'category-status');
  assert.deepEqual(errors[0].periods,[1,0]);
  assert.equal(errors[0].code,'OVERLAPPING_PERIODS');
  assert.equal(check.amended.status,'unknown');
  assert.match(note,/Correct.*category status/);
  assert.equal(periods[0].from,'2026-06-24');
});

test('reversed dates identify the period without invalidating other answers',()=>{
  const facts = {'category-history':[{...history[0],from:'2026-06-30'}],submission:'2026-06-24T12:00:00+05:30'};
  const {errors,check} = result(cgl,facts,'application-timing');
  assert.equal(errors[0].code,'REVERSED_PERIOD');
  assert.equal(errors[0].path,'$.facts.category-history[0]');
  assert.equal(check.impact,'gained');
});

test('supported but absent, unmodeled code and missing group give different guidance',()=>{
  const data = load('ssc-selection-xiv'), id = 'check-ER11526-OH';
  const facts = {post:'ER11526',group:'OH',code:'BL'};
  const {before,after} = result(data,facts,id);
  assert.match(before,/Absent/);
  assert.match(after,/Listed.*BL/);
  const unknown = result(data,{...facts,code:'D'},id);
  assert.equal(unknown.check.amended.status,'unknown');
  assert.match(unknown.after,/Supported codes/);
  assert.match(result(data,{post:facts.post},id).note,/Needed.*Suitability group/);
});

test('conflict explanation follows a linked rule and leaves independent dates usable',()=>{
  const data = load('synthetic-conflict');
  const facts = {attempt:'2026-06-16'};
  const blocked = result(data,facts,'dependent-check');
  assert.equal(blocked.check.amended.status,'conflict');
  assert.match(blocked.after,/linked rule is unresolved/);
  assert.match(result(data,facts,'fixed-check').after,/inclusive cutoff/);
});

test('date and instant cutoffs preserve printed precision and inclusive comparison',()=>{
  const date = result(cgl,{'education-date':'2026-08-01'},'education-timing');
  assert.match(date.after,/On or before.*1 Aug 2026/);
  const instant = result(cgl,{payment:'2026-06-26T23:00:01+05:30'},'fee-timing');
  assert.match(instant.after,/Later.*26 Jun 2026, 23:00 IST/);
});

test('an amended conflict does not mislabel missing input under the original rule',()=>{
  const {before,after} = result(load('synthetic-conflict'),{},'deadline-check');
  assert.match(before,/Needed.*attempt/);
  assert.match(after,/precedence/);
});
