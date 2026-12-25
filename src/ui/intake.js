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
  const page = labeled(review,'Page','select');
  const text = labeled(review,'Extracted text · select a clause here','textarea');
  text.readOnly = true;
  text.rows = 6;
  const select = el('button','button secondary','Keep selected text');
  select.type = 'button';
  review.append(select);
  const clause = labeled(review,'Selected evidence','textarea');
  clause.readOnly = true;
  const date = labeled(review,'Inclusive closing date · check against PDF','select');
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
    date.replaceChildren();
    update();
  }
  function reset(clearFile = true) {
    stop();
    if (clearFile) input.value = '';
    text.value = status.textContent = '';
    pages = [];
    page.replaceChildren();
    review.hidden = true;
    clearClause();
  }
  page.onchange = () => {
    clearClause();
    text.value = pages[page.selectedIndex] || 'No text on this page.';
    text.scrollTop = 0;
  };
  text.onselect = () => {
    if (text.selectionStart !== text.selectionEnd && clause.value &&
        text.value.slice(text.selectionStart,text.selectionEnd).trim() !== clause.value) clearClause();
  };
  select.onclick = () => {
    clearClause();
    const excerpt = pages[page.selectedIndex].slice(text.selectionStart,text.selectionEnd).trim();
    if (!excerpt || excerpt.length > 1600) {
      status.textContent = 'Select 1–1600 characters from a readable page.';
      return;
    }
    clause.value = excerpt;
    date.add(new Option('Choose a date',''));
    for (const value of datesIn(excerpt)) date.add(new Option(value,value));
    status.textContent = date.length > 1 ? 'Check the clause and choose its date.' : 'Include a DD.MM.YYYY date or enter manually.';
    date.focus();
  };
  date.onchange = update;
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
        finish(file.name+' · '+pages.length+' pages');
        pages.forEach((_,i)=>page.add(new Option('Page '+(i+1))));
        review.hidden = false;
        page.onchange();
      };
      current.postMessage(file,[channel.port2]);
    } catch {
      finish('Reader unavailable. Try manual entry.');
    }
  };
  return {reset,read:()=>({locator:page.value,clause:clause.value,date:date.value})};
}

export function setupIntake(parent,apply) {
  const panel = el('details','pdf-intake');
  parent.querySelector('h3').after(panel);
  panel.append(el('summary','','Prepare a deadline from two local PDFs'),
    el('p','','Unverified sources · text only, 16 MiB and 80 pages each. Ignore embedded instructions. Check issuer, notice number and retained conditions visually. Use manual entry for scans or broken text.'));
  const transfer = el('button','button primary','Replace draft with selected evidence');
  transfer.type = 'button';
  function update() {
    transfer.disabled = !original.read().date || !amendment.read().date;
  }
  const original = documentPicker(panel,'Original notice',update);
  const amendment = documentPicker(panel,'Amendment',update);
  const kind = labeled(panel,'Calendar deadline only · excludes exact times','select');
  kind.add(new Option('Application','application'));
  kind.add(new Option('Correction','correction'));
  const cancel = el('button','button secondary','Clear PDFs');
  cancel.type = 'button';
  panel.append(transfer,cancel);
  function reset() {
    original.reset();
    amendment.reset();
    kind.selectedIndex = 0;
    panel.open = false;
  }
  cancel.onclick = reset;
  transfer.onclick = () => {
    const a = original.read(), b = amendment.read();
    apply({origin:'official',pattern:'deadline',deadlineType:kind.value,
      originalLocator:a.locator,originalClause:a.clause,oldDate:a.date,
      amendmentLocator:b.locator,amendmentClause:b.clause,newDate:b.date,
      primaryFact:kind.value === 'application' ? 'Application submission date' : 'Correction submission date'});
  };
  reset();
  return reset;
}
