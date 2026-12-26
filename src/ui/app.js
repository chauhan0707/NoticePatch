import {parseCase, evaluateCase} from '../core/index.js';
import {el, labels, pill, dateLabel, valueLines, definitionLabel, sourceLink, evidenceList, ruleClass, ruleTrace} from './render.js';
import {renderFacts} from './facts.js';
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
  return 'Historical example · source-reviewed · supported criteria only';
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

function renderProfile() {
  profile.replaceChildren();
  const examples = ['imported','guided'].includes(active.origin) ? [] : presets[active.case.id] ?? [];
  const select = el('select');
  profile.hidden = examples.length === 0;
  select.id = 'profile-picker';
  const label = el('label', '', 'Try a fictional example (replaces answers)');
  label.htmlFor = select.id;
  const custom = option('custom','Edited answers');
  custom.disabled = true;
  select.append(option('blank','Enter my own answers'), custom, ...examples.map((example, index) => option(String(index), example.label)));
  select.value = 'blank';
  const setProfile = () => {
    exampleInUse = select.value !== 'blank';
    custom.textContent = exampleInUse ? 'Edited fictional example' : 'Edited answers';
    facts = Object.assign(Object.create(null),
      select.value === 'blank' ? {} : structuredClone(examples[Number(select.value)].facts));
    drawFacts(); refresh();
  };
  select.addEventListener('change', setProfile);
  byId('clear').onclick = () => {
    select.value = 'blank';
    setProfile();
    if (profile.hidden) factsForm.querySelector('input,select')?.focus();
    else select.focus();
  };
  profile.append(label, select);
  setProfile();
}

function drawFacts() {
  renderFacts(factsForm, active.case.factDefinitions, facts, (id, value) => {
    facts[id] = value;
    const hasAnswers = Object.values(facts).some(answer => answer !== null);
    if (!hasAnswers) exampleInUse = false;
    const select = byId('profile-picker');
    select.value = hasAnswers ? 'custom' : 'blank';
    if (!hasAnswers) select.querySelector('[value="custom"]').textContent = 'Edited answers';
    refresh();
  });
}

function header(parent) {
  const node = el('div','list-head');
  for (const word of ['Criterion / rule','Before','After','Impact']) node.append(el('span','',word));
  parent.append(node);
}

