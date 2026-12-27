import {el} from './render.js';

export function datesIn(text) {
  const dates = new Set();
  for (const match of text.matchAll(/\b(\d{1,2})([./-])(\d{1,2})\2(\d{4})\b/g)) {
    const [,day,,month,year] = match;
    const iso = [year,month.padStart(2,'0'),day.padStart(2,'0')].join('-');
    const date = new Date(iso);
    if (year !== '0000' && Number.isFinite(+date) && date.toISOString().startsWith(iso)) dates.add(iso);
  }
  return [...dates];
}

// Only offer complete, recognizable calendar clauses. An unfamiliar suffix may
// be a cutoff time or a revised endpoint. Leave those for manual review.
function calendarExcerpt(source,offset) {
  const endpoint = /^\d{1,2}[./-]\d{1,2}[./-]\d{4}\b\)?(?:\s*\((?:mon|tue|wed|thu|fri|sat|sun)[a-z]{0,6}\))?/i;
  while (true) {
    const token = source.slice(offset).match(endpoint)?.[0];
    if (!token || !datesIn(token).length) return '';
    offset += token.length;
    const rest = source.slice(offset);
    const separator = rest.match(/^\s*(?:to\b|until\b|through\b|[-–])\s*/i);
    if (separator) {
      offset += separator[0].length;
      continue;
    }
    const qualifier = rest.match(/^\s+including payment\b/i)?.[0] || '';
    offset += qualifier.length;
    const end = source.slice(offset);
    if (!end && source.length === 360) return '';
    if (!/^(?:$|[;•]|[.!?](?:\s|$))/u.test(end)) return '';
    return source.slice(0,offset);
  }
}

// Search short forward spans only. Keep exact offsets into the reader's page text.
export function suggestions(pages) {
  const results = [];
  const cue = /\b(?:last date|closing date|deadline|due date|application deadline|applications? (?:has|have|must|shall|should|to be|submission)|submit (?:the |your )?applications?)\b/gi;
  const clock = /\b(?:noon|midday|midnight|\d{1,2}[:.]\d{2}(?!\.\d{4}\b)|\d{1,4}\s*(?:[ap]\.?m|hours|hrs))\b/i;
  const unrelated = /\b(?:payment|fees?|qualifications?|eligibility|reference|publication|published|opening|correction|interview|exam|as on|dated)\b|[;•]|[.!?] /i;
  for (const [index,page] of pages.entries()) {
    for (const match of page.matchAll(cue)) {
      const start = match.index;
      // A later cue can start after the hour or an exclusive condition.
      // Inspect the whole bounded prefix before offering an inclusive cutoff.
      const prefix = page.slice(Math.max(0,start-360),start);
      const context = prefix.split(/[;•]|[!?] |(?<!\bhrs?|\b[ap]\.m|\bIST|\bno)\. /i).at(-1);
      if (context.length === 360) continue;
      if (/\b(?:payment|fees?|qualifications?|eligibility|correction|reference|publication|as on|age limit)\b/i.test(context)) continue;
      const fragment = page.slice(start,start+175).split(unrelated,1)[0];
      const first = fragment.match(/\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b/);
      if (!first) continue;
      const lead = fragment.slice(0,first.index);
      if (!/\b(?:applications?|registration)\b/i.test(lead) ||
          !/\b(?:last date|closing date|deadline|due date|by|before|up to|upto)\b/i.test(lead)) continue;
      const condition = context + lead;
      if (clock.test(condition) || /\b(?:before|prior to|earlier than)\b/i.test(condition.replace(/\bon or before\b/gi,''))) continue;
      const excerpt = calendarExcerpt(page.slice(start,start+360),first.index);
      if (!excerpt) continue;
      const dates = datesIn(excerpt);
      const previous = results.at(-1);
      if (previous?.index === index && previous.excerpt.endsWith(excerpt)) continue;
      results.push({index,excerpt,dates});
      if (results.length === 12) return results;
    }
  }
  return results;
}

function labeled(parent,caption,tag,type) {
  const label = el('label','builder-field',caption);
  const control = el(tag);
  if (type) control.type = type;
  label.append(control);
  parent.append(label);
  return control;
}

