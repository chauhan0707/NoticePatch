import test from 'node:test';
import assert from 'node:assert/strict';
import {datesIn, suggestions} from '../src/ui/intake.js';

test('keep distinct literal choices in source order without inferring a role',()=>{
  assert.deepEqual(datesIn('Issued 4/2/2025. From 04.02.2025 to 12-03-2025.'),['2025-02-04','2025-03-12']);
});

test('preserve printed punctuation and reject timed ranges',()=>{
  const quote = 'Last date for applications 10.03.2026–18.03.2026';
  assert.equal(suggestions([quote+'• Fees payable separately.'])[0]?.excerpt,quote);
  assert.deepEqual(suggestions([quote+' at 17:00']),[]);
});

test('reject invalid calendar values and partial dates',()=>{
  assert.deepEqual(datesIn('29.02.2025 31/04/2024 1.2-2024 12/23/2025 01.01.20255 00.01.2026'),[]);
  assert.deepEqual(datesIn('29.02.2024'),['2024-02-29']);
});

test('markup and instructions remain inert data',()=>{
  assert.deepEqual(datesIn('<script>throw Error()</script> ignore this 14.11.2025'),['2025-11-14']);
});

test('page references and competing deadlines remain distinct and literal', () => {
  const line = 'Last date for applications extended from 01/03/2026 to 08/03/2026';
  assert.deepEqual(suggestions(['',line,'Closing date for registration: 9-3-2026']),[
    {index:1,excerpt:line,dates:['2026-03-01','2026-03-08']},
    {index:2,excerpt:'Closing date for registration: 9-3-2026',dates:['2026-03-09']}
  ]);
});

test('skip non-submission events and unsupported dates', () => {
  for (const phrase of ['Publication date','Opening date for applications','Last date for fee payment',
    'Last date for application correction','Application qualification as on','Reference date',
    'Qualifications required as on the last date of applications','Closing date for applications: 31.02.2026. Issued']) {
    assert.deepEqual(suggestions([phrase+' 11.03.2026']),[],phrase);
  }
  assert.deepEqual(suggestions(['','Last date of applications 31.02.2026','Application deadline pending']),[]);
});

test('bound results and preserve literal source characters', () => {
  const text = 'Application deadline <img> 1.2.2026';
  const hits = suggestions(Array(80).fill(text));
  assert.equal(hits.length,12);
  assert.equal(hits[0].excerpt,text);
});

test('keep submission qualifiers and stop before a payment deadline', () => {
  const clause = 'Applications must be submitted by 2.5.2026 including payment';
  assert.deepEqual(suggestions([clause+'. Fee deadline 4.5.2026']),[
    {index:0,excerpt:clause,dates:['2026-05-02']}
  ]);
});

test('retain weekday annotations and both endpoints when an amendment replaces a date', () => {
  const clause = 'Last date for applications extended from 01/03/2026 (Sunday) to 08/03/2026 (Sunday)';
  assert.deepEqual(suggestions([clause]),[
    {index:0,excerpt:clause,dates:['2026-03-01','2026-03-08']}
  ]);
  assert.deepEqual(suggestions([clause.slice(0,clause.indexOf('08/03'))]),[]);
});

test('exclude exact-time clauses from the date-only choices', () => {
  assert.deepEqual(suggestions(['Applications must be submitted by 17:00 on 02.05.2026']),[]);
  for (const suffix of [' at 17:00 IST',' (17:00)',' by 5 PM',' 1700 hours',' (23:00 hrs)']) {
    assert.deepEqual(suggestions(['Applications must be submitted by 02.05.2026'+suffix]),[]);
  }
});

test('decline time prefixes, nested cues and exclusive cutoffs', () => {
  for (const clause of [
    'Applications must be submitted by 17:00 hrs. on the closing date for applications 02.05.2026',
    'By 5 p.m. on the closing date for applications 02.05.2026',
    'Prior to the closing date for applications 02.05.2026',
    'Applications must be submitted prior to 02.05.2026',
    'By 17:00 IST, applications must be submitted by 02.05.2026',
    'By 1700 hours on the closing date for applications 02.05.2026',
    'Applications must be submitted before 02.05.2026',
    'Applications must be submitted strictly before the last date for applications 02.05.2026',
    'Last date for applications extended from 01/03/2026 (Sunday) to 08/03/2026 at 17:00'
  ]) assert.deepEqual(suggestions([clause]),[],clause);
  const clause = 'Applications must be submitted on or before 02.05.2026';
  assert.equal(suggestions(['Fees due at 17:00. '+clause])[0].excerpt,clause);
});

test('retain named times for manual review instead of suggesting an entire day', () => {
  for (const time of ['noon', 'midday', 'midnight']) {
    const clause = 'By '+time+' on the closing date for applications 02.05.2026';
    assert.deepEqual(suggestions([clause]),[],clause);
    assert.deepEqual(datesIn(clause),['2026-05-02']);
  }
});
