import {setupIntake} from './intake.js';
import {buildGuidedCase} from './guided-case.js';
import {evaluateCase} from '../core/index.js';
import {el, valueLines, sourceLink, ruleClass, labels} from './render.js';

const example = {
  title:'Fictional museum assistant recruitment',origin:'synthetic',pattern:'deadline',
  originalTitle:'Fictional museum recruitment notice',originalDate:'2026-03-01',
  amendmentTitle:'Fictional museum amendment',amendmentDate:'2026-03-08',
  deadlineType:'application',oldDate:'2026-03-12',newDate:'2026-03-19',
  originalLocator:'Clause 2',originalClause:'Applications close on 12 March.',
  amendmentLocator:'Clause 1',amendmentClause:'The application deadline is revised to 19 March.',
  dependent:'yes',dependentLabel:'Certificate cutoff',dependentLocator:'Clause 4',
  dependentClause:'Certificates must be obtained by the application closing date.',
  fixed:'yes',fixedLabel:'Education cutoff',fixedDate:'2026-03-15',fixedLocator:'Clause 5',
  fixedClause:'Education must be completed by 15 March.',
  primaryFact:'Application submission date',dependentFact:'Certificate obtained date',fixedFact:'Education completion date',
  notes:'All dates and notices in this starting example are fictional.'
};

export function downloadGuidedCase(caseData) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(caseData,null,2)+'\n'],{type:'application/json'}));
  const link = el('a');
  link.href = url;
  link.download = 'noticepatch-guided-case.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

