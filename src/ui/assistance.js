import {el} from './render.js';

const byId = id => document.getElementById(id);
const help = byId('help');

function action(label,run,style='text-action') {
  const button = el('button',style,label);
  button.type = 'button';
  button.onclick = () => {
    if (help.open) help.close();
    run();
  };
  return button;
}

export function jump(node,block='start') {
  node.focus({preventScroll:true});
  node.scrollIntoView({block,behavior:'instant'});
}

export function inspect(id,rule=false) {
  const container = byId(rule ? 'rule-section' : 'conditions');
  const row = [...container.querySelectorAll('.comparison')].find(r => r.dataset.row === id);
  container.open = true;
  row.open = true;
  jump(row.querySelector('summary'));
}

function field(id,key) {
  const group = [...byId('facts').children].find(node => node.dataset.fact === id);
  const input = key ? byId('fact-'+id+':'+key) : group.querySelector('[aria-invalid],input,select');
  // A missing history needs the Add period control, including a gap in a supplied history.
  jump(input?.matches('[aria-invalid]') ? input : group.querySelector(':scope > button.secondary') ?? input,'center');
}

function history() {
  byId('history-section').open = true;
  jump(byId('history-section').querySelector('summary'));
}

function instructions(item) {
  const block = el('div','advice '+item.kind);
  block.setAttribute('role','group');
  block.setAttribute('aria-label',item.label+' · '+item.title);
  block.append(el('strong','',item.label+' · '+item.title),el('p','',item.text));
  if (item.controls) {
    for (const key of item.controls) {
      const [index,part] = key.split(':');
      const name = part ? 'Period '+(Number(index)+1)+' · '+part : item.label;
      block.append(action('Check '+name,()=>field(item.target,key)));
    }
  } else if (item.target) {
    block.append(action(item.deferred ? 'Review answer' : 'Go to answer',()=>field(item.target)));
  }
  if (item.id) block.append(action('Why & sources',()=>inspect(item.id)));
  if (item.kind === 'coverage') block.append(action('Review coverage',history));
  return block;
}

function disclosure(title,...nodes) {
  const group = el('details','more-actions');
  group.append(el('summary','',title),...nodes);
  return group;
}

function switchTo(value) {
  const select = byId('profile-picker');
  select.value = value;
  select.dispatchEvent(new Event('change'));
  jump(byId(value === 'blank' ? 'facts' : 'results'));
}

function helpDialog(data,model,mode) {
  byId('help-case').textContent = mode+' · '+data.title;
  const content = byId('help-body');
  const p = text => el('p','',text);
  const {items,plan,lead} = model;
  const unanswered = plan.filter(i => i.target);
  const uncertain = items.filter(i => ['source','coverage'].includes(i.kind));
  const affected = items.filter(i => i.impact === 'gained' || i.impact === 'lost');
  const missed = items.filter(i => i.kind === 'unmet');
  const first = plan[0];
  const guide = disclosure('How do I check this notice?',
    p('Choose a notice and enter what you know. Open “What should I enter?” beside any question. Leave blanks unanswered or choose “I don’t know” in field help to set one aside. Results update as you edit.'),
    action('Go to questions',()=>jump(byId('facts'))));
  content.replaceChildren();
  if (first) {
    content.append(el('h3','','What should I do next?'),instructions(first));
    if (first.kind === 'met') content.append(p('This checks one requirement only. Verify the source and any remaining conditions.'));
  }
  if (unanswered.length) content.append(disclosure('Which answers need attention?',...unanswered.map(instructions)));
  if (uncertain.length) content.append(disclosure('Why can’t this be decided?',...uncertain.map(instructions)));
  if (missed.length) content.append(disclosure('Why was a requirement unmet?',...missed.map(instructions)));
  content.append(disclosure('What changed for me?',...(affected.length ? affected.map(instructions) :
    [p('No confirmed change in your outcomes so far. Missing or disputed information may still affect the comparison.'),
      ...(lead ? [instructions(lead)] : [])])));
  content.append(disclosure('Where is the evidence?',
    p('Each requirement opens its comparison, cited passages and calculation. Check the page or section in the source document. Imported and created sources are unverified.'),
    ...(lead?.id ? [action('Inspect '+lead.label,()=>inspect(lead.id))] : []),action('View source documents',history)));
  const explore = disclosure('How do I try a different date or code?',
    p('Use a fictional example to experiment separately. Editing your answers changes this comparison only. Use accurate records for a personal check.'),
    action('Review my entries',()=>jump(byId('facts'))));
  if (!byId('profile').hidden) {
    explore.append(p('Switching examples replaces the whole set of displayed answers. To compare just one change, edit a single field in an example.'),
      action('Open first fictional example',()=>switchTo('0')));
  }
  else explore.querySelector('p').textContent = 'This case has no fictional examples. Editing a field replaces its value in this tab. Note the original first so you can restore it.';
  content.append(guide,explore,disclosure('My recruitment isn’t listed. Can I use my documents?',
    p('Use an original notice and amendment for one inclusive date or one post and group’s suitability list. The creator cannot handle exact hours or reopenings. For an unsupported change, check directly with the issuer.'),
    p('PDF suggestions are limited to some application deadlines. Search and select the clause manually if needed. Verify both dates and pages before activating the case.'),
    action('Create a case',()=>byId('builder-open').click()),action('Import prepared JSON',()=>byId('import-open').click())));
  byId('help-close').onclick = () => help.close();
  help.showModal();
  help.scrollTop = 0;
}

