import {el} from './render.js';

function labelFor(text, id) {
  const label = el('label', 'field-label', text);
  label.htmlFor = id;
  return label;
}

function selectOption(value, label) {
  const option = el('option', '', label);
  option.value = value;
  return option;
}

function control(definition, value, update, bundled) {
  const id = 'fact-' + definition.id;
  let input;
  if (definition.kind === 'code') {
    input = el('select');
    input.append(selectOption('', 'Unknown / not supplied'), ...definition.options.map(code => selectOption(code, code)));
    input.value = value ?? '';
  } else {
    input = el('input');
    input.type = definition.kind === 'instant' ? 'datetime-local' : 'date';
    input.min = definition.kind === 'instant' ? '0001-01-01T00:00:00' : '0001-01-01';
    input.max = definition.kind === 'instant' ? '9999-12-31T23:59:59' : '9999-12-31';
    if (definition.kind === 'instant') input.step = '1';
    input.value = value?.replace('+05:30', '') ?? '';
  }
  input.id = id;
  function readValue() {
    let next = input.value;
    if (next && definition.kind === 'instant') {
      if (next.length === 16) next += ':00';
      next += '+05:30';
    }
    update(next || null);
  }
  input.addEventListener('change',readValue);
  if (definition.kind !== 'code') input.addEventListener('input',readValue);
  const wrapper = el('div', 'field');
  const questions = new Map([
    ['Application attempt', 'When did you try to apply?'],
    ['Fee payment attempt', 'When did you try to pay the fee?'],
    ['Correction attempt', 'When did you try to correct the form?'],
    ['Relevant qualification completion', 'When did you complete the qualification?'],
    ['Claimed category', 'Which category did you claim?'],
    ['Post code', 'Which post code are you checking?'],
    ['Suitability group', 'Which group is listed for you?'],
    ['Suitability code', 'Which suitability code are you checking?']
  ]);
  wrapper.append(labelFor((bundled && questions.get(definition.label)) || definition.label, id), input);
  if (definition.kind === 'instant') {
    const zone = el('p', 'hint', 'India Standard Time (IST)');
    zone.id = id + ':zone';
    input.setAttribute('aria-describedby', zone.id);
    wrapper.append(zone);
  }
  if (definition.description) {
    const description = el('p','hint',definition.description);
    description.id = id + ':description';
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), description.id].filter(Boolean).join(' '));
    wrapper.append(description);
  }
  return wrapper;
}

function statusControl(definition, value, update) {
  const wrapper = el('fieldset', 'status-history');
  wrapper.append(el('legend', 'field-label', definition.label),
    el('p', 'hint', definition.description ?? 'Enter known inclusive date periods with the applicable status. Gaps stay unknown.'));
  const periods = (value ?? []).map(period => ({...period}));
  const list = el('div');
  const add = el('button', 'button secondary', '+ Add period');
  add.type = 'button';
  const notify = () => update(periods.length ? periods.map(period => ({...period})) : null);
  function render() {
    const error = list.querySelector('.field-error');
    if (error) wrapper.append(error);
    list.replaceChildren();
    periods.forEach((period, index) => {
      const row = el('div', 'status-period');
      row.append(el('strong','','Period ' + (index+1)));
      for (const [field, name] of [['from','From'],['through','Through'],['status','Status']]) {
        const id = 'fact-' + definition.id + ':' + index + ':' + field;
        const input = el(field === 'status' ? 'select' : 'input');
        input.id = id;
        if (field === 'status') input.append(selectOption('','Choose status'), selectOption('met','Met'), selectOption('unmet','Unmet'));
        else {
          input.type = 'date';
          input.min = '0001-01-01';
          input.max = '9999-12-31';
        }
        input.value = period[field];
        const changed = () => { period[field] = input.value; notify(); };
        input.addEventListener('change',changed);
        if (field !== 'status') input.addEventListener('input',changed);
        row.append(labelFor(name, id), input);
      }
      const remove = el('button', 'button secondary', 'Remove period');
      remove.type = 'button';
      remove.addEventListener('click', () => { periods.splice(index, 1); render(); notify(); add.focus(); });
      row.append(remove);
      list.append(row);
    });
    add.disabled = periods.length >= 128;
  }
  add.addEventListener('click', () => {
    periods.push({from:'',through:'',status:''});
    render(); notify();
    list.querySelectorAll('.status-period')[periods.length-1].querySelector('input').focus();
  });
  wrapper.append(list, add);
  render();
  return wrapper;
}

export function renderFacts(container, definitions, facts, update, bundled) {
  container.replaceChildren();
  definitions.forEach((definition) => {
    const change = value => update(definition.id, value);
    const field = definition.kind === 'statusHistory'
      ? statusControl(definition, facts[definition.id], change)
      : control(definition, facts[definition.id], change, bundled);
    field.dataset.fact = definition.id;
    const error = el('p','field-error');
    error.id = 'fact-'+definition.id+':error';
    error.role = 'status';
    field.append(error);
    container.append(field);
  });

  if (!definitions.length) container.append(el('p', 'hint', 'This case declares no candidate facts.'));
}

export function renderFactErrors(container, errors) {
  for (const field of container.querySelectorAll('[data-fact]')) {
    const path = '$.facts.'+field.dataset.fact;
    const error = errors.find(e => e.path === path || e.path.startsWith(path+'['));
    const message = field.querySelector('.field-error');
    const rows = field.querySelectorAll('.status-period');
    const invalid = new Set();
    let text = '';
    if (error) {
      const match = error.path.slice(path.length).match(/^\[(\d+)\](?:\.(\w+))?$/);
      if (error.code === 'OVERLAPPING_PERIODS') {
        const [a,b] = error.periods;
        text = 'Periods '+(a+1)+' and '+(b+1)+' overlap. Both end dates count. Start the later period after the earlier one ends.';
        invalid.add(rows[a].querySelectorAll('input')[1]);
        invalid.add(rows[b].querySelector('input'));
      } else if (match) {
        const index = Number(match[1]), key = match[2];
        const hint = {from:'Enter a start date.',through:'Enter an end date.',status:'Choose Met or Unmet.'};
        text = 'Period '+(index+1)+' · '+(hint[key] ?? 'The end date must be on or after the start date.');
        for (const control of rows[index].querySelectorAll('input,select')) {
          if (key ? control.id.endsWith(':'+key) : control.type === 'date') invalid.add(control);
        }
      } else {
        text = 'Check the value for this field.';
        invalid.add(field.querySelector('input,select'));
      }
    }
    const affected = [...invalid][0]?.closest('.status-period');
    if (affected && affected.nextElementSibling !== message) affected.after(message);
    if (message.textContent !== text) message.textContent = text;
    for (const input of field.querySelectorAll('input,select')) {
      const ids = (input.getAttribute('aria-describedby') || '').split(' ').filter(id => id && id !== message.id);
      if (invalid.has(input)) {
        input.setAttribute('aria-invalid','true');
        ids.push(message.id);
      } else input.removeAttribute('aria-invalid');
      if (ids.length) input.setAttribute('aria-describedby',ids.join(' '));
      else input.removeAttribute('aria-describedby');
    }
  }
}
