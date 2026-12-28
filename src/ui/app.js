import {fieldHelp, guidance, reopening} from './guidance.js';
import {inspect, jump, present} from './assistance.js';
import {parseCase, evaluateCase} from '../core/index.js';
import {el, labels, pill, dateLabel, valueLines, definitionLabel, sourceLink, evidenceList, ruleClass, ruleTrace} from './render.js';
import {decisionDetail, decisionNote} from './decision.js';
import {renderFacts, renderFactErrors} from './facts.js';
import {setupBuilder, downloadGuidedCase} from './builder.js';

const byId = id => document.getElementById(id);
const picker = byId('case-picker');
const profile = byId('profile');
const factsForm = byId('facts');
const dialog = byId('import-dialog');
const preview = byId('import-preview');
const useImport = byId('import-use');
const cases = new Map();
let presets = {};
let exampleInUse = false;
let active, facts, pendingImport, importGeneration = 0;

function option(value, text) {
  const node = el('option', '', text);
  node.value = value;
  return node;
}

function caseOption(entry, key) {
  return option(key, entry.case.title + (entry.origin === 'imported' ? ' · Imported' : entry.origin === 'guided' ? ' · Created' : ''));
}

function caseOrigin(entry) {
  if (entry.origin === 'guided') return 'Created locally · user-supplied sources unverified' +
    (entry.case.documents.every(d => d.origin === 'synthetic') ? ' · Fictional' : '');
  if (entry.origin === 'imported') return 'Imported · sources declared by importer · unverified' +
    (entry.case.documents.every(d => d.origin === 'synthetic') ? ' · Fictional' : '');
  if (entry.origin === 'synthetic') return 'Synthetic case · fictional';
  return 'Historical example · source-reviewed';
}

function renderHeading(entry, report) {
  const heading = byId('case-heading');
  const origin = el('div', 'eyebrow' + (entry.origin !== 'reviewed-manual' ? ' synthetic' : ''), caseOrigin(entry));
  const title = el('h2','case-title',entry.case.title);
  const meta = el('div','case-meta');
  meta.append(origin,el('span','', 'As of ' + dateLabel(entry.case.asOf)));
  if (entry.origin === 'guided') {
    const download = el('button','button secondary','Download case JSON ↓');
    download.type = 'button';
    download.addEventListener('click', () => downloadGuidedCase(entry.case));
    meta.append(download);
  }
  heading.replaceChildren(title,meta);
  byId('case-scope').textContent = entry.case.scope;
  byId('history-section').open = false;
  const history = byId('history');
  history.replaceChildren();
  const doc = id => report.documents.find(d => d.id === id);
  function card(document, title, summary, amendment) {
    const node = el('article', 'history-card' + (amendment ? ' amendment' : ''));
    node.append(el('small', '', title + ' · ' + dateLabel(document.publishedOn) + ' · ' + (document.origin === 'synthetic' ? 'Synthetic' : ['imported','guided'].includes(entry.origin) ? 'Declared official · unverified' : 'Official notice')),
      el('strong', '', document.title));
    if (summary) node.append(el('p', '', summary));
    node.append(sourceLink(document));
    return node;
  }
  history.append(card(doc(entry.case.original.documentId), 'Original notice', '', false));
  const presented = new Set([entry.case.original.documentId]);
  for (const id of report.amendmentOrder) {
    const amendment = entry.case.amendments.find(item => item.id === id);
    const detail = amendment.summary + ' · ' + amendment.changes.length + ' direct update(s)' +
      (entry.case.amendments.length > 1 ? ' · Predecessors: ' + (amendment.after.join(', ') || 'none declared') : '');
    history.append(card(doc(amendment.documentId), 'Amendment ' + amendment.id, detail, true));
    presented.add(amendment.documentId);
  }
  for (const document of report.documents.filter(d => !presented.has(d.id))) {
    history.append(card(document, 'Supporting document', document.description ?? '', false));
  }
}

