import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateCase, parseCase} from '../src/core/index.js';

const example = () => JSON.parse(readFileSync(new URL('../cases/import-example.json', import.meta.url), 'utf8'));

test('review regression: operator must be a string enum, not a coercible JSON array', () => {
  const input = example();
  input.checks[0].operator = ['dateOnOrBefore'];
  const parsed = parseCase(JSON.stringify(input));
  assert.equal(parsed.case, null);
  assert.equal(parsed.errors[0].code, 'WRONG_KIND');
  const report = evaluateCase(input, {'filing-day':'2026-09-18'});
  assert.equal(report.caseId, null);
  assert.equal(report.errors[0].code, 'WRONG_KIND');
});
