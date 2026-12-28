import {dateLabel, definitionLabel, valueLines} from './render.js';
import {decisionNote, explanation} from './decision.js';

// The evaluator decides every outcome. These descriptions select the evidence
// and destination for an already decided outcome, including partial reports.
export function fieldProblem(error, id) {
  const path = '$.facts.' + id;
  if (error.path !== path && !error.path.startsWith(path+'[')) return null;
  if (error.code === 'OVERLAPPING_PERIODS') {
    const [a,b] = error.periods;
    return {
      text:'Periods '+(a+1)+' and '+(b+1)+' overlap. Both endpoints count. Check the end of period '+(a+1)+' and the start of period '+(b+1)+' against your records.',
      controls:[a+':through', b+':from']
    };
  }
  const match = error.path.slice(path.length).match(/^\[(\d+)\](?:\.(\w+))?$/);
  if (match) {
    const [,index,key] = match;
    const hint = {from:'Enter a complete start date.',through:'Enter a complete end date.',status:'Choose Met or Unmet.'};
    return {
      text:'Period '+(Number(index)+1)+' · '+(hint[key] ?? 'The end date must be on or after the start date.'),
      controls:key ? [index+':'+key] : [index+':through',index+':from']
    };
  }
  return {text:'Enter a complete, valid date and any required time, or clear this answer if unknown.',controls:['']};
}

export function conflictText(snapshot) {
  const issue = snapshot.diagnostics.find(d => d.claims?.length);
  const prefix = snapshot.dependencies.some(d => d.status !== 'resolved') ? 'This check depends on a disputed rule. ' : '';
  if (!issue) return prefix + (snapshot.diagnostics[0]?.message ?? 'The rule cannot be confirmed.') +
    ' Verify the original and amendment with the issuer.';
  const claims = issue.claims.map(c => c.amendmentId+' proposes '+definitionLabel(c.value));
  return prefix+claims.join(' · ')+'. Confirm with the issuer which amendment takes precedence.';
}

function comparison(check, rule, answer) {
  const {amended:result} = check;
  const snapshot = rule.amended;
  const why = explanation(result,snapshot,'');
  if (result.basis === 'period') return why;
  if (result.basis === 'outsideWindows') {
    // Only describe a gap between known endpoints after an outside verdict.
    const windows = snapshot.value;
    const i = windows.findIndex(({start},idx) => idx > 0 && start.precision === 'instant' &&
      windows[idx-1].end < answer && answer < start.value);
    if (i > 0) return dateLabel(answer)+' fell in the gap after '+dateLabel(windows[i-1].end)+
      ' and before '+dateLabel(windows[i].start.value)+'.';
  }
  const entered = snapshot.kind === 'codeSet' ? answer : dateLabel(answer);
  if (result.basis === 'membership') return entered+(result.status === 'met' ? ' was on' : ' was absent from')+
    ' the revised list ('+valueLines(snapshot).join(', ')+').';
  if (result.basis === 'cutoff') return entered+(result.status === 'met' ? ' was on or before ' : ' was after ')+
    'the cutoff of '+dateLabel(snapshot.value)+'.';
  return entered+' · '+why.replace(/\.?$/,'.');
}

function describe(check,rule,facts,definitions,errors) {
  const result = check.amended;
  const item = {id:check.id,label:check.label,status:result.status,impact:check.impact,field:check.factId};
  const label = id => definitions.find(f => f.id === id).label;
  const explain = (kind,title,text,field) => ({...item,kind,title,text,target:field});
  const expected = rule.amended;
  switch (result.basis) {
    case 'blocked':
      return explain('source',result.status === 'conflict' ? 'Conflicting changes' : 'Rule unclear',
        result.status === 'conflict' ? conflictText(expected) : explanation(result,expected,'')+' Ask the issuer to confirm the rule.');
    case 'openingTime':
      return explain('source','Opening time unspecified',explanation(result,expected,'')+' Check for an official opening time with the issuer.');
    case 'unsupported':
      return explain('source','Code outside this check',facts[check.factId]+' · '+explanation(result,expected,'')+'. Verify the group and code in the source row.');
    case 'scope':
      return explain('scope','Which checks apply?', 'Provide '+result.missing.map(label).join(' and ')+
        ' to identify the relevant conditions.',result.missing[0]);
    case 'gap':
    case 'missing': {
      const field = check.factId;
      const when = ['date','instant'].includes(expected.kind) ? dateLabel(expected.value) : '';
      const purpose = definitions.find(f => f.id === field).kind === 'statusHistory'
        ? 'Supply a period covering '+when+' if known. Use the status on that date. A certificate date alone is insufficient.'
        : 'Enter “'+label(field)+'” to check “'+expected.label+'”'+(when ? ' ('+when+')' : '')+'.';
      return explain('missing','Answer needed',purpose,field);
    }
  }
  const title = check.impact === 'lost' ? 'No longer met' : check.impact === 'gained' ? 'Newly met'
    : (check.impact === 'unchanged' ? 'Still ' : 'Revised requirement ') + (result.status === 'met' ? 'met' : 'unmet');
  const change = check.impact === 'unresolved'
    ? ' The original result is uncertain. '+explanation(check.original,rule.original,decisionNote(check,definitions,errors,check.original))
    : '';
  const next = result.status === 'unmet' ? ' No remedy is established here. Check the cited requirement.' : '';
  return explain(result.status === 'unmet' ? 'unmet' : 'met', title,
    comparison(check,rule,facts[check.factId])+change+next);
}