// Drafts belong to the in-memory entry, never to an imported case ID or its JSON.
function renderProfile(report) {
  const examples = ['imported','guided'].includes(active.origin) ? [] : presets[active.case.id] ?? [];
  active.drafts ??= new Map();
  active.unknown ??= new Map();
  active.choice ??= 'blank';
  const select = el('select');
  profile.hidden = examples.length === 0;
  select.id = 'profile-picker';
  const label = el('label', '', 'Your answers or a fictional example');
  label.htmlFor = select.id;
  const profileLabel = choice => {
    const edited = active.drafts.has(choice);
    if (choice === 'blank') return edited ? 'My answers' : 'Enter my own answers';
    return edited ? 'Edited fictional example ' + (Number(choice)+1) : examples[Number(choice)].label;
  };
  select.append(option('blank',profileLabel('blank')), ...examples.map((_,i) => option(String(i),profileLabel(String(i)))));
  const reset = el('button','text-action','Restore original example');
  reset.onclick = () => {
    if (!confirm('Discard edits to this example only? Your personal answers will stay separate.')) return;
    active.drafts.delete(active.choice);
    active.unknown.delete(active.choice);
    select.selectedOptions[0].textContent = profileLabel(active.choice);
    setProfile(active.choice);
    select.focus();
  };
  profile.replaceChildren(label,select,reset);

  if (!profile.hidden && active.case.checks.some(check => check.operator === 'codeInSet' && check.appliesWhen?.length)) {
    profile.append(el('p','hint','Copy the post, group and code from the same source row. A code from a different group may be outside this check.'));
  }
  function setProfile(choice) {
    byId('restore').replaceChildren();
    byId('impact-list').replaceChildren();
    active.choice = choice;
    if (!active.unknown.has(choice)) active.unknown.set(choice,new Set());
    const unknown = active.unknown.get(choice);
    select.value = choice;
    exampleInUse = choice !== 'blank';
    reset.hidden = !exampleInUse || (!active.drafts.has(choice) && !unknown.size);
    facts = active.drafts.get(choice) ?? Object.assign(Object.create(null),
      exampleInUse ? structuredClone(examples[Number(choice)].facts) : {});
    renderFacts(factsForm,active.case.factDefinitions,facts,(id,value) => {
      byId('restore').replaceChildren();
      unknown.delete(id);
      facts[id] = value;
      if (Object.values(facts).some(answer => answer !== null) || exampleInUse) active.drafts.set(choice,facts);
      else active.drafts.delete(choice);
      select.selectedOptions[0].textContent = profileLabel(choice);
      reset.hidden = !exampleInUse;
      refresh();
    }, !['imported','guided'].includes(active.origin), id => fieldHelp(active.case,report,id), id => {
      if (unknown.has(id)) unknown.delete(id);
      else unknown.add(id);
      reset.hidden = !exampleInUse || (!active.drafts.has(choice) && !unknown.size);
      refresh();
    });
    const controls = [...factsForm.querySelectorAll('[data-fact]')];
    // Keep the main task first. Ask applicability questions before histories.
    const scope = new Set(active.case.checks.flatMap(c => (c.appliesWhen ?? []).map(a => a.factId)));
    const rank = node => node.tagName === 'FIELDSET' ? 2 : scope.has(node.dataset.fact) ? 1 : 0;
    if (controls.some(node => node.tagName === 'FIELDSET')) factsForm.append(...controls.sort((a,b)=>rank(a)-rank(b)));
    refresh();
  }
  select.addEventListener('change', () => setProfile(select.value));
  byId('clear').onclick = () => {
    if (!confirm('Clear your answers and all example edits for this notice? This cannot be undone.')) return;
    active.drafts.clear();
    active.unknown.clear();
    active.choice = 'blank';
    renderProfile(report);
    byId('restore').textContent = 'Cleared answers and example edits for this notice.';
    if (profile.hidden) factsForm.querySelector('input,select')?.focus();
    else byId('profile-picker').focus();
  };
  setProfile(active.choice);
}

function header(parent) {
  const node = el('div','list-head');
  for (const word of ['Criterion / rule','Before','After','Impact']) node.append(el('span','',word));
  parent.append(node);
}