function documentPicker(parent,title,update) {
  const box = el('fieldset');
  box.append(el('legend','',title));
  parent.append(box);
  const input = labeled(box,'Local PDF','input','file');
  input.accept = '.pdf';
  const status = el('p','hint');
  status.role = 'status';
  const review = el('div');
  box.append(status,review);
  const choices = el('div','deadline-options');
  const manual = el('details');
  manual.append(el('summary','','Need another quote? Select text manually'),
    el('p','hint','Choose a page, highlight the full clause with its date, then keep the selected text.'));
  review.append(choices,manual);
  const search = labeled(manual,'Find pages by word or date','input','search');
  search.maxLength = 100;
  const matches = el('div','page-matches');
  const count = el('p','hint');
  count.role = 'status';
  manual.append(count,matches);
  const page = labeled(manual,'Page','select');
  const text = labeled(manual,'Extracted text · select a clause here','textarea');
  text.readOnly = true;
  text.rows = 6;
  const select = el('button','button secondary','Keep selected text');
  select.type = 'button';
  manual.append(select);
  const clause = labeled(review,'Selected quote','textarea');
  clause.readOnly = true;
  const date = labeled(review,'Closing date (last day allowed) · check the quote and PDF','select');
  let pages, worker, timer, port;

  function stop() {
    clearTimeout(timer);
    port?.close();
    port = null;
    worker?.terminate();
    worker = null;
  }
  function clearClause() {
    clause.value = '';
    date.replaceChildren(new Option('Select a quote first',''));
    date.disabled = true;
    update();
  }
  function reset(clearFile = true) {
    stop();
    if (clearFile) input.value = '';
    text.value = status.textContent = search.value = count.textContent = '';
    matches.replaceChildren();
    choices.replaceChildren();
    pages = [];
    page.replaceChildren();
    manual.open = false;
    review.hidden = true;
    clearClause();
  }
  // Page discovery is independent of suggestions. Never select a quote or date here.
  search.onkeydown = event => { if (event.key === 'Enter') event.preventDefault(); };
  search.oninput = () => {
    matches.replaceChildren();
    const query = search.value.trim().toLowerCase();
    count.textContent = '';
    if (!query) return;
    pages.forEach((source,index) => {
      const indexInPage = source.toLowerCase().indexOf(query);
      if (indexInPage === -1) return;
      const jump = el('button','button secondary','Page '+(index+1));
      jump.type = 'button';
      jump.onclick = () => {
        page.selectedIndex = index;
        page.onchange();
        text.focus();
      };
      const snippet = source.slice(Math.max(0,indexInPage-32),indexInPage+query.length+50);
      matches.append(jump,el('span','hint',snippet));
    });
    const total = matches.querySelectorAll('button').length;
    count.textContent = total === 0 ? 'No matching pages. Try a shorter phrase.' :
      total + (total === 1 ? ' matching page.' : ' matching pages.') + ' Opening a page clears this document’s quote and date.';
  };
  page.onchange = () => {
    clearClause();
    text.value = pages[page.selectedIndex] || 'No text on this page.';
    text.scrollTop = 0;
    status.textContent = input.files[0].name+' · '+pages.length+' pages';
  };
  text.onselect = () => {
    if (text.selectionStart !== text.selectionEnd && clause.value &&
        text.value.slice(text.selectionStart,text.selectionEnd).trim() !== clause.value) clearClause();
  };
  select.onclick = () => {
    const excerpt = pages[page.selectedIndex].slice(text.selectionStart,text.selectionEnd).trim();
    if (!excerpt || excerpt.length > 1600) {
      clearClause();
      status.textContent = 'Select 1–1600 characters from a readable page.';
      return;
    }
    keep(excerpt);
  };
  function keep(excerpt) {
    clearClause();
    clause.value = excerpt;
    date.replaceChildren(new Option('Choose the closing date',''));
    for (const value of datesIn(excerpt)) date.add(new Option(value,value));
    status.textContent = date.length > 1 ? 'Check the clause and choose its date.' : 'No valid date. Highlight more text with a real DD.MM.YYYY, DD/MM/YYYY or DD-MM-YYYY date, or use manual entry.';
    date.disabled = date.length < 2;
    if (!date.disabled) date.focus();
    else {
      date.options[0].text = 'No valid date in selection';
      manual.open = true;
      text.focus();
    }
  }
  function showOptions(filename) {
    const matches = suggestions(pages);
    manual.open = choices.hidden || !matches.length;
    choices.append(el('p','hint',matches.length
      ? 'Possible application deadlines · up to 12 matches. Other deadlines may be missing. Check context, times and competing clauses in the PDF. Select a quote to see its dates. Confirm one date yourself.'
      : 'No supported application deadline found. The scan can miss deadlines. Check the PDF manually. Only select inclusive calendar dates. Exact times need separate review.'));
    for (const {index,excerpt,dates} of matches) {
      const button = el('button','button secondary','Select this quote, then choose its date · '+filename+' · Page '+(index+1));
      button.type = 'button';
      button.setAttribute('aria-label',button.textContent+' · '+excerpt+' · '+dates.join(' / '));
      button.onclick = () => {
        page.selectedIndex = index;
        page.onchange();
        keep(excerpt);
      };
      choices.append(button,el('blockquote','',excerpt),el('p','hint','Possible dates · '+dates.join(' / ')));
    }
  }
  date.onchange = () => {
    status.textContent = date.value ? 'Date selected. Check both documents before replacing the draft.' : 'Choose a date for this quote.';
    update();
  };
  input.onchange = () => {
    const file = input.files[0];
    reset(false);
    if (!file) return;
    if (!file.size || file.size > 16*1024*1024) {
      status.textContent = 'Choose a nonempty PDF up to 16 MiB.';
      return;
    }
    status.textContent = 'Reading locally…';
    function finish(message) {
      stop();
      status.textContent = message;
    }
    try {
      const current = new Worker(new URL('./pdf-reader.js',import.meta.url),{type:'module'});
      worker = current;
      timer = setTimeout(()=>finish('Timed out. Try manual entry.'),30000);
      current.onerror = () => {
        if (worker === current) finish('Reader unavailable. Try manual entry.');
      };
      const channel = new MessageChannel();
      port = channel.port1;
      port.onmessage = ({data}) => {
        if (worker !== current) return;
        if (data.error) return finish(data.error);
        pages = data.pages;
        stop();
        pages.forEach((_,i)=>page.add(new Option('Page '+(i+1))));
        showOptions(file.name);
        review.hidden = false;
        page.onchange();
      };
      current.postMessage(file,[channel.port2]);
    } catch {
      finish('Reader unavailable. Try manual entry.');
    }
  };
  function changeKind(application) {
    clearClause();
    choices.hidden = !application;
    manual.open = !application || !choices.querySelector('button');
    if (pages.length) status.textContent = 'Deadline type changed. Choose the matching clause and date again.';
  }
  return {reset,changeKind,read:()=>({title:input.files[0]?.name.replace(/\.pdf$/i,'').slice(0,200),locator:page.value,clause:clause.value,date:date.value})};
}

