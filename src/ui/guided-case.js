import {parseCase} from '../core/index.js';

// Translate a deliberately bounded, manually entered form into the existing v1 contract.
// Fixed IDs are local to the case; no user text is used as an object key.
export function buildGuidedCase(fields) {
  const read = key => Object.hasOwn(fields,key) && typeof fields[key] === 'string' ? fields[key].trim() : '';
  if (!['synthetic','official'].includes(read('origin')))
    return {case:null,errors:[{path:'Source type',message:'Choose fictional or declared official sources.'}]};
  const synthetic = read('origin') === 'synthetic';
  const representation = synthetic ? 'synthetic' : 'manual-normalization';
  const documents = ['original', 'amendment'].map(id => {
    const document = {id, title:read(id + 'Title'), publishedOn:read(id + 'Date'),
      origin:synthetic ? 'synthetic' : 'official'};
    if (read(id + 'Url') || !synthetic) document.url = read(id + 'Url');
    return document;
  });
  const evidence = [], rules = [], factDefinitions = [], checks = [];
  function cite(id, documentId, prefix) {
    evidence.push({id, documentId, locator:read(prefix + 'Locator'),
      statement:read(prefix + 'Clause'), representation});
    return id;
  }
  function addRule(id, label, kind, value, evidenceId, factLabel, operator, options) {
    rules.push({id,label,kind,value,evidenceIds:[evidenceId],...(options ? {domain:options} : {})});
    const fact = {id,label:factLabel,kind:options ? 'code' : 'date'};
    if (options) fact.options = options;
    else fact.description = 'Calendar date only. Met when on or before the cutoff, including the cutoff day. Exact times, opening dates and status on a date are outside this check.';
    factDefinitions.push(fact);
    checks.push({id,label:kind === 'date' ? label + ' (calendar date only)' : label,ruleId:id,factId:id,operator,evidenceIds:[evidenceId]});
  }
  const originalEvidence = cite('original-value','original','original');
  const amendedEvidence = cite('revised-value','amendment','amendment');
  const literal = value => ({type:'literal',value});
  const list = value => value.split(',').map(code => code.trim());
  const codes = key => read(key) === '-' ? [] : list(read(key));
  let scope, before, after;
  if (read('pattern') === 'deadline') {
    if (!['application','correction'].includes(read('deadlineType')) || !['yes','no'].includes(read('dependent')) || !['yes','no'].includes(read('fixed')))
      return {case:null,errors:[{path:'Date conditions',message:'Choose a valid deadline type and date conditions.'}]};
    const label = read('deadlineType') === 'correction' ? 'Correction deadline' : 'Application deadline';
    before = literal(read('oldDate'));
    after = literal(read('newDate'));
    addRule('primary',label,'date',before,originalEvidence,read('primaryFact'),'dateOnOrBefore');
    if (read('dependent') === 'yes') {
      const id = cite('dependent-clause','original','dependent');
      addRule('dependent',read('dependentLabel'),'date',{type:'ref',ruleId:'primary'},id,read('dependentFact'),'dateOnOrBefore');
    }
    if (read('fixed') === 'yes') {
      const id = cite('fixed-clause','original','fixed');
      addRule('fixed',read('fixedLabel'),'date',literal(read('fixedDate')),id,read('fixedFact'),'dateOnOrBefore');
    }
    scope = 'Calendar-date cutoff criteria only. Each candidate date must be on or before its cutoff, including the cutoff day. Exact times, opening dates, minimum dates and status on a date are outside scope.';
  } else if (read('pattern') === 'suitability') {
    if (!read('post') || !read('group')) return {case:null,errors:[{path:'Post and category group',message:'Enter both the post and the category group.'}]};
    before = {type:'codes',members:codes('oldCodes')};
    after = {type:'codes',members:codes('newCodes')};
    const domain = list(read('domain'));
    if (domain.includes('-')) return {case:null,errors:[{path:'Supported category codes',message:'The hyphen is reserved for an explicitly empty list.'}]};
    addRule('primary',read('post') + ' / ' + read('group') + ' suitability','codeSet',before,originalEvidence,read('primaryFact'),'codeInSet',domain);
    factDefinitions.unshift({id:'post',label:'Post being considered',kind:'code',options:[read('post')]},
      {id:'group',label:'Category group being considered',kind:'code',options:[read('group')]});
    checks[0].appliesWhen = [{factId:'post',equals:read('post')},{factId:'group',equals:read('group')}];
    scope = 'Suitability limited to the listed codes for post ' + read('post') + ' and group ' + read('group') + '. Other posts, groups, codes and criteria are outside scope.';
  } else {
    return {case:null,errors:[{path:'Rule pattern',message:'Choose a supported pattern.'}]};
  }
  const change = {ruleId:'primary',expectedVersion:'original:primary',before,after,evidenceIds:[amendedEvidence]};
  const caseData = {
    schemaVersion:1,id:'guided-case',title:read('title'),
    scope:(synthetic ? 'Fictional user-prepared case. ' : 'User-prepared case; source claims are declared and unverified. ') + scope +
      (read('notes') ? ' Notes: ' + read('notes') : ''),
    asOf:read('amendmentDate'),timeZone:'Asia/Kolkata',documents,evidence,
    original:{documentId:'original',rules},
    amendments:[{id:'revision',documentId:'amendment',after:[],summary:'User-entered revision of ' + rules[0].label + '.',changes:[change]}],
    factDefinitions,checks
  };
  return parseCase(JSON.stringify(caseData));
}
