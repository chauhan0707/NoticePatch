import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {evaluateCase} from '../src/core/index.js';
import {evaluateLatestWrite} from './latest-write.js';
import {rows} from './benchmark-oracle.js';

const git = args => execFileSync('git',args,{cwd:new URL('..',import.meta.url),encoding:'utf8'}).trim();
const categories = {
  C04:'dependency recalculation', C05:'dependency recalculation', C06:'dependency recalculation',
  C07:'dependency recalculation', C21:'dependency recalculation', C22:'dependency recalculation',
  C23:'dependency recalculation', X01:'dependency recalculation', X05:'dependency recalculation',
  X08:'dependency recalculation', X02:'conflict detection', X03:'stale version detection',
  X04:'old-value precondition detection', X06:'conflict detection', X07:'dependency cycle detection'
};
function resultFor(row, evaluate) {
  const report = evaluate(row.input,row.facts);
  if (!report.caseId) throw new Error(row.id + ': unexpected structural rejection ' + JSON.stringify(report.errors));
  const actual = row.observe(report);
  return {actual, pass:isDeepStrictEqual(actual,row.expected)};
}
const results = rows.map(row => ({
  id:row.id, family:row.family, expected:row.expected,
  engine:resultFor(row,evaluateCase), baseline:resultFor(row,evaluateLatestWrite),
  category:categories[row.id] ?? 'shared semantics'
}));
function summarize(items) {
  const metrics = key => {
    const passed = items.filter(row => row[key].pass).length;
    return {passed, failed:items.length-passed, accuracy:passed/items.length};
  };
  return {total:items.length, engine:metrics('engine'), baseline:metrics('baseline'),
    bothPass:items.filter(row => row.engine.pass && row.baseline.pass).map(row => row.id),
    bothFail:items.filter(row => !row.engine.pass && !row.baseline.pass).map(row => row.id),
    engineOnly:items.filter(row => row.engine.pass && !row.baseline.pass).map(row => row.id),
    baselineOnly:items.filter(row => !row.engine.pass && row.baseline.pass).map(row => row.id)};
}
const families = [...new Set(results.map(row => row.family))];
const hasGitMetadata = existsSync(new URL('../.git',import.meta.url));
const report = {
  schemaVersion:1, commit:hasGitMetadata ? git(['rev-parse','HEAD']) : null,
  dirty:hasGitMetadata ? git(['status','--porcelain']) !== '' : null,
  node:process.version, oracle:'docs/acceptance.md primary C01â€“C27, S01â€“S18, X01â€“X08',
  total:summarize(results),
  families:Object.fromEntries(families.map(family => [family,summarize(results.filter(row => row.family === family))])),
  failureCategories:Object.fromEntries(['engine','baseline'].map(key => [
    key, Object.fromEntries([...new Set(results.filter(row => !row[key].pass).map(row => row.category))]
      .map(category => [category,results.filter(row => !row[key].pass && row.category === category).map(row => row.id)]))
  ])),
  results
};
// Compare the live oracle and comparator with the independently source-reviewed
// historical report. Updating that report is a separate benchmark-methodology decision.
const frozen = JSON.parse(readFileSync(new URL('../benchmarks/results.json',import.meta.url),'utf8')).results;
const frozenIds = frozen.map(row => row.id);
const errors = [];
if (frozenIds.length !== 53 || new Set(frozenIds).size !== 53 ||
    !isDeepStrictEqual(results.map(row => row.id),frozenIds)) {
  errors.push('Primary row IDs differ from the 53 frozen rows.');
}
const frozenById = new Map(frozen.map(row => [row.id,row]));
for (const row of results) {
  const reference = frozenById.get(row.id);
  if (!reference || !isDeepStrictEqual(row.expected,reference.expected)) {
    errors.push(row.id + ': frozen expectation changed');
  }
  if (!reference || !isDeepStrictEqual(row.baseline,reference.baseline)) {
    errors.push(row.id + ': latest-write comparator differs from the historical observation');
  }
  if (!row.engine.pass) {
    errors.push(row.id + ': expected ' + JSON.stringify(row.expected) +
      '; observed ' + JSON.stringify(row.engine.actual));
  }
}
const output = JSON.stringify(report,null,2) + '\n';
if (process.argv[2]) writeFileSync(process.argv[2],output);
process.stdout.write(output);
for (const error of errors) console.error(error);
if (errors.length) process.exitCode = 1;
