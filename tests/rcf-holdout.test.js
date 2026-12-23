import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {parseCase, evaluateCase} from '../src/core/index.js';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const {case: rcf, errors} = parseCase(read('../cases/rcf-mt-2026.json'));
const oracle = JSON.parse(read('./fixtures/rcf-2026-expectations.json'));
const rules = {qualification:'education-cutoff', age:'age-reference', application:'application-window'};
const checks = {qualification:'education-timing', application:'application-timing'};
const facts = {qualification:'qualification-attained', application:'application-at'};

test('RCF source-reviewed case passes v1 parsing and replay', () => {
  assert.deepEqual(errors, []);
  const report = evaluateCase(rcf);
  assert.deepEqual(report.diagnostics, []);
  assert.equal(report.rules.filter(rule => rule.definitionChanged).length, 2);
  assert.ok(report.checks.every(check => check.ruleId !== rules.age));
});

for (const row of oracle.assertions) {
  test('RCF independent expectation ' + row.id, () => {
    if (row.rule) {
      const rule = evaluateCase(rcf).rules.find(item => item.id === rules[row.rule]);
      const value = snapshot => {
        assert.equal(snapshot.status, 'resolved');
        if (row.rule !== 'application') return snapshot.value;
        assert.equal(snapshot.value.length, 1);
        const [interval] = snapshot.value;
        assert.equal(interval.start.precision, 'instant');
        return {start:interval.start.value, end:interval.end};
      };
      assert.deepEqual([value(rule.original),value(rule.amended)], [row.before,row.after]);
    } else {
      const profile = row.fact === null ? {} : {[facts[row.criterion]]:row.fact};
      const report = evaluateCase(rcf,profile);
      const check = report.checks.find(item => item.id === checks[row.criterion]);
      assert.deepEqual(report.factErrors, []);
      assert.deepEqual([check.original.status,check.amended.status,check.impact],row.expected);
    }
  });
}
