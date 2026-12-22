import {validateCase, validateFacts} from './validate.js';
import {replay} from './replay.js';
import {resolve} from './resolve.js';
import {evaluate} from './evaluate.js';
import {byId,deepFreeze} from './values.js';
export {parseCase,validateCase,validateFacts} from './validate.js';

export function evaluateCase(input, candidateFacts={}) {
  const checked=validateCase(input);
  if(!checked.case) return {caseId:null,errors:checked.errors};
  const c=checked.case, {facts,errors}=validateFacts(c,candidateFacts);
  const snapshots=replay(c), original=resolve(snapshots.original), amended=resolve(snapshots.amended);
  const report=evaluate(c,facts,original,amended);
  return deepFreeze({caseId:c.id,schemaVersion:c.schemaVersion,title:c.title,scope:c.scope,asOf:c.asOf,timeZone:c.timeZone,documents:[...c.documents].sort((a,b)=>byId(a.id,b.id)),evidence:[...c.evidence].sort((a,b)=>byId(a.id,b.id)),amendmentOrder:snapshots.order,...report,factErrors:errors,diagnostics:report.rules.flatMap(rule=>[...rule.original.diagnostics.map(d=>({...d,snapshot:'original'})),...rule.amended.diagnostics.map(d=>({...d,snapshot:'amended'}))])});
}
