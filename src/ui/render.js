export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export const labels = {
  met: 'Met', unmet: 'Unmet', unknown: 'Unknown', conflict: 'Conflict',
  gained: 'Newly satisfied', lost: 'No longer satisfied', unchanged: 'Unchanged',
  unresolved: 'Unresolved', notApplicable: 'Outside scope',
  direct: 'Direct change', dependent: 'Dependent change'
};

export function pill(status) {
  return el('span', 'pill ' + status, labels[status] ?? status);
}

export function dateLabel(value) {
  const [year, month, day] = value.slice(0, 10).split('-');
  const name = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(month)-1];
  const text = Number(day) + ' ' + name + ' ' + year;
  if (value.length === 10) return text;
  const time = value.slice(11, 19).replace(/:00$/, '');
  return text + ', ' + time + ' IST';
}

export function valueLines(rule) {
  if (rule.status !== 'resolved') return [labels[rule.status]];
  if (rule.kind === 'windows') return rule.value.map(window =>
    dateLabel(window.start.value) + (window.start.precision === 'date' ? ' (time unspecified)' : '') + ' → ' + dateLabel(window.end));
  if (rule.kind === 'codeSet') return [rule.value.length ? rule.value.join(', ') : 'None listed'];
  return [dateLabel(rule.value)];
}

export function definitionLabel(value) {
  switch (value.type) {
    case 'literal': return dateLabel(value.value);
    case 'codes': return value.members.join(', ') || 'None listed';
    case 'windows': return valueLines({kind:'windows',status:'resolved',value:value.intervals}).join(' / ');
    case 'ref': return 'Reference to ' + value.ruleId;
    case 'latestWindowEndDate': return 'Latest window end date of ' + value.ruleId;
    case 'addCalendarYears': return value.ruleId + ' + ' + value.years + ' calendar year(s)';
    case 'unknown': return 'Unknown — ' + value.reason;
  }
}

export function sourceLink(doc) {
  if (!doc.url) return el('small', '', doc.origin === 'synthetic' ? 'Fictional document · no external source' : 'Source link unavailable');
  // Defense in depth: render only safe, absolute HTTPS links.
  try {
    const url = new URL(doc.url);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
    const link = el('a', '', 'Open source document ↗');
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  } catch {
    return el('small', '', 'Source link unavailable');
  }
}

export function evidenceList(ids, report, unverified) {
  const docs = new Map(report.documents.map(doc => [doc.id, doc]));
  const wanted = new Set(ids);
  return report.evidence.filter(e => wanted.has(e.id)).map(e => {
    const doc = docs.get(e.documentId);
    const representation = e.representation === 'synthetic' ? 'Synthetic evidence'
      : unverified ? 'User-declared official source · unverified' : 'Manually normalized source';
    const card = el('div', 'evidence');
    card.append(el('strong', '', doc.title + ' · ' + e.locator),
      el('p', '', e.statement),
      el('small', '', representation),
      sourceLink(doc));
    return card;
  });
}

export function ruleClass(rule) {
  if (rule.amended.status !== 'resolved') return 'unresolved';
  if (rule.definitionChanged) return 'direct';
  if (rule.valueChanged) return 'dependent';
  return 'unchanged';
}

function dependencyPath(rule, names) {
  const chain = [];
  let current = rule;
  while (current) {
    chain.push((names.get(current.ruleId) ?? current.ruleId) + ' (' + current.status + ')');
    current = current.dependencies?.[0];
  }
  return chain.join('  →  ');
}

export function ruleTrace(rule, report) {
  const result = el('div', 'trace');
  const names = new Map(report.rules.map(item => [item.id, item.original.label]));
  result.append(el('h3', '', 'How this rule was calculated'),
    el('p', '', 'Original: ' + rule.original.version + ' · ' + definitionLabel(rule.original.definition)),
    el('p', '', (rule.amended.lastConfirmed ? 'Last confirmed version: ' : 'Amended: ') + rule.amended.version + ' · ' + definitionLabel(rule.amended.definition)));
  if (rule.original.dependencies.length || rule.amended.dependencies.length) {
    for (const [caption,snapshot] of [['Before',rule.original],['After',rule.amended]]) {
      const path = dependencyPath(snapshot.dependencies[0],names);
      result.append(el('p','',caption + ' · ' + (path ? 'Follows ' + path : 'No linked rule')));
    }
  }
  if (rule.amended.lastConfirmed) result.append(el('p', 'issues', 'Last confirmed historical definition: ' + definitionLabel(rule.amended.lastConfirmed.definition) + '. Final value is blocked.'));
  for (const item of rule.amended.history) {
    const doc = report.documents.find(doc => doc.id === item.documentId);
    const change = el('div', 'trace');
    change.append(el('strong', '', doc.title + ' · ' + (item.outcome === 'applied' ? 'Applied' : 'Blocked')),
      el('p', '', definitionLabel(item.before) + ' → ' + definitionLabel(item.after)),
      el('small', '', 'Expected ' + item.expectedVersion + ' · proposed ' + item.proposedVersion));
    result.append(change);
  }
  const seen = new Set();
  for (const snapshot of [rule.original, rule.amended]) {
    for (const d of snapshot.diagnostics) {
      const key = d.code + d.ruleId + (d.claims?.length ? d.claims.map(claim => claim.amendmentId).sort().join(',') : d.amendmentId ?? '');
      if (seen.has(key)) continue;
      seen.add(key);
      const message = el('div', 'issues', d.code + ' · ' + d.message);
      for (const claim of d.claims ?? []) message.append(el('p', '', claim.amendmentId + ' proposes ' + definitionLabel(claim.value)));
      result.append(message);
    }
  }
  return result;
}