function compareRow(id, title, before, after, impact, buildDetail, expanded = false) {
  const row = el('details', 'comparison');
  row.dataset.row = id;
  const summary = el('summary','compare-row');
  const first = el('span','row-name',title);
  first.append(el('small','', 'Inspect evidence'));
  summary.append(first);
  for (const [label, value] of [['Before',before],['After',after]]) {
    const cell = el('span','value');
    cell.dataset.label = label;
    cell.append(...value);
    summary.append(cell);
  }
  summary.append(pill(impact));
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

function valueCells(snapshot) {
  return snapshot.status === 'resolved'
    ? valueLines(snapshot).map(line => el('span','',line))
    : [pill(snapshot.status)];
}

function impactReport(report) {
  const area = byId('impact-list');
  const summary = byId('impact-summary');
  const open = new Set([...area.querySelectorAll('.comparison[open]')].map(d => d.dataset.row));
  const outsideOpen = area.querySelector('.outside')?.open ?? false;
  const visible = report.checks.filter(c => c.impact !== 'notApplicable');
  const grid = el('div','summary-grid');
  const categories = ['gained','lost','unchanged','unresolved'];
  for (const category of categories) {
    const count = visible.filter(c => c.impact === category).length;
    const tile = el('div','summary-tile ' + category);
    tile.append(el('strong','',String(count)), el('span','',labels[category]));
    grid.append(tile);
  }
  const next = report.checks.some(check => check.amended.status === 'conflict')
    ? 'Conflicting changes block some answers. Compare both proposals in the rule details and seek clarification from the issuer.'
    : visible.some(check => check.impact === 'unresolved')
      ? 'Open an unresolved row to see what is missing. Check the dates or codes against the notice before relying on a result.'
      : 'Compare the amended clause with your documents and check the issuer’s latest updates.';
  const guidance = el('p', 'hint', next);
  if (report.coverage) {
    guidance.append(' For checks that depend on a category or post, confirm your entries against the notice.');
  }
  summary.replaceChildren();
  if (exampleInUse) {
    summary.append(el('p','issues','These results use a fictional example, including any edits. Use Clear answers before entering your own details.'));
  }
  summary.append(grid, guidance);
  area.replaceChildren();
  if (report.coverage) area.append(el('p','issues','Some checks depend on your category or post. ' + report.coverage.message));
  if (!visible.length) area.append(el('p','empty','No applicable criterion is available. Review candidate scope or rule changes below.'));
  const order = new Map(active.case.checks.map((check, i) => [check.id,i]));
  visible.sort((a,b) => order.get(a.id)-order.get(b.id));
  if (visible.length) header(area);
  for (const check of visible) {
    const rule = report.rules.find(r => r.id === check.ruleId);
    const fact = active.case.factDefinitions.find(f => f.id === check.factId);
    const supplied = facts[fact.id];
    const factText = Array.isArray(supplied)
      ? supplied.map(p => p.from + ' to ' + p.through + ' (' + p.status + ')').join(' / ')
      : supplied || 'Not supplied';
    const detail = () => [
      el('p','', fact.label + ' · ' + factText + '. Before: ' + check.original.reason + ' After: ' + check.amended.reason),
      el('div','trace','Rule before — ' + valueLines(rule.original).join(' / ') + ' · Rule after — ' + valueLines(rule.amended).join(' / ')),
      ...sourceDetail('Before evidence', check.original.evidenceIds,report),
      ...sourceDetail('After evidence', check.amended.evidenceIds,report),
      ruleTrace(rule,report)
    ];
    area.append(compareRow(check.id,check.label,[pill(check.original.status)],[pill(check.amended.status)],check.impact,detail,open.has(check.id)));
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

function overviewReport(report) {
  const overview = byId('rule-overview');
  const jump = el('a','rule-jump','View all rule changes ↓');
  jump.href = '#rule-section';
  const ruleHeader = el('div','overview-header');
  ruleHeader.append(el('h3','','Changes to the notice'),jump);
  overview.replaceChildren(ruleHeader,ruleCounts(report));
  const primary = active.case.original.rules.map(r => report.rules.find(rule => rule.id === r.id));
  const changed = primary.filter(rule => ruleClass(rule) !== 'unchanged');
  const dependent = active.case.checks.map(check => changed.find(rule => rule.id === check.ruleId))
    .find(rule => rule && ruleClass(rule) === 'dependent' && rule.original.status === 'resolved')
    ?? changed.find(rule => ruleClass(rule) === 'dependent' && rule.original.status === 'resolved');
  if (dependent) {
    const detail = el('p','dependent-example');
    detail.append(el('strong','',dependent.original.label + ': '),
      document.createTextNode(valueLines(dependent.original).join(' / ') + ' → ' + valueLines(dependent.amended).join(' / ')));
    overview.append(detail);
  }
  // Prefer a changed schedule, then a rule applicable to the current candidate.
  const relevant = active.case.checks.map(c => report.checks.find(check => check.id === c.id))
    .find(check => check.applicability === 'applicable' && changed.some(rule => rule.id === check.ruleId));
  const rule = changed.find(item => item.original.kind === 'windows')
    ?? changed.find(item => item.id === relevant?.ruleId) ?? changed[0] ?? primary[0];
  const spotlight = byId('spotlight');
  spotlight.replaceChildren(el('h3','spotlight-label',rule.original.label));
  const deadline = rule.original.kind === 'windows' && rule.original.status === 'resolved' && rule.amended.status === 'resolved'
    && rule.original.value.at(-1).end !== rule.amended.value.at(-1).end;
  const values = el('div','spotlight-values');
  for (const [name,snapshot] of [['Original',rule.original],['Amended',rule.amended]]) {
    const card = el('div','spotlight-value ' + name.toLowerCase());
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
  spotlight.append(values);
  const inspect = el('button','text-action','Inspect supporting evidence and rule details ↓');
  inspect.type = 'button';
  inspect.addEventListener('click', () => {
    const row = [...byId('rule-list').querySelectorAll('.comparison')].find(item => item.dataset.row === rule.id);
    row.open = true;
    row.querySelector('summary').focus({preventScroll:true});
    row.scrollIntoView({block:'start'});
  });
  spotlight.append(inspect);
  const personal = byId('candidate-overview');
  const profileSelect = byId('profile-picker');
  const kinds = [
    ['gained','Newly satisfied'],['lost','No longer satisfied'],['unresolved','Unresolved']
  ];
  const highlights = kinds.flatMap(([kind,label]) => {
    const matches = report.checks.filter(check => check.impact === kind);
    if (!matches.length) return [];
    const first = matches[0].label;
    const remaining = matches.length - 1;
    return [label + ': ' + first + (remaining ? ' +' + remaining + ' more' : '')];
  });
  const unchanged = report.checks.filter(check => check.impact === 'unchanged').length;
  if (!highlights.length) highlights.push(unchanged ? unchanged + (unchanged === 1 ? ' assessed criterion unchanged.' : ' assessed criteria unchanged.') : 'No applicable criterion has been established.');
  const link = el('a','candidate-jump','View candidate results ↓');
  link.href = '#results';
  const heading = profileSelect.value === 'custom' ? profileSelect.selectedOptions[0].textContent
    : profileSelect.value === 'blank' ? 'Start your comparison' : 'Fictional profile: ' + profileSelect.selectedOptions[0].textContent;
  const candidateHeader = el('div','overview-header');
  const start = el('a','candidate-jump','Answer questions ↓');
  start.href = '#facts';
  candidateHeader.append(el('h3','',heading),profileSelect.value === 'blank' ? start : link);
  personal.replaceChildren(candidateHeader);
  if (profileSelect.value === 'blank') {
    personal.append(el('p','','Leave uncertain answers blank. This example does not advertise a live vacancy.'));
  } else {
    personal.append(...highlights.map(text => el('p','',text)));
  }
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
  impactReport(report);
  overviewReport(report);
  const errors = byId('fact-errors');
  errors.replaceChildren(...report.factErrors.map(error => el('p','issues',error.path + ' · ' + error.message)));
}

function activate(entry) {
  active = entry;
  byId('impact-list').replaceChildren();
  const report = evaluateCase(entry.case);
  renderHeading(entry,report);
  rulesReport(report);
  renderProfile();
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
});

function activateUserCase(key, entry) {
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
    }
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
