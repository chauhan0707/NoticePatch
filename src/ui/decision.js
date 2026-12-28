import {dateLabel, el, labels, valueLines} from './render.js';

// Reasons and matched intervals come from the evaluator. Only format them here.
export function decisionNote(check,definitions,errors,result = check.amended) {
  const label = id => definitions.find(f => f.id === id).label;
  if (result.basis === 'scope') return 'Needed · ' + result.missing.map(label).join(', ');
  if (result.basis === 'blocked') return result.status === 'conflict' ? 'Blocked by conflicting changes' : 'Rule unresolved';
  if (result.basis === 'missing') {
    const path = '$.facts.'+check.factId;
    const invalid = errors.some(e => e.path === path || e.path.startsWith(path+'['));
    return (invalid ? 'Correct · ' : 'Needed · ') + label(check.factId);
  }
  if (result.status === 'unknown') return result.reason;
  if (check.original.status === 'unknown') return 'Before · ' + check.original.reason;
  return 'See why and inspect evidence';
}

function factValue(fact,value) {
  if (value === '') return 'Incomplete entry';
  if (!value) return 'No answer';
  if (fact.kind === 'code') return value;
  if (fact.kind === 'statusHistory') return value.map(p =>
    (p.from ? dateLabel(p.from) : '?')+' – '+(p.through ? dateLabel(p.through) : '?')+' · '+(labels[p.status] || 'No status')).join(' / ');
  return dateLabel(value);
}

export function explanation(outcome,snapshot,note) {
  const {basis,window,period,reason} = outcome;
  if (basis === 'scope' || basis === 'missing') return note;
  if (basis === 'blocked') return (snapshot.dependencies.some(d => d.status !== 'resolved')
    ? 'A linked rule is unresolved. ' : '') + (snapshot.diagnostics[0]?.message ?? reason);
  if (basis === 'period') return 'On ' + dateLabel(snapshot.value) + ' your status was “' +
    labels[period.status] + '” according to the period from ' + dateLabel(period.from) + ' through ' + dateLabel(period.through) + '.';
  if (basis === 'gap') return 'No supplied period covers ' + dateLabel(snapshot.value) + '.';
  if (basis === 'cutoff') return reason + ' Cutoff · ' + dateLabel(snapshot.value);
  if (basis === 'openingTime') return 'Opening time unspecified on ' + dateLabel(window.start.value) +
    '. The closing time alone cannot confirm this attempt.';
  if (basis === 'insideWindow') return 'Inside the window from ' + dateLabel(window.start.value) +
    (window.start.precision === 'date' ? ' (opening time unspecified)' : '') + ' through ' + dateLabel(window.end) + ', inclusive.';
  if (basis === 'unsupported') return reason + ' Supported codes · ' + snapshot.domain.join(', ');
  return reason + (basis === 'membership' ? ' Codes · ' : ' ') + valueLines(snapshot).join(' / ');
}

export function decisionDetail(check,rule,fact,value,definitions,errors) {
  const entered = el('div','entered');
  const path = '$.facts.'+fact.id;
  const invalid = errors.some(e=>e.path === path || e.path.startsWith(path+'['));
  entered.append(el('span','',fact.label),el('strong','',invalid ? 'Invalid or incomplete entry' : factValue(fact,value)));
  const pair = el('div','decision-pair');
  for (const [caption,key] of [['Before','original'],['After','amended']]) {
    const outcome = check[key];
    const note = decisionNote(check,definitions,errors,outcome);
    const card = el('div','decision '+outcome.status);
    card.append(el('strong','',caption+' · '+labels[outcome.status]),
      el('p','',explanation(outcome,rule[key],note)));
    if (['missing','scope','openingTime'].includes(outcome.basis) && rule[key].status === 'resolved') {
      card.append(el('p','',rule[key].label+' · '+valueLines(rule[key]).join(' / ')));
    }
    pair.append(card);
  }
  return [entered,pair];
}
