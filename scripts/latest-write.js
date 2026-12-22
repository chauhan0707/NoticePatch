// Benchmark comparator only. Shares validation, original resolution, and
// criterion operators with the production engine; direct updates are last-write.
import {validateCase, validateFacts, amendmentOrder} from '../src/core/validate.js';
import {resolve} from '../src/core/resolve.js';
import {evaluate} from '../src/core/evaluate.js';

export function evaluateLatestWrite(input, candidateFacts = {}) {
  const checked = validateCase(input);
  if (!checked.case) return {caseId: null, errors: checked.errors};
  const c = checked.case;
  const {facts, errors} = validateFacts(c, candidateFacts);
  const initial = new Map(c.original.rules.map(rule => [rule.id, {
    rule, version: 'original:' + rule.id, definition: rule.value,
    evidenceIds: rule.evidenceIds, conflicts: [], history: []
  }]));
  const original = resolve(initial);
  const amended = new Map(original);
  const {order} = amendmentOrder(c.amendments, new Map(c.documents.map(doc => [doc.id, doc])));
  for (const amendment of order) {
    for (const change of amendment.changes) {
      const prior = amended.get(change.ruleId);
      const definition = change.after;
      const state = {...prior, definition, version: amendment.id + ':' + change.ruleId,
        evidenceIds: [...new Set([...prior.evidenceIds, ...change.evidenceIds])]};
      switch (definition.type) {
        case 'literal': state.status = 'resolved'; state.value = definition.value; break;
        case 'codes': state.status = 'resolved'; state.value = definition.members; break;
        case 'windows': state.status = 'resolved'; state.value = definition.intervals; break;
        case 'unknown': state.status = 'unknown'; state.value = null; break;
        default: {
          const frozen = original.get(change.ruleId);
          state.status = frozen.status;
          state.value = frozen.value;
        }
      }
      state.diagnostics = [];
      amended.set(change.ruleId, state);
    }
  }
  return {caseId: c.id, ...evaluate(c, facts, original, amended), factErrors: errors};
}
