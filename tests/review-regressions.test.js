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


test('review regression: many shared conflict claims remain fully frozen and propagate', () => {
  const input = example();
  const initial = input.original.rules[0];
  const replacement = input.amendments[0].changes[0].after;
  input.documents = [input.documents[0], ...Array.from({length:64}, (_, i) => ({...input.documents[1], id:'d'+i}))];
  input.evidence = Array.from({length:256}, (_, i) => ({
    ...input.evidence[0], id:'e'+i, documentId:i<64 ? 'd'+i : input.original.documentId
  }));
  const evidenceIds = input.evidence.map(e => e.id);
  input.original.rules = [
    {...initial, id:'root', evidenceIds:['e64']},
    ...Array.from({length:127}, (_, i) => ({
      ...initial, id:'r'+i, value:{type:'ref',ruleId:'root'}, evidenceIds:['e64']
    }))
  ];
  input.checks = [];
  input.factDefinitions = [];
  input.amendments = Array.from({length:64}, (_, i) => ({
    id:'a'+i, documentId:'d'+i, after:[], summary:'Multiple fictional claims.',
    changes:[{ruleId:'root',expectedVersion:'original:root',before:initial.value,after:replacement,evidenceIds}]
  }));
  const parsed = parseCase(JSON.stringify(input));
  assert.deepEqual(parsed.errors, []);
  const report = evaluateCase(parsed.case);
  assert.equal(report.rules.length, 128);
  assert.ok(report.rules.every(rule => rule.amended.status === 'conflict' && rule.amended.value === null));
  const root = report.rules.find(rule => rule.id === 'root').amended;
  const dependent = report.rules.find(rule => rule.id === 'r0').amended;
  const diagnostic = root.diagnostics.find(item => item.code === 'INCOMPARABLE_AMENDMENTS');
  assert.equal(root.history.length, 64);
  assert.equal(diagnostic.claims.length, 64);
  assert.ok(dependent.diagnostics.includes(diagnostic));
  assert.ok(Object.isFrozen(diagnostic.claims[0].evidenceIds));
  assert.ok(Object.isFrozen(dependent.dependencies[0].evidenceIds));
});