function compareRow(id, title, before, after, impact, buildDetail, expanded = false, note = '', impactLabel = '') {
  const row = el('details', 'comparison');
  row.dataset.row = id;
  const summary = el('summary','compare-row');
  const first = el('span','row-name',title);
  first.append(el('small','', note || 'Inspect evidence'));
  summary.append(first);
  for (const [label, value] of [['Before',before],['After',after]]) {
    const cell = el('span','value');
    cell.dataset.label = label;
    cell.append(...value);
    summary.append(cell);
  }
  const tag = pill(impact);
  if (impactLabel) tag.textContent = impactLabel;
  summary.append(tag);
  row.append(summary);
  // Evidence can be shared across many rules. Materialize just the inspected row.
  function syncDetail() {
    const body = row.querySelector(':scope > .detail-body');
    if (row.open && !body) {
      const content = el('div','detail-body');
      content.append(...buildDetail());
      row.append(content);
    } else if (!row.open && body) {
      body.remove();
    }
  }
  row.addEventListener('toggle', syncDetail);
  row.open = expanded;
  syncDetail();
  return row;
}

function sourceDetail(title, ids, report) {
  const unverified = ['imported','guided'].includes(active.origin);
  return [el('h3','',title), ...evidenceList(ids, report, unverified)];
}

function comparisonEvidence(check, report) {
  const before = new Set(check.original.evidenceIds);
  const after = new Set(check.amended.evidenceIds);
  const groups = [
    ['Evidence for both versions',[...before].filter(id => after.has(id))],
    ['Before evidence',[...before].filter(id => !after.has(id))],
    ['After evidence',[...after].filter(id => !before.has(id))]
  ];
  return groups.flatMap(([label,ids]) => ids.length ? sourceDetail(label,ids,report) : []);
}

function valueCells(snapshot) {
  return snapshot.status === 'resolved'
    ? valueLines(snapshot).map(line => el('span','',line))
    : [pill(snapshot.status)];
}

function impactReport(report,model) {
  const area = byId('impact-list');
  const open = new Set([...area.querySelectorAll('.comparison[open]')].map(d => d.dataset.row));
  const outsideOpen = area.querySelector('.outside')?.open ?? false;
  const visible = report.checks.filter(c => c.impact !== 'notApplicable');
  area.replaceChildren();
  if (report.coverage && !visible.length) {
    area.append(el('p','issues',report.coverage.message + ' Check which categories or posts this notice covers.'));
  }
  if (!visible.length && !report.coverage) area.append(el('p','empty','No matching conditions. Review the notice coverage.'));
  const order = new Map(active.case.checks.map((check, i) => [check.id,i]));
  visible.sort((a,b) => order.get(a.id)-order.get(b.id));
  if (visible.length) header(area);
  for (const check of visible) {
    const rule = report.rules.find(r => r.id === check.ruleId);
    const fact = active.case.factDefinitions.find(f => f.id === check.factId);
    const guidanceItem = model.items.find(item=>item.id === check.id);
    const rowNote = guidanceItem?.deferred ? 'Unknown by choice' : null;
    const note = decisionNote(check,active.case.factDefinitions,report.factErrors);
    const detail = () => [
      ...decisionDetail(check,rule,fact,facts[fact.id],active.case.factDefinitions,report.factErrors),
      ...(guidanceItem && guidanceItem.kind !== 'met' ? [el('p','row-advice',guidanceItem.text)] : []),
      ...comparisonEvidence(check,report),
      ruleTrace(rule,report)
    ];
    const unchanged = check.impact === 'unchanged' ? (check.amended.status === 'met' ? 'Still met' : 'Still unmet')
      : check.impact === 'unresolved' ? (guidanceItem?.title ?? (check.amended.basis === 'scope' ? 'Details needed' : 'Check entry')) : '';
    area.append(compareRow(check.id,check.label,[pill(check.original.status)],[pill(check.amended.status)],
      check.impact,detail,open.has(check.id),rowNote ?? note,unchanged));
  }
  const outside = report.checks.filter(c => c.impact === 'notApplicable');
  if (outside.length) {
    const group = el('details','outside');
    group.open = outsideOpen;
    group.append(el('summary','group-title',outside.length + ' criteria outside the supplied scope'));
    for (const check of outside) {
      const rule = report.rules.find(r => r.id === check.ruleId);
      group.append(compareRow(check.id, check.label, [pill('notApplicable')], [pill('notApplicable')], 'notApplicable',
        () => [el('p','','Applicability conditions do not match the supplied facts.'), ruleTrace(rule,report),
          ...sourceDetail('Before evidence',check.original.evidenceIds,report), ...sourceDetail('After evidence',check.amended.evidenceIds,report)],open.has(check.id)));
    }
    area.append(group);
  }
}

