import {amendmentOrder} from './validate.js';
import {byId, equal, unique} from './values.js';

export function replay(c) {
  const documents = new Map(c.documents.map(d => [d.id, d]));
  const {order, ancestors} = amendmentOrder(c.amendments, documents);
  const original = new Map(c.original.rules.map(rule => [rule.id, {
    rule, version: `original:${rule.id}`, definition: rule.value,
    evidenceIds: [...rule.evidenceIds], conflicts: [], history: []
  }]));
  const amended = new Map([...original].map(([id, state]) => [id, {...state, evidenceIds: [...state.evidenceIds], conflicts: [], history: []}]));
  const writes = new Map([...original.keys()].map(id => [id, []]));
  const versions = new Set([...original.values()].map(state => state.version));
  for (const amendment of order) for (const change of amendment.changes) {
    writes.get(change.ruleId).push({amendment, change});
    versions.add(`${amendment.id}:${change.ruleId}`);
  }
  for (const amendment of order) for (const change of [...amendment.changes].sort((a,b)=>byId(a.ruleId,b.ruleId))) {
    const state = amended.get(change.ruleId);
    const proposedVersion = `${amendment.id}:${change.ruleId}`;
    const base = change.expectedVersion.split(':')[0];
    const competing = writes.get(change.ruleId).filter(({amendment: other}) => other.id !== amendment.id && !ancestors.get(amendment.id).has(other.id) && !ancestors.get(other.id).has(amendment.id));
    const diagnostics = [];
    function diagnostic(code, message, claims = []) {
      return {code, message, ruleId:change.ruleId, amendmentId:amendment.id, expectedVersion:change.expectedVersion, confirmedVersion:state.version, claims, evidenceIds:unique([...change.evidenceIds,...claims.flatMap(c=>c.evidenceIds)])};
    }
    if (competing.length) diagnostics.push(diagnostic('INCOMPARABLE_AMENDMENTS','Overlapping changes lack declared causal precedence.', [{amendmentId:amendment.id,version:proposedVersion,value:change.after,evidenceIds:change.evidenceIds},...competing.map(({amendment:a,change:c})=>({amendmentId:a.id,version:`${a.id}:${c.ruleId}`,value:c.after,evidenceIds:c.evidenceIds}))]));
    if (versions.has(change.expectedVersion) && base !== 'original' && !ancestors.get(amendment.id).has(base)) diagnostics.push(diagnostic('INCOMPARABLE_BASE','Expected version is not from a causal predecessor.'));
    if (state.conflicts.length) diagnostics.push(diagnostic('BLOCKED_TARGET','Target remains disputed; no automatic override.'));
    if (!state.conflicts.length && !competing.length) {
      if (change.expectedVersion !== state.version) diagnostics.push(diagnostic('STALE_VERSION','Expected version differs from last confirmed definition.'));
      else if (!equal(change.before,state.definition)) diagnostics.push(diagnostic('BEFORE_MISMATCH','Claimed old value differs from confirmed definition.'));
    }
    state.history.push({amendmentId:amendment.id,documentId:amendment.documentId,expectedVersion:change.expectedVersion,proposedVersion,before:change.before,after:change.after,evidenceIds:change.evidenceIds,outcome:diagnostics.length?'blocked':'applied',diagnostics});
    if (diagnostics.length) state.conflicts.push(...diagnostics);
    else {state.version=proposedVersion;state.definition=change.after;state.evidenceIds=unique([...state.evidenceIds,...change.evidenceIds]);}
  }
  return {original,amended,order:order.map(a=>a.id)};
}