export function setupBuilder(dialog, openButton, activate) {
  const form = dialog.querySelector('form');
  const panels = [...form.querySelectorAll('.builder-step')];
  const progress = dialog.querySelector('#builder-progress');
  const error = dialog.querySelector('#builder-error');
  const preview = dialog.querySelector('#builder-preview');
  const back = dialog.querySelector('#builder-back');
  const next = dialog.querySelector('#builder-next');
  const download = dialog.querySelector('#builder-download');
  const use = dialog.querySelector('#builder-use');
  const controls = new Map();
  const exampleButton = dialog.querySelector('#builder-example');
  let step = 0, pending;

  function field(parent,name,label,{type='text',options,optional=false,hint='',max=1000}={}) {
    const wrapper = el('div','builder-field');
    const control = el(options ? 'select' : type === 'textarea' ? 'textarea' : 'input');
    control.id = 'builder-' + name;
    control.name = name;
    if (options) {
      for (const [value,text] of options) {
        const option = el('option','',text);
        option.value = value;
        control.append(option);
      }
    } else if (type === 'textarea') {
      control.rows = 3;
      control.maxLength = max;
    } else {
      control.type = type;
      if (type === 'date') { control.min = '0001-01-01'; control.max = '9999-12-31'; }
      else control.maxLength = max;
    }
    control.required = !optional;
    const caption = el('label','field-label',label + (optional ? ' (optional)' : ''));
    caption.htmlFor = control.id;
    wrapper.append(caption,control);
    if (hint) {
      const help = el('p','hint',hint);
      help.id = control.id + '-help';
      control.setAttribute('aria-describedby',help.id);
      wrapper.append(help);
    }
    parent.append(wrapper);
    controls.set(name,control);
    return wrapper;
  }
  function section(parent,title,description) {
    const box = el('fieldset','builder-group');
    box.append(el('legend','',title));
    if (description) box.append(el('p','muted',description));
    parent.append(box);
    return box;
  }
  function clause(parent,prefix) {
    field(parent,prefix+'Locator','Page, clause or row',{max:200});
    field(parent,prefix+'Clause','Supporting clause or paraphrase',{type:'textarea',max:1600});
  }
  function source(parent,prefix,title) {
    const box = section(parent,title);
    field(box,prefix+'Title','Document title',{max:200,hint:'Replace any private filename with a public title before sharing.'});
    field(box,prefix+'Date','Publication date',{type:'date',hint:'Check the issue date on this notice separately from the deadline.'});
    field(box,prefix+'Url','Source URL',{optional:true,type:'url',hint:'Required for declared official notices. Use a credential-free HTTPS link.',max:1000});
  }
  const [identity, rules, facts, review] = panels;
  field(identity,'title','Case name',{max:200,hint:'Name the recruitment and change. Match issuer and advertisement number across both documents.'});
  field(identity,'origin','Source type',{options:[['','Choose source type'],['official','Official notices (your declaration)'],['synthetic','Fictional example']]});
  const sources = el('div','builder-source-grid');
  identity.append(sources);
  source(sources,'original','Original notice');
  source(sources,'amendment','Amendment notice');
  field(rules,'pattern','What changed?',{options:[['','Choose rule pattern'],['deadline','A date-only application or correction deadline'],['suitability','A post-specific category suitability list']]});
  const resetNote = el('p','hint');
  resetNote.role = 'status';
  rules.append(resetNote);
  const dates = section(rules,'Deadline values','Use this pattern when the notice requires a date on or before a calendar-day cutoff, including the cutoff day. Exact times and opening dates are outside this pattern.');
  field(dates,'deadlineType','Deadline type',{options:[['application','Application closing date'],['correction','Correction closing date']]});
  const datePair = el('div','builder-source-grid');
  dates.append(datePair);
  field(datePair,'oldDate','Original deadline',{type:'date'});
  field(datePair,'newDate','Revised deadline',{type:'date'});
  const suitability = section(rules,'Post and category suitability','Enter the complete listed categories in each notice, using commas to separate codes. A single hyphen (-) means explicitly none listed.');
  field(suitability,'post','Post name or code',{max:64});
  field(suitability,'group','Category group',{max:64});
  field(suitability,'domain','Supported category codes',{hint:'Include all codes covered by both notices, plus any explicitly supported but unlisted codes.',max:1000});
  field(suitability,'oldCodes','Original listed codes',{max:1000});
  field(suitability,'newCodes','Revised listed codes',{max:1000});
  const evidence = el('div');
  rules.append(evidence);
  clause(section(evidence,'Original rule evidence'),'original');
  clause(section(evidence,'Amended rule evidence'),'amendment');

  const conditions = section(rules,'Other date conditions','Include only clauses that continue under the amendment and require a candidate date on or before a cutoff. This pattern cannot assess minimum dates or status on a date.');
  const yesNo = {options:[['no','No'],['yes','Yes']]};
  field(conditions,'dependent','Does another on-or-before cutoff follow the closing date?',yesNo);
  const dependent = section(conditions,'Linked date','Use this when the source requires a completed event on or before the same closing date.');
  field(dependent,'dependentLabel','Condition name',{max:200});
  clause(dependent,'dependent');
  field(conditions,'fixed','Is an independent on-or-before cutoff retained?',yesNo);
  const fixed = section(conditions,'Fixed date','Use this when the source requires a completed event on or before an unchanged date.');
  field(fixed,'fixedLabel','Condition name',{max:200});
  field(fixed,'fixedDate','Unchanged date',{type:'date'});
  clause(fixed,'fixed');
  const notes = field(rules,'notes','Scope or interpretation notes',{optional:true,type:'textarea',max:1000});

  field(facts,'primaryFact','Main candidate fact label',{hint:'For example, “Application submission date” or “Candidate category code”. Specify the kind of fact, without entering personal details.',max:200});
  const dependentFact = field(facts,'dependentFact','Candidate fact for linked condition',{hint:'For example, “Certificate obtained date”.',max:200});
  const fixedFact = field(facts,'fixedFact','Candidate fact for fixed condition',{hint:'For example, “Education completion date”.',max:200});
  const factNote = el('p','muted','These labels become candidate inputs after activation. Candidate values start blank.');
  facts.append(factNote);

  const read = name => controls.get(name).value;
  function visible(node,show) {
    node.hidden = !show;
    for (const control of node.querySelectorAll('input,select,textarea')) control.disabled = !show;
  }
  function sync() {
    const datePattern = read('pattern') === 'deadline';
    visible(evidence,Boolean(read('pattern')));
    visible(notes,Boolean(read('pattern')));
    visible(dates,datePattern);
    visible(suitability,read('pattern') === 'suitability');
    visible(conditions,datePattern);
    visible(dependent,datePattern && read('dependent') === 'yes');
    visible(fixed,datePattern && read('fixed') === 'yes');
    visible(dependentFact,datePattern && read('dependent') === 'yes');
    visible(fixedFact,datePattern && read('fixed') === 'yes');
    for (const name of ['originalUrl','amendmentUrl']) {
      const control = controls.get(name);
      control.required = read('origin') === 'official';
      control.labels[0].textContent = 'Source URL' + (control.required ? ' (required)' : ' (optional)');
    }
  }
  function clearReview() {
    pending = null;
    preview.replaceChildren();
    download.disabled = use.disabled = true;
    error.textContent = '';
  }
  function show(index) {
    step = index;
    panels.forEach((panel,i) => { panel.hidden = i !== index; });
    progress.textContent = 'Step ' + (index+1) + ' of ' + panels.length + ' · ' + ['Sources','Rules and evidence','Candidate facts','Review'][index];
    back.hidden = index === 0;
    exampleButton.hidden = index !== 0;
    next.hidden = index === 3;
    download.hidden = use.hidden = index !== 3;
    panels[index].querySelector('h3').focus();
    dialog.scrollTop = 0;
  }
  const receipt = el('p','hint');
  receipt.id = 'transfer-status';
  controls.get('title').setAttribute('aria-describedby',receipt.id+' builder-title-help');
  receipt.role = 'status';
  identity.querySelector('h3').after(receipt);
  const ruleFields = [...controls.values()].filter(control =>
    (rules.contains(control) || facts.contains(control)) && control.name !== 'pattern');
  const changed = control => control.tagName === 'SELECT' ? control.selectedIndex > 0 : Boolean(control.value);
  const scopeFields = ['post','group'];
  let previous = {};
  function rememberPattern() {
    previous = {pattern:read('pattern'),deadlineType:read('deadlineType'),post:read('post'),group:read('group')};
  }
  // Switching the action invalidates its source declarations as well as its values.
  for (const key of ['pattern','deadlineType',...scopeFields]) {
    controls.get(key).addEventListener('change', () => {
      if (previous[key] === read(key)) return;
      const scopeChange = scopeFields.includes(key);
      if (scopeChange && !previous[key]) {
        previous[key] = read(key);
        return;
      }
      // Keep both scope inputs editable together. Quotes and code lists belong to one row.
      const clear = scopeChange
        ? ruleFields.filter(control => !['pattern','post','group'].includes(control.name))
        : ruleFields.filter(control => control.name !== key);
      const dirty = clear.some(changed);
      const question = scopeChange
        ? 'Change the post or group and clear its codes, clauses, notes and candidate label? Document details will stay.'
        : 'Change the rule and clear its dates, codes, clauses, notes and candidate labels? Document details will stay.';
      if (dirty && !confirm(question)) {
        controls.get(key).value = previous[key];
        return;
      }
      for (const control of clear) {
        if (control.tagName === 'SELECT') control.selectedIndex = 0;
        else control.value = '';
      }
      receipt.textContent = '';
      resetNote.textContent = dirty ? 'Previous rule cleared. Enter the new values, source clauses and candidate labels.' : '';
      rememberPattern();
    });
  }
  const clearIntake = setupIntake(identity,values=>{
    reset();
    for (const [name,value] of Object.entries(values)) controls.get(name).value = value;
    rememberPattern();
    sync();
    receipt.textContent = 'Copied both quotes, page references and dates (' + values.oldDate + ' to ' + values.newDate + '). PDFs cleared. Name your case and enter publication details. Review the copied evidence in step 2.';
    controls.get('title').focus();
  });
  form.addEventListener('reset',()=>{
    receipt.textContent = resetNote.textContent = '';
    clearIntake();
  });

  function reset() {
    form.reset();
    rememberPattern();
    clearReview();
    sync();
    show(0);
  }
  function errorLabel(path) {
    if (path === '$.title') return 'Case name';
    if (path === '$.scope') return 'Scope or notes';
    if (path === '$.asOf') return 'Amendment publication date';
    const document = path.match(/^\$\.documents\[([01])\]\.(title|url|publishedOn)$/);
    if (document) {
      const name = {title:'title',url:'source URL',publishedOn:'publication date'}[document[2]];
      return (document[1] === '0' ? 'Original notice ' : 'Amendment ') + name;
    }
    if (path.startsWith('$.amendments')) return 'Amended rule or publication date';
    if (path.startsWith('$.original.rules')) return 'Original rule or reference condition';
    if (path.startsWith('$.factDefinitions')) return 'Candidate fact definition';
    if (path.startsWith('$.evidence')) return 'Supporting source clause';
    return path.startsWith('$') ? 'Case details' : path;
  }
  function reviewCase() {
    clearReview();
    const draft = Object.fromEntries([...controls].filter(([,control]) => !control.disabled).map(([name,control]) => [name,control.value]));
    const validated = buildGuidedCase(draft);
    if (!validated.case) {
      error.textContent = 'Use Back to correct the case. ' + validated.errors.map(item => errorLabel(item.path)+' — '+item.message).join(' ');
      return;
    }
    const c = validated.case;
    const report = evaluateCase(c);
    if (report.rules.some(rule => rule.amended.status !== 'resolved')) {
      error.textContent = 'A final rule could not be resolved. Check the entered values and conditions.';
      return;
    }
    pending = c;
    preview.append(el('strong','builder-valid','Structure valid · sources unverified'),
      el('h3','',c.title),el('p','',c.scope));
    const list = el('div','builder-review-rules');
    for (const definition of c.original.rules) {
      const rule = report.rules.find(item => item.id === definition.id);
      const card = el('article','builder-review-rule');
      card.append(el('strong','',rule.original.label),el('span','',labels[ruleClass(rule)]),
        el('p','',valueLines(rule.original).join(' / ')+' → '+valueLines(rule.amended).join(' / ')));
      const check = c.checks.find(item => item.ruleId === definition.id);
      if (check.operator === 'dateOnOrBefore') {
        const fact = c.factDefinitions.find(item => item.id === check.factId);
        card.append(el('p','muted',fact.label + ': on or before the cutoff (inclusive calendar date).'));
      }
      list.append(card);
    }
    preview.append(list,el('h3','','Candidate facts'),el('p','',c.factDefinitions.map(f=>f.label).join(' · ')),
      el('h3','','Declared sources and clauses'));
    for (const document of c.documents) {
      const box = el('div','evidence');
      box.append(el('strong','',document.title+' · '+document.publishedOn),
        el('small','',document.origin === 'synthetic' ? 'Fictional document' : 'Declared official · unverified'),
        sourceLink(document));
      for (const entry of c.evidence.filter(e=>e.documentId===document.id)) {
        box.append(el('p','',entry.locator+' — '+entry.statement));
      }
      preview.append(box);
    }
    download.disabled = use.disabled = false;
  }
  openButton.addEventListener('click',()=>{ dialog.showModal(); panels[step].querySelector('h3').focus(); });
  dialog.querySelector('#builder-close').addEventListener('click',()=>dialog.close());
  dialog.querySelector('#builder-discard').onclick = ()=>{
    if (!confirm('Discard this draft and clear both PDFs?')) return;
    reset();
    dialog.close();
  };
  reset();
  exampleButton.addEventListener('click',()=>{
    if ([...controls.values()].some(changed) || [...form.querySelectorAll('input[type=file]')].some(input=>input.files.length)) {
      if (!confirm('Replace your draft and clear both PDFs with a fictional example?')) return;
    }
    form.reset();
    for (const [name,value] of Object.entries(example)) controls.get(name).value = value;
    rememberPattern();
    clearReview();
    sync();
    show(0);
  });
  form.addEventListener('input',event=>{
    if (event.target.name && /^(oldDate|newDate|(original|amendment)(Locator|Clause))$/.test(event.target.name)) {
      receipt.textContent = '';
    }
    clearReview();
    sync();
  });
  form.addEventListener('change',()=>{clearReview();sync();});
  form.addEventListener('submit',event=>{event.preventDefault();if (step < 3) next.click();});
  next.addEventListener('click',()=>{
    for (const control of panels[step].querySelectorAll('input,select,textarea')) {
      if (!control.disabled && !control.reportValidity()) return;
    }
    show(step+1);
    if (step === 3) reviewCase();
  });
  back.addEventListener('click',()=>{clearReview();show(step-1);});
  download.addEventListener('click',()=>{if (pending) downloadGuidedCase(pending);});
  use.addEventListener('click',()=>{
    if (!pending) return;
    const reviewed = pending;
    dialog.close();
    reset();
    activate(reviewed);
  });
}