export function present(data,model,mode,example,blank,origin) {
  const {plan,lead,gained,lost} = model;
  const box = byId('impact-summary');
  const expanded = box.querySelector('.more-actions')?.open;
  // Clear previous answers even in a closed help dialog.
  byId('help-body').replaceChildren();
  byId('help-case').textContent = '';
  const context = byId('result-context');
  context.textContent = data.title+' · '+origin+'. These checks cannot establish overall eligibility.';
  const announcement = byId('announcement');
  const message = [lead,plan.find(i=>i !== lead && i.kind !== 'met')].filter(Boolean)
    .map(i=>i.label+' · '+i.title).join('. ');
  if (announcement.textContent !== message) announcement.textContent = message;
  box.replaceChildren();
  const heading = el('div','result-line');
  if (example) {
    heading.append(el('strong','','Fictional example · '+mode),action('Use my answers',()=>switchTo('blank')));
  }
  if (!blank) {
    const summary = el('p','outcomes');
    const changes = [gained.length && gained.length+' newly met',lost.length && lost.length+' no longer met'].filter(Boolean);
    const pending = plan.filter(i=>i.target).length;
    const unclear = plan.filter(i=>i.kind === 'source' || i.kind === 'coverage').length;
    for (const status of ['met','unmet']) {
      const still = plan.filter(i=>i.impact === 'unchanged' && i.status === status).length;
      if (still) changes.push(still+' still '+status);
    }
    if (unclear) changes.push(unclear+' unresolved');
    if (pending) changes.push(pending+' incomplete');
    summary.textContent = changes.join(' · ') || 'Comparison incomplete';
    if (example) {
      const select = byId('profile-picker');
      const other = [...select.options].find(o => o.value !== 'blank' && !o.selected);
      if (other) heading.append(action('Switch example · '+other.textContent,()=>switchTo(other.value)));
    }
    heading.append(summary);
  }
  box.append(heading);
  if (lead) box.append(instructions(lead));
  const needs = plan.filter(i => i !== lead && i.kind !== 'met');
  if (needs.length) {
    box.append(el('h3','next-heading',blank ? 'Where to start' : 'Next steps'));
    box.append(instructions(needs[0]));
    if (needs.length > 1) {
      const more = disclosure('Also check ('+(needs.length-1)+') · '+needs.slice(1,3).map(item=>item.label).join(' · '),...needs.slice(1).map(instructions));
      more.open = !!expanded;
      box.append(more);
    }
  } else if (!lead) {
    box.append(el('p','empty','No matching checks. Review the notice coverage.'));
  }
  for (const id of ['help-open','result-help']) {
    byId(id).disabled = false;
    byId(id).onclick = () => helpDialog(data,model,(example ? 'Fictional example · ' : '')+mode+' · '+origin);
  }
}