function ruleCounts(report) {
  const counts = el('div','rule-counts');
  for (const group of ['direct','dependent','unchanged','unresolved']) {
    const amount = report.rules.filter(rule => ruleClass(rule) === group).length;
    const tag = pill(group);
    tag.dataset.count = String(amount);
    const name = labels[group].toLowerCase();
    tag.textContent = amount + ' ' + name + (amount !== 1 && name.endsWith('change') ? 's' : '');
    counts.append(tag);
  }
  return counts;
}

function overviewReport(report,model) {
  const overview = byId('rule-overview');
  overview.replaceChildren();
  const primary = active.case.original.rules.map(r => report.rules.find(rule => rule.id === r.id));
  const changed = primary.filter(rule => ruleClass(rule) !== 'unchanged');
  const dependent = active.case.checks.map(check => changed.find(rule => rule.id === check.ruleId))
    .find(rule => rule && ruleClass(rule) === 'dependent' && rule.original.status === 'resolved')
    ?? changed.find(rule => ruleClass(rule) === 'dependent' && rule.original.status === 'resolved');
  if (dependent) {
    const detail = el('p','dependent-example');
    detail.append(el('strong','','Linked · '+dependent.original.label + ' · '),
      document.createTextNode(valueLines(dependent.original).join(' / ') + ' → ' + valueLines(dependent.amended).join(' / ')));
    overview.append(detail);
  }
  const checked = new Set(active.case.checks.map(c => c.ruleId));
  const fixed = [...primary].sort((a,b)=>Number(checked.has(b.id))-Number(checked.has(a.id))).find(r => ruleClass(r) === 'unchanged' && r.original.kind === 'date' &&
    r.amended.definition.type === 'literal' && r.original.status === 'resolved');
  if (fixed) overview.append(el('p','dependent-example',fixed.original.label+' stays fixed at '+dateLabel(fixed.amended.value)));
  const rules = el('a','rule-jump','Compare all rules');
  rules.href = '#rule-section';
  rules.onclick = event => {
    event.preventDefault();
    byId('rule-section').open = true;
    jump(byId('rule-section').querySelector('summary'));
  };
  overview.append(rules);
  // Prefer a changed schedule, then a rule applicable to the current candidate.
  const relevant = active.case.checks.map(c => report.checks.find(check => check.id === c.id))
    .find(check => check.applicability === 'applicable' && changed.some(rule => rule.id === check.ruleId));
  const rule = changed.find(item => item.original.kind === 'windows')
    ?? changed.find(item => item.id === relevant?.ruleId) ?? changed[0] ?? primary[0];
  const spotlight = byId('spotlight');
  const scoped = report.checks.filter(check => check.ruleId === rule.id);
  const illustrative = scoped.length && !scoped.some(check => check.applicability === 'applicable');
  spotlight.replaceChildren(el('h3','spotlight-label',(illustrative ? 'Example rule · ' : '') + rule.original.label));
  if (illustrative) spotlight.append(el('p','hint','Your answers do not yet match this rule. Check the required details below.'));
  const deadline = rule.original.kind === 'windows' && rule.original.status === 'resolved' && rule.amended.status === 'resolved'
    && rule.original.value.at(-1).end !== rule.amended.value.at(-1).end;
  const values = el('div','spotlight-values');
  for (const [name,snapshot] of [['Original',rule.original],['Amended',rule.amended]]) {
    const card = el('div','spotlight-value ' + name.toLowerCase());
    if (snapshot.status !== 'resolved') card.classList.add('unresolved');
    let value = deadline ? [dateLabel(snapshot.value.at(-1).end)] : valueLines(snapshot);
    if (snapshot.kind === 'codeSet' && snapshot.status === 'resolved' && snapshot.value.length > 8) {
      value = [snapshot.value.slice(0,8).join(', ') + ' +' + (snapshot.value.length - 8) + ' more'];
    }
    card.append(el('span','spotlight-caption',name + (deadline ? ' deadline' : ' rule')),
      ...value.slice(0,2).map(line => el('strong','spotlight-date',line)));
    if (deadline && snapshot.value.length > 1) card.append(el('small','',snapshot.value.length + ' separate windows'));
    else if (value.length > 2) card.append(el('small','',value.length - 2 + ' more windows in rule details'));
    values.append(card);
  }
  const milestones = reopening(rule);
  if (milestones) {
    const track = el('ol','timeline');
    for (const [label,value] of milestones) {
      const point = el('li');
      point.append(el('span','',label),el('strong','',dateLabel(value)));
      track.append(point);
    }
    spotlight.append(track);
  } else spotlight.append(values);
  if (rule.amended.kind === 'windows' && rule.amended.status === 'resolved') {
    const windows = rule.amended.value;
    const last = windows.at(-1);
    if (milestones) {
      spotlight.append(el('p','schedule-note','Attempts in the gap did not count. Both closing times were inclusive.'));
    } else if (windows.length > 1) {
      spotlight.append(el('p','schedule-note','Last window started ' +
        dateLabel(last.start.value) + '. Gaps between windows are excluded.'));
    }
    if (last.start.precision === 'date') {
      spotlight.append(el('p','issues','Opening time unspecified on ' + dateLabel(last.start.value) +
        '. An attempt that day may remain unknown.'));
    }
  }
  if (rule.amended.kind === 'codeSet' && rule.amended.status === 'resolved' && rule.original.status === 'resolved') {
    const added = rule.amended.value.filter(code => !rule.original.value.includes(code));
    const removed = rule.original.value.filter(code => !rule.amended.value.includes(code));
    const changes = [added.length && 'Added · '+added.join(', '), removed.length && 'Removed · '+removed.join(', ')];
    if (changes.some(Boolean)) spotlight.append(el('p','schedule-note',changes.filter(Boolean).join('   /   ')));
  }
  const blocked = report.rules.filter(r => r.amended.status === 'conflict');
  if (blocked.length) spotlight.append(el('p','issues','Conflict · ' + blocked.length +
    (blocked.length === 1 ? ' rule blocked.' : ' rules blocked.') + ' Linked rules inherit conflicts. Check the competing changes below.'));

  const evidence = el('button','text-action','See supporting clauses');
  evidence.onclick = () => inspect(rule.id,true);
  spotlight.append(evidence);
  const personal = byId('candidate-overview');
  const profileSelect = byId('profile-picker');
  const blank = !exampleInUse && !active.drafts.has('blank') && !active.unknown.get('blank').size;
  const mode = exampleInUse ? profileSelect.selectedOptions[0].textContent : 'Your answers';
  const start = el('a','button primary',blank ? 'Check my details →' : 'View results →');
  start.href = blank ? '#facts' : '#results';
  personal.replaceChildren();
  if (!blank) personal.append(el('h3','',exampleInUse ? 'Fictional example · '+mode : mode));
  personal.append(start);
  if (!profile.hidden) {
    const choice = exampleInUse ? 'blank' : '0';
    const demo = el('button','text-action try-example',exampleInUse ? 'Use my answers' :
      (active.drafts.has('0') ? 'Resume fictional example' : 'Try fictional example'));
    demo.onclick = () => {
      profileSelect.value = choice;
      profileSelect.dispatchEvent(new Event('change'));
      jump(byId(choice === 'blank' ? 'facts' : 'results'));
    };
    personal.append(demo);
  }
  if (!blank && model.lost.length) personal.append(el('p','','No longer satisfied: '+model.lost[0].label+(model.lost.length > 1 ? ' and '+(model.lost.length-1)+' more' : '')));
  byId('candidate-title').textContent = exampleInUse ? '2 · Fictional answers' : '2 · Your details';
  const toggle = byId('conditions');
  if (toggle.dataset.blank !== String(blank) || toggle.dataset.scopeOnly === 'true') toggle.open = !blank;
  toggle.dataset.blank = String(blank);
  const scopeOnly = model.items.length > 0 && model.items.every(item=>item.kind === 'scope');
  toggle.dataset.scopeOnly = String(scopeOnly);
  if (scopeOnly) toggle.open = false;
  present(active.case,model,mode,exampleInUse,blank,caseOrigin(active));
}

