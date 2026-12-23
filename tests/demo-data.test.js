import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {parseCase, evaluateCase, validateFacts} from '../src/core/index.js';

const read = async file => (await readFile(new URL('../cases/' + file, import.meta.url), 'utf8')).replace(/^\uFEFF/, '');
const manifest = JSON.parse(await read('manifest.json'));
const presets = JSON.parse(await read('presets.json'));

for (const item of manifest) {
  test('fictional profiles are supported: ' + item.id, async () => {
    const {case: c, errors} = parseCase(await read(item.file));
    assert.deepEqual(errors, []);
    for (const profile of presets[item.id]) {
      assert.deepEqual(validateFacts(c, profile.facts).errors, [], profile.label);
      assert.equal(evaluateCase(c, profile.facts).caseId, c.id);
    }
    const first = evaluateCase(c, presets[item.id][0].facts);
    if (item.id === 'ssc-cgl-2026') {
      assert.equal(first.checks.find(check => check.id === 'application-timing').impact, 'gained');
      assert.equal(first.rules.filter(rule => rule.valueChanged && !rule.definitionChanged).length, 4);
    } else if (item.id === 'ssc-selection-xiv') {
      assert.equal(first.checks.filter(check => check.impact === 'gained').length, 1);
    } else if (item.id === 'ssc-driver-2025-holdout') {
      assert.equal(first.checks.find(check => check.id === 'correction-timing').impact, 'gained');
      assert.equal(first.checks.find(check => check.id === 'fee-timing').impact, 'unchanged');
    } else if (item.id === 'rcf-mt-2026') {
      assert.equal(first.checks.filter(check => check.impact === 'gained').length, 2);
      assert.equal(first.rules.find(rule => rule.id === 'age-reference').valueChanged, false);
    } else {
      assert.equal(first.checks.filter(check => check.amended.status === 'conflict').length, 2);
    }
  });
}

test('downloadable import example is a valid independent structured case', async () => {
  const {case: c, errors} = parseCase(await read('import-example.json'));
  assert.deepEqual(errors, []);
  assert.equal(evaluateCase(c, {'filing-day':'2026-09-18'}).checks[0].impact, 'gained');
});