export function guidance(data,report,facts,unknown = new Set()) {
  const definitions = data.factDefinitions;
  const invalid = new Map();
  for (const error of report.factErrors) {
    for (const field of definitions) {
      const issue = fieldProblem(error,field.id);
      if (issue) invalid.set(field.id,{kind:'invalid',target:field.id,label:field.label,title:'Check your entry',...issue});
    }
  }
  const checks = new Map(report.checks.map(c => [c.id,c]));
  const rules = new Map(report.rules.map(r => [r.id,r]));
  const items = [], scopes = new Set();
  for (const {id} of data.checks) {
    const check = checks.get(id);
    if (check.impact === 'notApplicable') continue;
    const item = describe(check,rules.get(check.ruleId),facts,definitions,report.factErrors);
    if (item.kind === 'scope') {
      const key = JSON.stringify(check.amended.missing);
      if (scopes.has(key)) continue;
      scopes.add(key);
      item.label = 'Notice coverage';
      // No single post is established. Do not point at an arbitrary row.
      delete item.id;
    }
    if (invalid.has(item.target)) continue;
    if (item.target && unknown.has(item.target)) {
      item.title = 'Marked unknown';
      item.deferred = true;
      item.text = 'Left unresolved. '+item.text;
    }
    items.push(item);
  }
  if (report.coverage && !scopes.size) items.push({kind:'coverage',title:'Outside this comparison',label:'Notice coverage',
    text:items.length
      ? 'No additional conditional check matches this combination. Other checks still apply.'
      : 'No matching check for these details. Review the posts or groups covered by this notice. This is not a rejection.'});
  const priority = item => item.deferred ? 6 : item.kind === 'invalid' ? 0 : item.impact === 'lost' ? 1 : item.kind === 'source' ? 2
    : item.kind === 'unmet' ? 3 : item.kind === 'met' ? 5 : 4;
  const plan = [...invalid.values(),...items].sort((a,b) => priority(a)-priority(b));
  return {plan,items,invalid,lead:items.find(i => ['met','unmet','source'].includes(i.kind)),
    gained:items.filter(i => i.impact === 'gained'),lost:items.filter(i => i.impact === 'lost')};
}

// A timeline is only a summary of an unchanged interval plus a second one.
export function reopening(rule) {
  const {original,amended} = rule;
  if (original.kind !== 'windows' || original.status !== 'resolved' || amended.status !== 'resolved' ||
      original.value.length !== 1 || amended.value.length !== 2) return null;
  const [first,last] = amended.value, [old] = original.value;
  if (last.start.precision !== 'instant' || first.end !== old.end ||
      first.start.value !== old.start.value || first.start.precision !== old.start.precision) return null;
  return [['Original close',first.end],['Reopened',last.start.value],['Revised close',last.end]];
}

export function fieldHelp(data,report,id) {
  const field = data.factDefinitions.find(f => f.id === id);
  const checks = data.checks.filter(c => c.factId === id || c.appliesWhen?.some(condition => condition.factId === id));
  const rule = report.rules.find(r => r.id === checks[0]?.ruleId);
  const why = checks.length === 1 && checks[0].factId === id && !checks[0].appliesWhen?.length
    ? 'Checked against '+rule.amended.label+' · '+valueLines(rule.amended).join(' / ')+'.'
    : 'This helps identify or check the conditions that apply to your answers.';
  const tips = {
    date:'Use the date in your records for this event.',
    instant:'Use the time on the receipt or record in India Standard Time. Include seconds near a deadline.',
    code:'Copy the exact code or category from the relevant notice and your records. Keep it blank if unsure.',
    statusHistory:'Use only periods you can confirm. Both dates count. For one day, use the same date twice. Leave gaps where status is unknown.'
  };
  return tips[field.kind]+' '+why;
}