function rulesReport(report) {
  const area = byId('rule-list');
  const groups = ['unresolved','direct','dependent','unchanged'];
  byId('rule-summary').replaceChildren(ruleCounts(report));
  area.replaceChildren();
  if (!report.rules.length) area.append(el('p','empty','No modeled rules.'));
  else header(area);
  const ordered = new Map(active.case.original.rules.map((rule,index) => [rule.id,index]));
  for (const group of groups) {
    const matching = report.rules.filter(r => ruleClass(r) === group).sort((a,b) => ordered.get(a.id)-ordered.get(b.id));
    if (!matching.length) continue;
    area.append(el('h3','group-title',labels[group] + ' · ' + matching.length));
    for (const rule of matching) {
      area.append(compareRow(rule.id,rule.original.label,valueCells(rule.original),valueCells(rule.amended),group,
        () => [ruleTrace(rule,report), ...sourceDetail('Original evidence',rule.original.evidenceIds,report),
          ...sourceDetail('Amended evidence',rule.amended.evidenceIds,report)]));
    }
  }
}

function refresh() {
  const report = evaluateCase(active.case,facts);
  const unknown = active.unknown.get(active.choice);
  const model = guidance(active.case,report,facts,unknown);
  for (const group of factsForm.querySelectorAll('[data-fact]')) {
    const id = group.dataset.fact;
    const checks = report.checks.filter(c => c.factId === id);
    group.hidden = group.tagName === 'FIELDSET' && !facts[id] && checks.length > 0 &&
      checks.every(c=>c.applicability !== 'applicable');
    const unsure = group.querySelector('.unsure');
    unsure.hidden = facts[id] != null;
    unsure.setAttribute('aria-pressed',String(unknown.has(id)));
    unsure.textContent = unknown.has(id) ? 'Marked unknown · Undo' : 'I don’t know';
    group.querySelector('.field-help summary').textContent = unknown.has(id) ? 'Marked unknown' : 'What should I enter?';
    const status = group.querySelector('.field-result');
    const item = model.items.find(i=>i.field === id && i.id);
    const answered = facts[id] != null;
    status.hidden = !answered;
    status.textContent = answered ? (exampleInUse ? 'Fictional · ' : '')+
      (model.invalid.has(id) ? 'Check entry' : item?.title ?? 'Review results')+' →' : '';
    status.onclick = () => {
      if (item && item.id !== model.lead?.id) inspect(item.id);
      else jump(byId('results'));
    };
  }
  impactReport(report,model);
  overviewReport(report,model);
  renderFactErrors(factsForm,report.factErrors);
}

