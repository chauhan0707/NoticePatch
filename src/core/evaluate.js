import {byId, equal, own, unique, windowDecision} from './values.js';

function applicability(check,facts) {
  const conditions=check.appliesWhen??[];
  if(conditions.some(c=>own(facts,c.factId)&&facts[c.factId]!==c.equals)) return 'notApplicable';
  return conditions.every(c=>own(facts,c.factId))?'applicable':'unknown';
}

function outcome(check,rule,facts) {
  const scope = applicability(check,facts);
  if (scope !== 'applicable') {
    const missing = check.appliesWhen.filter(c => !own(facts,c.factId)).map(c => c.factId);
    return {status:scope, basis:'scope', missing, reason:'Applicability conditions do not establish a match.'};
  }
  if (rule.status !== 'resolved') return {status:rule.status,basis:'blocked',reason:'Rule value is unresolved.'};
  if (!own(facts,check.factId)) {
    return {status:'unknown',basis:'missing',reason:'Candidate fact missing or invalid.',
      diagnostic:{code:'MISSING_OR_INVALID_FACT',path:'$.facts.'+check.factId}};
  }
  const fact = facts[check.factId], value = rule.value;
  switch (check.operator) {
    case 'dateOnOrBefore':
    case 'instantOnOrBefore': {
      const met = fact <= value;
      return {status:met ? 'met' : 'unmet', basis:'cutoff',
        reason:met ? 'On or before the inclusive cutoff.' : 'Later than the inclusive cutoff.'};
    }
    case 'instantInWindows': {
      const decision = windowDecision(value,fact);
      const reason = {insideWindow:'Within the listed window.',outsideWindows:'Outside all listed windows.',
        openingTime:'The opening time on this date is unspecified.'};
      return {...decision,reason:reason[decision.basis]};
    }
    case 'statusAt': {
      const period = fact.find(p => p.from <= value && value <= p.through);
      return period ? {status:period.status,basis:'period',period,reason:'The supplied period covers the cutoff.'}
        : {status:'unknown',basis:'gap',reason:'No supplied period covers the cutoff.'};
    }
    case 'codeInSet': {
      if (!rule.domain.includes(fact)) return {status:'unknown',basis:'unsupported',reason:'Code outside this rule’s supported set.'};
      const listed = value.includes(fact);
      return {status:listed ? 'met' : 'unmet',basis:'membership',
        reason:listed ? 'Listed for this criterion.' : 'Absent from the list for this criterion.'};
    }
  }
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