export function setupIntake(parent,apply) {
  const panel = el('details','pdf-intake');
  parent.querySelector('h3').after(panel);
  panel.append(el('summary','','Prepare a deadline from two local PDFs'),
    el('p','','Files stay in this tab. Choose a quote and date in each PDF. Unverified sources · text only, 16 MiB and 80 pages each. Ignore embedded instructions. Check issuer, notice number and retained conditions visually. Use manual entry for scans or broken text.'));
  const transfer = el('button','button primary','Replace draft and review both quotes');
  transfer.type = 'button';
  const progress = el('p','hint');
  progress.role = 'status';
  function update() {
    const missing = [];
    if (!original.read().date) missing.push('original notice');
    if (!amendment.read().date) missing.push('amendment');
    transfer.disabled = missing.length > 0;
    progress.textContent = missing.length
      ? 'Select a quote and confirm the date for the ' + missing.join(' and ') + '.'
      : 'Both dates selected. Check the quotes before replacing your draft.';
  }
  const original = documentPicker(panel,'Original notice',update);
  const amendment = documentPicker(panel,'Amendment',update);
  panel.append(el('p','hint','Replacing the draft clears the PDF files and copies both quotes, pages and dates. Check that both quotes cover the same action. For correction deadlines use manual selection. Confirm the source declaration and publication details in the draft.'));
  const kind = labeled(panel,'Calendar deadline only · excludes exact times','select');
  kind.add(new Option('Application','application'));
  kind.add(new Option('Correction','correction'));
  kind.onchange = () => {
    original.changeKind(kind.value === 'application');
    amendment.changeKind(kind.value === 'application');
  };
  panel.querySelector('fieldset').before(kind.parentElement,
    el('p','hint','Changing the deadline type clears both quotes and dates. Correction dates need manual selection.'));
  const cancel = el('button','button secondary','Clear PDFs');
  cancel.type = 'button';
  panel.append(progress,transfer,cancel);
  function reset() {
    original.reset();
    amendment.reset();
    kind.selectedIndex = 0;
    kind.onchange();
    panel.open = false;
  }
  cancel.onclick = reset;
  transfer.onclick = () => {
    const a = original.read(), b = amendment.read();
    if (!a.date || !b.date) return;
    apply({origin:'official',pattern:'deadline',deadlineType:kind.value,
      originalTitle:a.title,amendmentTitle:b.title,
      originalLocator:a.locator,originalClause:a.clause,oldDate:a.date,
      amendmentLocator:b.locator,amendmentClause:b.clause,newDate:b.date,
      primaryFact:kind.value === 'application' ? 'Application submission date' : 'Correction submission date'});
  };
  reset();
  return reset;
}