function activate(entry) {
  active = entry;
  byId('workspace').hidden = false;
  byId('rule-section').open = false;
  delete byId('conditions').dataset.blank;
  byId('impact-list').replaceChildren();
  const report = evaluateCase(entry.case);
  renderHeading(entry,report);
  rulesReport(report);
  renderProfile(report);
}

for (const link of document.querySelectorAll('a[href="#results"], a[href="#facts"]')) {
  link.addEventListener('click', event => {
    event.preventDefault();
    jump(byId(link.hash.slice(1)));
  });
}
picker.addEventListener('change', () => activate(cases.get(picker.value)));
factsForm.addEventListener('submit', event => event.preventDefault());

function resetImport() {
  ++importGeneration;
  pendingImport = null;
  useImport.disabled = true;
  preview.replaceChildren();
  byId('import-file').value = '';
}

byId('import-open').addEventListener('click', () => { resetImport(); dialog.showModal(); });
byId('import-close').addEventListener('click', () => dialog.close());
// A queued close event must leave a reopened import and its validation intact.
dialog.addEventListener('close', () => { if (!dialog.open) resetImport(); });

function displayImportError(errors) {
  const block = el('div','issues');
  block.append(el('strong','','Case rejected. Correct the file and try again.'));
  for (const error of errors) block.append(el('p','',error.code + ' · ' + error.path + ' · ' + error.message));
  preview.replaceChildren(block);
}

