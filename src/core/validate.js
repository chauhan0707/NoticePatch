import {byId, canonical, canonicalWindows, deepFreeze, earliestStart, isObject, own, validDate, validInstant} from './values.js';

const ID = /^[A-Za-z][A-Za-z0-9._-]{0,63}$/;
const forbidden = new Set(['__proto__', 'prototype', 'constructor']);
const kinds = ['date', 'instant', 'windows', 'codeSet'];
const factKinds = ['date', 'instant', 'code', 'statusHistory'];
const operators = {dateOnOrBefore: ['date', 'date'], instantOnOrBefore: ['instant', 'instant'], instantInWindows: ['windows', 'instant'], statusAt: ['date', 'statusHistory'], codeInSet: ['codeSet', 'code']};
const sizeLimit = 1024 * 1024;

class Invalid extends Error {
  constructor(code, path, message) { super(message); this.diagnostic = {code, path, message}; }
}
function requireThat(condition, path, message, code = 'INVALID_SCHEMA') {
  if (!condition) throw new Invalid(code, path, message);
}
const resultError = error => ({case: null, errors: [error instanceof Invalid ? error.diagnostic : {code: 'INVALID_JSON', path: '$', message: 'Invalid JSON or unsupported data.'}]});

// JSON.parse alone accepts duplicate properties. Scan the grammar first, checking
// decoded keys and nesting, then let JSON.parse construct the plain data.
function scanJSON(text) {
  const token = /\s*("(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|[-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\],:])/y;
  let pos = 0, current;
  function next() {
    if (/^\s*$/.test(text.slice(pos))) { current = undefined; pos = text.length; return; }
    token.lastIndex = pos;
    const match = token.exec(text);
    requireThat(match, '$', 'Invalid JSON token.', 'INVALID_JSON');
    current = match[1]; pos = token.lastIndex;
  }
  function take(expected) { requireThat(current === expected, '$', `Expected ${expected}.`, 'INVALID_JSON'); next(); }
  function value(depth) {
    requireThat(depth <= 32, '$', 'Nesting exceeds 32.', 'LIMIT_EXCEEDED');
    if (current === '{') {
      next(); const keys = new Set();
      if (current !== '}') {
        for (;;) {
          requireThat(current?.startsWith('"'), '$', 'Expected object key.', 'INVALID_JSON');
          const key = JSON.parse(current);
          requireThat(!forbidden.has(key), '$', `Forbidden property ${key}.`, 'UNSAFE_KEY');
          requireThat(!keys.has(key), '$', `Duplicate property ${key}.`, 'DUPLICATE_KEY'); keys.add(key);
          next(); take(':'); value(depth + 1);
          if (current !== ',') break; next();
        }
      }
      take('}');
    } else if (current === '[') {
      next(); if (current !== ']') { for (;;) { value(depth + 1); if (current !== ',') break; next(); } } take(']');
    } else {
      requireThat(current !== undefined && !['}', ']', ':', ','].includes(current), '$', 'Expected JSON value.', 'INVALID_JSON'); next();
    }
  }
  next(); value(0); requireThat(current === undefined, '$', 'Trailing JSON.', 'INVALID_JSON');
}

function shape(value, path, required, optional = []) {
  requireThat(isObject(value), path, 'Expected object.');
  for (const key of Object.keys(value)) requireThat(!forbidden.has(key) && [...required, ...optional].includes(key), `${path}.${key}`, 'Unsupported property.');
  for (const key of required) requireThat(own(value, key), `${path}.${key}`, 'Required property missing.');
}
function string(value, path, max = 2000) { requireThat(typeof value === 'string' && value.trim().length > 0 && value.length <= max, path, 'Expected nonempty bounded string.'); }
function id(value, path) { requireThat(typeof value === 'string' && ID.test(value) && !forbidden.has(value), path, 'Invalid identifier.'); }
function date(value, path) { requireThat(validDate(value), path, 'Expected valid Gregorian date.', 'INVALID_DATE'); }
function instant(value, path) { requireThat(validInstant(value), path, 'Expected valid IST instant (+05:30).', 'INVALID_INSTANT'); }
function enumeration(value, choices, path) { requireThat(choices.includes(value), path, 'Unsupported value.'); }
function array(value, path, max = 256, min = 0) { requireThat(Array.isArray(value) && value.length >= min && value.length <= max, path, `Expected array of ${min}–${max} items.`); }
function ids(values, path, min = 0) { array(values, path, 256, min); values.forEach((v, i) => id(v, `${path}[${i}]`)); requireThat(new Set(values).size === values.length, path, 'Duplicate identifier.', 'DUPLICATE_ID'); }
function entities(values, path, max, validate, min = 0) {
  array(values, path, max, min); const map = new Map();
  values.forEach((value, i) => { const p = `${path}[${i}]`; validate(value, p); id(value.id, `${p}.id`); requireThat(!map.has(value.id), `${p}.id`, 'Duplicate identifier.', 'DUPLICATE_ID'); map.set(value.id, value); });
  return map;
}
function reference(map, key, path) { requireThat(map.has(key), path, `Missing reference ${key}.`, 'MISSING_REFERENCE'); return map.get(key); }
function codes(values, path, min = 0) { array(values, path, 256, min); values.forEach((v, i) => string(v, `${path}[${i}]`, 64)); requireThat(new Set(values).size === values.length, path, 'Duplicate code.'); }
function url(value, path) {
  string(value, path); let parsed;
  try { parsed = new URL(value); } catch { throw new Invalid('UNSAFE_URL', path, 'Invalid source URL.'); }
  requireThat(parsed.protocol === 'https:' && !parsed.username && !parsed.password && /^https:\/\//i.test(value), path, 'Only credential-free HTTPS URLs are supported.', 'UNSAFE_URL');
}

function valueContract(value, rule, path) {
  requireThat(isObject(value), path, 'Expected tagged rule value.');
  if (value.type === 'unknown') { shape(value, path, ['type', 'reason']); string(value.reason, `${path}.reason`); return; }
  if (value.type === 'literal') {
    shape(value, path, ['type', 'value']); enumeration(rule.kind, ['date', 'instant'], path);
    (rule.kind === 'date' ? date : instant)(value.value, `${path}.value`); return;
  }
  if (['ref', 'latestWindowEndDate', 'addCalendarYears'].includes(value.type)) {
    enumeration(rule.kind, ['date'], path); shape(value, path, value.type === 'addCalendarYears' ? ['type', 'ruleId', 'years'] : ['type', 'ruleId']); id(value.ruleId, `${path}.ruleId`);
    if (value.type === 'addCalendarYears') requireThat(Number.isInteger(value.years) && Math.abs(value.years) <= 100, `${path}.years`, 'Invalid year offset.'); return;
  }
  if (value.type === 'codes') {
    enumeration(rule.kind, ['codeSet'], path); shape(value, path, ['type', 'members']); codes(value.members, `${path}.members`);
    requireThat(value.members.every(code => rule.domain.includes(code)), path, 'Code outside rule domain.'); return;
  }
  enumeration(value.type, ['windows'], path); enumeration(rule.kind, ['windows'], path); shape(value, path, ['type', 'intervals']); array(value.intervals, `${path}.intervals`, 128, 1);
  value.intervals.forEach((interval, i) => { const p = `${path}.intervals[${i}]`; shape(interval, p, ['start', 'end']); shape(interval.start, `${p}.start`, ['precision', 'value']); enumeration(interval.start.precision, ['date', 'instant'], `${p}.start.precision`); (interval.start.precision === 'date' ? date : instant)(interval.start.value, `${p}.start.value`); instant(interval.end, `${p}.end`); requireThat(earliestStart(interval.start) <= interval.end, p, 'Reversed window.', 'INVALID_WINDOW'); });
  const intervals = canonicalWindows(value.intervals);
  for (let i = 1; i < intervals.length; i++) requireThat(intervals[i - 1].end < earliestStart(intervals[i].start), path, 'Potentially overlapping inclusive windows.', 'INVALID_WINDOW');
}

export function amendmentOrder(amendments, documents) {
  const remaining = new Map(amendments.map(a => [a.id, a])); const order = [], ancestors = new Map();
  while (remaining.size) {
    const ready = [...remaining.values()].filter(a => a.after.every(id => ancestors.has(id))).sort((a,b) => byId(documents.get(a.documentId).publishedOn, documents.get(b.documentId).publishedOn) || byId(a.id,b.id));
    requireThat(ready.length > 0, '$.amendments', 'Amendment predecessor cycle.', 'AMENDMENT_CYCLE');
    const a = ready[0]; ancestors.set(a.id, new Set(a.after.flatMap(id => [id, ...ancestors.get(id)]))); remaining.delete(a.id); order.push(a);
  }
  return {order, ancestors};
}

function validateCaseData(c) {
  shape(c, '$', ['schemaVersion','id','title','scope','asOf','timeZone','documents','evidence','original','amendments','factDefinitions','checks']);
  requireThat(c.schemaVersion === 1, '$.schemaVersion', 'Unsupported schema version.', 'UNSUPPORTED_VERSION'); id(c.id, '$.id'); string(c.title,'$.title'); string(c.scope,'$.scope'); date(c.asOf,'$.asOf'); enumeration(c.timeZone,['Asia/Kolkata'],'$.timeZone');
  const documents = entities(c.documents, '$.documents', 128, (d, p) => {
    shape(d, p, ['id', 'title', 'publishedOn', 'origin'], ['url', 'description']);
    string(d.title, `${p}.title`);
    date(d.publishedOn, `${p}.publishedOn`);
    requireThat(d.publishedOn <= c.asOf, p, 'Document after as-of date.');
    enumeration(d.origin, ['official', 'synthetic'], `${p}.origin`);
    if (d.origin === 'official' || own(d, 'url')) url(d.url, `${p}.url`);
    if (own(d, 'description')) string(d.description, `${p}.description`);
  }, 1);
  const evidence = entities(c.evidence, '$.evidence', 256, (e, p) => {
    shape(e, p, ['id', 'documentId', 'locator', 'statement', 'representation']);
    const d = reference(documents, e.documentId, `${p}.documentId`);
    string(e.locator, `${p}.locator`);
    string(e.statement, `${p}.statement`);
    enumeration(e.representation, [d.origin === 'synthetic' ? 'synthetic' : 'manual-normalization'], `${p}.representation`);
  }, 1);
  function evidenceRefs(refs, p, documentId) {
    ids(refs, p, 1);
    refs.forEach(key => reference(evidence, key, p));
    if (documentId) requireThat(refs.some(key => evidence.get(key).documentId === documentId), p, 'Missing amendment document evidence.');
  }
  shape(c.original, '$.original', ['documentId', 'rules']);
  const originalDocument = reference(documents, c.original.documentId, '$.original.documentId');
  const rules = entities(c.original.rules, '$.original.rules', 128, (r, p) => {
    shape(r, p, ['id', 'label', 'kind', 'value', 'evidenceIds'], ['domain']);
    string(r.label, `${p}.label`);
    enumeration(r.kind, kinds, `${p}.kind`);
    if (r.kind === 'codeSet') codes(r.domain, `${p}.domain`, 1);
    else requireThat(!own(r, 'domain'), p, 'Domain only valid for codeSet.');
    valueContract(r.value, r, `${p}.value`);
    evidenceRefs(r.evidenceIds, `${p}.evidenceIds`);
  }, 1);
  function dependency(value, p) {
    if (!own(value, 'ruleId')) return;
    const target = reference(rules, value.ruleId, `${p}.ruleId`);
    const expectedKind = value.type === 'latestWindowEndDate' ? 'windows' : 'date';
    requireThat(target.kind === expectedKind, p, 'Incompatible dependency kind.', 'WRONG_KIND');
  }
  for (const r of rules.values()) dependency(r.value, `$.original.rules.${r.id}.value`);
  let changeCount = 0;
  const amendments = entities(c.amendments, '$.amendments', 64, (a, p) => {
    shape(a, p, ['id', 'documentId', 'after', 'changes', 'summary']);
    requireThat(a.id !== 'original', `${p}.id`, 'Reserved version prefix.');
    const d = reference(documents, a.documentId, `${p}.documentId`);
    requireThat(d.publishedOn >= originalDocument.publishedOn, p, 'Amendment before original.');
    ids(a.after, `${p}.after`);
    string(a.summary, `${p}.summary`);
    array(a.changes, `${p}.changes`, 256, 1);
    changeCount += a.changes.length;
    const targets = new Set();
    a.changes.forEach((ch, i) => {
      const cp = `${p}.changes[${i}]`;
      shape(ch, cp, ['ruleId', 'expectedVersion', 'before', 'after', 'evidenceIds']);
      const r = reference(rules, ch.ruleId, `${cp}.ruleId`);
      requireThat(!targets.has(ch.ruleId), cp, 'Duplicate rule change.', 'DUPLICATE_TARGET');
      targets.add(ch.ruleId);
      const parts = typeof ch.expectedVersion === 'string' ? ch.expectedVersion.split(':') : [];
      requireThat(parts.length === 2 && parts.every(part => ID.test(part)), `${cp}.expectedVersion`, 'Invalid version token.');
      for (const field of ['before', 'after']) {
        valueContract(ch[field], r, `${cp}.${field}`);
        dependency(ch[field], `${cp}.${field}`);
      }
      evidenceRefs(ch.evidenceIds, `${cp}.evidenceIds`, a.documentId);
    });
  });
  requireThat(changeCount <= 256, '$.amendments', 'Too many changes.', 'LIMIT_EXCEEDED');
  for (const a of amendments.values()) for (const predecessor of a.after) {
    const path = `$.amendments.${a.id}.after`;
    const p = reference(amendments, predecessor, path);
    requireThat(documents.get(p.documentId).publishedOn <= documents.get(a.documentId).publishedOn, path, 'Predecessor published later.');
  }
  amendmentOrder(c.amendments,documents);
  const facts = entities(c.factDefinitions, '$.factDefinitions', 128, (f, p) => {
    shape(f, p, ['id', 'label', 'kind'], ['options', 'description']);
    string(f.label, `${p}.label`);
    enumeration(f.kind, factKinds, `${p}.kind`);
    if (f.kind === 'code') codes(f.options, `${p}.options`, 1);
    else requireThat(!own(f, 'options'), p, 'Options only valid for code.');
    if (own(f, 'description')) string(f.description, `${p}.description`);
  });
  entities(c.checks, '$.checks', 128, (check, p) => {
    shape(check, p, ['id', 'label', 'ruleId', 'factId', 'operator', 'evidenceIds'], ['appliesWhen']);
    string(check.label, `${p}.label`);
    const r = reference(rules, check.ruleId, `${p}.ruleId`);
    const f = reference(facts, check.factId, `${p}.factId`);
    requireThat(typeof check.operator === 'string' && own(operators, check.operator) && operators[check.operator][0] === r.kind && operators[check.operator][1] === f.kind, p, 'Incompatible check operator or kinds.', 'WRONG_KIND');
    evidenceRefs(check.evidenceIds, `${p}.evidenceIds`);
    if (own(check, 'appliesWhen')) {
      array(check.appliesWhen, `${p}.appliesWhen`, 128);
      const seen = new Set();
      for (const condition of check.appliesWhen) {
        shape(condition, `${p}.appliesWhen`, ['factId', 'equals']);
        const def = reference(facts, condition.factId, `${p}.appliesWhen`);
        requireThat(def.kind === 'code' && def.options.includes(condition.equals) && !seen.has(condition.factId), p, 'Invalid or duplicate applicability condition.');
        seen.add(condition.factId);
      }
    }
  });
  return deepFreeze(canonical(c));
}

export function parseCase(text) {
  try { requireThat(typeof text==='string' && new TextEncoder().encode(text).length<=sizeLimit,'$','Expected JSON text of at most 1 MiB.','LIMIT_EXCEEDED'); scanJSON(text); return {case:validateCaseData(JSON.parse(text)),errors:[]}; } catch(error) {return resultError(error);}
}

// For ordinary JS callers, copy through a bounded, JSON-only walk without invoking getters or toJSON.
// A JSON node costs at least one byte, so the shared byte limit also bounds the walk.
export function validateCase(input) {
  const visited=new Set(); let nodes=0;
  function copy(value,depth,path){
    requireThat(depth<=32 && ++nodes<=sizeLimit,path,'Data limit exceeded.','LIMIT_EXCEEDED');
    if(value===null||typeof value==='boolean'||typeof value==='string'||typeof value==='number'&&Number.isFinite(value)) return value;
    requireThat(Array.isArray(value)||isObject(value),path,'Expected plain JSON data.'); requireThat(!visited.has(value),path,'Circular object.'); visited.add(value);
    const output=Array.isArray(value)?[]:Object.create(null); const keys=Object.keys(value);
    requireThat(!Array.isArray(value)||keys.length===value.length&&keys.every((key,i)=>key===String(i)),path,'Expected dense JSON array.');
    for(const key of keys){requireThat(!forbidden.has(key),path,'Unsafe property.','UNSAFE_KEY'); const descriptor=Object.getOwnPropertyDescriptor(value,key); requireThat(own(descriptor,'value'),path,'Accessors are unsupported.'); output[key]=copy(descriptor.value,depth+1,`${path}.${key}`);} visited.delete(value); return output;
  }
  try {return parseCase(JSON.stringify(copy(input,0,'$')));} catch(error){return resultError(error);}
}

export function validateFacts(c, input) {
  const facts = Object.create(null), errors = [];
  if (!isObject(input)) return {facts, errors:[{code:'INVALID_FACTS', path:'$.facts', message:'Expected candidate fact object.'}]};
  const definitions = new Map(c.factDefinitions.map(f => [f.id, f]));
  function field(object, key, path) {
    const descriptor = Object.getOwnPropertyDescriptor(object, key);
    requireThat(descriptor && own(descriptor, 'value'), path, 'Expected own data property.');
    return descriptor.value;
  }
  function statusHistory(value, path) {
    array(value, path, 128);
    const intervals = [];
    for (let i = 0; i < value.length; i++) {
      const p = `${path}[${i}]`;
      const interval = field(value, String(i), p);
      shape(interval, p, ['from', 'through', 'status']);
      const from = field(interval, 'from', `${p}.from`);
      const through = field(interval, 'through', `${p}.through`);
      const status = field(interval, 'status', `${p}.status`);
      date(from, `${p}.from`);
      date(through, `${p}.through`);
      enumeration(status, ['met', 'unmet'], `${p}.status`);
      requireThat(from <= through, p, 'Reversed status interval.', 'REVERSED_PERIOD');
      intervals.push({from, through, status, index:i});
    }
    intervals.sort((a, b) => byId(a.from, b.from));
    for (let i = 1; i < intervals.length; i++) {
      const previous = intervals[i-1], current = intervals[i];
      if (previous.through >= current.from) {
        const error = new Invalid('OVERLAPPING_PERIODS',path,'Overlapping status intervals.');
        error.diagnostic.periods = [previous.index,current.index];
        throw error;
      }
    }
    return intervals.map(({from,through,status}) => ({from,through,status}));
  }
  for (const key of Object.keys(input).sort(byId)) {
    const path = `$.facts.${key}`;
    try {
      const f = reference(definitions, key, path);
      const value = field(input, key, path);
      if (value == null) continue;
      if (f.kind === 'date') date(value, path);
      else if (f.kind === 'instant') instant(value, path);
      else if (f.kind === 'code') enumeration(value, f.options, path);
      facts[key] = f.kind === 'statusHistory' ? statusHistory(value, path) : value;
    } catch (error) {
      errors.push(error instanceof Invalid ? error.diagnostic : {code:'INVALID_FACT', path, message:'Invalid candidate fact.'});
    }
  }
  return {facts,errors};
}
