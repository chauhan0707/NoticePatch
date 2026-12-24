import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseCase, evaluateCase} from '../src/core/index.js';

async function load(name) {
  const data = await readFile(new URL('../cases/' + name + '.json', import.meta.url), 'utf8');
  return parseCase(data).case;
}

test('one reopening answer leaves unrelated missing information unresolved and can be cleared', async () => {
  const notice = await load('ssc-cgl-2026');
  const check = facts => evaluateCase(notice, facts).checks.find(row => row.id === 'application-timing');
  assert.equal(check({submission:'2026-06-24T12:00:00+05:30'}).impact, 'gained');
  assert.equal(check({}).impact, 'unresolved');
});

test('changing only the listed code reverses or preserves the result for the same post', async () => {
  const notice = await load('ssc-selection-xiv');
  for (const [code, impact] of [['BL','gained'], ['BA','lost'], ['OL','unchanged']]) {
    const report = evaluateCase(notice, {post:'ER11526', group:'OH', code});
    assert.deepEqual(report.checks.filter(row => row.impact !== 'notApplicable').map(row => row.impact), [impact]);
  }
});