function importReview(entry) {
  const c = entry.case;
  const report = evaluateCase(c);
  const box = el('div','preview');
  box.append(el('strong','','Validated structure · ready for review'),
    el('h3','',c.title),el('p','',c.scope),
    el('p','',c.documents.length + ' documents · ' + c.original.rules.length + (c.original.rules.length === 1 ? ' rule · ' : ' rules · ') + c.checks.length + (c.checks.length === 1 ? ' criterion' : ' criteria')));
  const list = el('ul');
  for (const document of c.documents) {
    const origin = document.origin === 'synthetic' ? 'Fictional' : 'Declared official · unverified';
    list.append(el('li','',document.title + ' · ' + origin + ' · ' + document.publishedOn));
  }
  box.append(el('h3','','Declared sources'),list);
  const changes = el('ul');
  for (const amendment of c.amendments) for (const change of amendment.changes) {
    changes.append(el('li','',amendment.id + ' · ' + change.ruleId + ' · ' + definitionLabel(change.before) + ' → ' + definitionLabel(change.after) + ' · expects ' + change.expectedVersion));
  }
  box.append(el('h3','','Proposed changes'),changes);
  if (cases.has('imported')) box.append(el('p','issues','Using this case replaces the previous imported case and its answers.'));
  const unresolved = report.rules.filter(rule => rule.amended.status !== 'resolved');
  if (unresolved.length) box.append(el('p','issues',unresolved.length + ' final rule(s) unresolved: ' + unresolved.map(rule => rule.original.label + ' (' + rule.amended.status + ')').join(', ')));
  preview.replaceChildren(box);
}

byId('import-file').addEventListener('change', async event => {
  const generation = ++importGeneration;
  const file = event.target.files[0];
  pendingImport = null;
  useImport.disabled = true;
  preview.replaceChildren();
  if (!file) return;
  if (file.size > 1024 * 1024) {
    displayImportError([{code:'LIMIT_EXCEEDED',path:'$',message:'Choose a JSON file of at most 1 MiB.'}]);
    return;
  }
  preview.append(el('p','muted','Validating file…'));
  try {
    const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if (generation !== importGeneration) return;
    const validated = parseCase(text);
    if (!validated.case) { displayImportError(validated.errors); return; }
    pendingImport = {case:validated.case,origin:'imported'};
    importReview(pendingImport);
    useImport.disabled = false;
  } catch {
    if (generation === importGeneration) displayImportError([{code:'FILE_READ',path:'$',message:'The file could not be read as UTF-8 JSON.'}]);
  }
});

useImport.addEventListener('click', () => {
  if (!pendingImport) return;
  activateUserCase('imported',pendingImport);
  dialog.close();
  jump(factsForm);
});

function activateUserCase(key, entry) {
  if (key === 'guided') byId('builder-use').textContent = 'Replace created case and its answers';
  else useImport.textContent = 'Replace imported case and its answers';
  cases.set(key, entry);
  picker.querySelector('option[value="' + key + '"]')?.remove();
  picker.append(caseOption(entry,key));
  picker.disabled = false;
  picker.value = key;
  activate(entry);
}

setupBuilder(byId('builder-dialog'),byId('builder-open'),
  caseData => {
    activateUserCase('guided',{case:caseData,origin:'guided'});
    if (caseData.factDefinitions.length === 1 && caseData.factDefinitions[0].kind === 'date') {
      factsForm.querySelector('input')?.focus();
    } else jump(factsForm);
  });

async function readFile(path) {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw new Error('Could not load ' + path + ' (' + response.status + ')');
  return response.text();
}

async function start() {
  try {
    const manifest = JSON.parse(await readFile('../../cases/manifest.json'));
    presets = JSON.parse(await readFile('../../cases/presets.json'));
    const entries = await Promise.all(manifest.map(async item => {
      const validated = parseCase(await readFile('../../cases/' + item.file));
      if (!validated.case) throw new Error('Bundled case invalid: ' + item.id);
      return {case:validated.case,origin:item.origin};
    }));
    for (const entry of entries) cases.set(entry.case.id,entry);
    picker.replaceChildren(...entries.map(entry => caseOption(entry,entry.case.id)));
    picker.disabled = false;
    activate(entries[0]);
  } catch (error) {
    picker.replaceChildren(option('', 'Bundled cases unavailable'));
    byId('case-heading').replaceChildren(el('p','issues',error.message + '. Serve NoticePatch through a local HTTP server or import a structured JSON case.'));
  } finally {
    byId('builder-open').disabled = false;
  }
}
start();
