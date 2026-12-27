export const byId = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export const sorted = values => [...values].sort(byId);
export const unique = values => sorted(new Set(values));
export const own = (object, key) => Object.hasOwn(object, key);
export const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}

export function validInstant(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+05:30$/.test(value) || !validDate(value.slice(0, 10))) return false;
  const [hour, minute, second] = value.slice(11, 19).split(':').map(Number);
  return hour < 24 && minute < 60 && second < 60;
}

export function addCalendarYears(date, years) {
  const year = Number(date.slice(0, 4)) + years;
  if (year < 1 || year > 9999) return null;
  const result = String(year).padStart(4, '0') + date.slice(4);
  return validDate(result) ? result : null;
}

export const earliestStart = start => start.precision === 'date' ? `${start.value}T00:00:00+05:30` : start.value;
export const canonicalWindows = intervals => [...intervals].sort((a, b) => byId(earliestStart(a.start), earliestStart(b.start)));

export function windowDecision(intervals, instant) {
  let uncertain;
  for (const window of intervals) {
    const {start,end} = window;
    if (instant < earliestStart(start) || instant > end) continue;
    if (start.precision === 'date' && instant.slice(0,10) === start.value && instant !== end) {
      uncertain = window;
      continue;
    }
    return {status:'met', basis:'insideWindow', window};
  }
  return uncertain ? {status:'unknown', basis:'openingTime', window:uncertain} : {status:'unmet', basis:'outsideWindows'};
}

export const windowStatus = (intervals, instant) => windowDecision(intervals, instant).status;

// Canonical comparison treats code sets as sets and windows as chronological lists.
export function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!isObject(value)) return value;
  const copy = {...value};
  if (copy.type === 'codes') copy.members = sorted(copy.members);
  if (copy.type === 'windows') copy.intervals = canonicalWindows(copy.intervals);
  return Object.fromEntries(sorted(Object.keys(copy)).map(key => [key, canonical(copy[key])]));
}
export const equal = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

export function deepFreeze(value) {
  // Reports share dependency and diagnostic objects across many rules.
  const seen = new WeakSet();
  function freeze(item) {
    if (item === null || typeof item !== 'object' || seen.has(item)) return;
    seen.add(item);
    for (const child of Object.values(item)) freeze(child);
    Object.freeze(item);
  }
  freeze(value);
  return value;
}
