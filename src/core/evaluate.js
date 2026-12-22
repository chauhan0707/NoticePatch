import {byId, equal, own, unique, windowStatus} from './values.js';

function applicability(check,facts) {
  const conditions=check.appliesWhen??[];
  if(conditions.some(c=>own(facts,c.factId)&&facts[c.factId]!==c.equals)) return 'notApplicable';
  return conditions.every(c=>own(facts,c.factId))?'applicable':'unknown';
}

function outcome(check,rule,facts) {
  const scope=applicability(check,facts);
  if(scope!=='applicable') return {status:scope,reason:'Applicability conditions do not establish a match.'};
  if(rule.status!=='resolved') return {status:rule.status,reason:'Rule value is unresolved.'};
  if(!own(facts,check.factId)) return {status:'unknown',reason:'Candidate fact missing or invalid.',diagnostic:{code:'MISSING_OR_INVALID_FACT',path:`$.facts.${check.factId}`}};
  const fact=facts[check.factId], value=rule.value;
  let status;
  switch(check.operator) {
    case 'dateOnOrBefore':
    case 'instantOnOrBefore': status=fact<=value?'met':'unmet'; break;
    case 'instantInWindows': status=windowStatus(value,fact); break;
    case 'statusAt': status=fact.find(period=>period.from<=value&&value<=period.through)?.status??'unknown'; break;
    case 'codeInSet': status=rule.domain.includes(fact)?(value.includes(fact)?'met':'unmet'):'unknown'; break;
  }
  return {status,reason:status==='unknown'?'Fact or temporal precision does not establish this criterion.':'Compared supplied fact with resolved rule.'};
}

function impact(before,after) {
  if(before==='notApplicable'&&after==='notApplicable') return 'notApplicable';
  if(!['met','unmet'].includes(before)||!['met','unmet'].includes(after)) return 'unresolved';
  return before===after?'unchanged':after==='met'?'gained':'lost';
}

export function evaluate(c,facts,original,amended) {
  const rules=[...original.keys()].sort(byId).map(id=>{const before=original.get(id), after=amended.get(id);return {id,original:before,amended:after,definitionChanged:!equal(before.definition,after.definition),valueChanged:before.status!==after.status||!equal(before.value,after.value)};});
  const checks=[...c.checks].sort((a,b)=>byId(a.id,b.id)).map(check=>{
    const before=original.get(check.ruleId), after=amended.get(check.ruleId);
    const originalResult=outcome(check,before,facts), amendedResult=outcome(check,after,facts);
    return {id:check.id,label:check.label,ruleId:check.ruleId,factId:check.factId,applicability:applicability(check,facts),original:{...originalResult,evidenceIds:unique([...check.evidenceIds,...before.evidenceIds])},amended:{...amendedResult,evidenceIds:unique([...check.evidenceIds,...after.evidenceIds])},impact:impact(originalResult.status,amendedResult.status)};
  });
  const scoped=c.checks.filter(check=>check.appliesWhen?.length);
  const coverage=scoped.length&&!scoped.some(check=>applicability(check,facts)==='applicable')?{status:'unknown',impact:'unresolved',message:'No modeled scoped criterion matches the supplied facts.'}:null;
  return {rules,checks,coverage};
}
