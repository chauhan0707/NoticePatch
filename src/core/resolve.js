import {addCalendarYears, byId, unique} from './values.js';

export function resolve(snapshot) {
  const memo=new Map(), active=[];
  function visit(id) {
    if(memo.has(id)) return memo.get(id);
    const state=snapshot.get(id), definition=state.definition;
    const common={ruleId:id,label:state.rule.label,kind:state.rule.kind,version:state.version,definition,domain:state.rule.domain??null,history:state.history};
    if(active.includes(id)) {
      const cycle=[...active.slice(active.indexOf(id)),id];
      return {...common,status:'unknown',value:null,evidenceIds:state.evidenceIds,dependencies:[],diagnostics:[{code:'DEPENDENCY_CYCLE',ruleId:id,cycle,message:'Rule dependency cycle.'}]};
    }
    let result={...common,status:'resolved',value:null,evidenceIds:state.evidenceIds,dependencies:[],diagnostics:[]};
    if(state.conflicts.length) {
      result={...result,status:'conflict',diagnostics:state.conflicts,evidenceIds:unique([...state.evidenceIds,...state.conflicts.flatMap(d=>d.evidenceIds)]),lastConfirmed:{version:state.version,definition}};
    } else if (definition.type==='unknown') {
      result.status='unknown'; result.diagnostics.push({code:'EXPLICIT_UNKNOWN',ruleId:id,message:definition.reason});
    } else if (definition.type==='literal') result.value=definition.value;
    else if (definition.type==='codes') result.value=definition.members;
    else if (definition.type==='windows') result.value=definition.intervals;
    else {
      active.push(id); const upstream=visit(definition.ruleId); active.pop();
      result.dependencies=[{ruleId:upstream.ruleId,version:upstream.version,status:upstream.status,value:upstream.value,evidenceIds:upstream.evidenceIds,dependencies:upstream.dependencies}];
      result.evidenceIds=unique([...result.evidenceIds,...upstream.evidenceIds]);
      if(upstream.status!=='resolved') {
        result.status=upstream.status; result.diagnostics=[...upstream.diagnostics,{code:'UNRESOLVED_DEPENDENCY',ruleId:id,dependencyId:upstream.ruleId,message:'Referenced rule is unresolved.'}];
      } else if(definition.type==='ref') result.value=upstream.value;
      else if(definition.type==='latestWindowEndDate') result.value=upstream.value.at(-1).end.slice(0,10);
      else {result.value=addCalendarYears(upstream.value,definition.years); if(result.value===null){result.status='unknown';result.diagnostics.push({code:'INVALID_DATE_ARITHMETIC',ruleId:id,message:'Calendar-year result is invalid.'});}}
    }
    memo.set(id,result); return result;
  }
  return new Map([...snapshot.keys()].sort(byId).map(id=>[id,visit(id)]));
}
