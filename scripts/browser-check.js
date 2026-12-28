import http from 'node:http';
import {spawn} from 'node:child_process';
import {readFile, writeFile, mkdir, mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {evaluateCase} from '../src/core/index.js';
import {valueLines} from '../src/ui/render.js';

const repo = fileURLToPath(new URL('..',import.meta.url));
const [browserPath, artifactPath, deployedUrl] = process.argv.slice(2);
const deployed = deployedUrl ? new URL(deployedUrl) : null;
if (deployed && (deployed.protocol !== 'https:' || deployed.username || deployed.password || deployed.search || deployed.hash || !deployed.pathname.endsWith('/NoticePatch/'))) {
  throw new Error('Expected credential-free HTTPS project URL ending in /NoticePatch/');
}
if (!browserPath || !artifactPath) throw new Error('Usage: node scripts/browser-check.js <Chromium browser executable> <private output directory> [deployed project URL]');
const output = path.resolve(artifactPath);
await mkdir(output,{recursive:true});
const profile = await mkdtemp(path.join(tmpdir(),'noticepatch-browser-'));
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml'};
let subpathOnly = false;
const server = http.createServer(async (req,res) => {
  try {
    let pathname = new URL(req.url,'http://localhost').pathname;
    if (pathname.startsWith('/NoticePatch/')) pathname = pathname.slice('/NoticePatch'.length);
    else if (subpathOnly) throw new Error('Unexpected root-relative request');
    const file = path.resolve(repo,pathname === '/' ? 'index.html' : '.'+pathname);
    if (!file.startsWith(path.resolve(repo)+path.sep)) throw new Error('Outside workspace');
    res.setHeader('Content-Type',mime[path.extname(file)] ?? 'application/octet-stream');
    res.end(await readFile(file));
  } catch {
    res.writeHead(404); res.end();
  }
});
if (!deployed) await new Promise((resolve,reject)=>{server.on('error',reject); server.listen(0,'127.0.0.1',resolve);});
const origin = deployed ? deployed.origin : 'http://127.0.0.1:'+server.address().port;
const rootUrl = deployed ? deployed.href : origin+'/';
const projectUrl = deployed ? deployed.href : origin+'/NoticePatch/';
const browser = spawn(browserPath,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
let ws;
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
const results = [], errors = [], requests = [], requestMethods = [];
const summary = {browser:null,viewport:[1366,768],mobileViewport:[390,844],walkthroughMs:null,location:deployed ? deployed.href : 'loopback',results,errors,requests,requestMethods};
const load = async name => JSON.parse(await readFile(path.join(repo,'cases',name+'.json'),'utf8'));
const presets = await load('presets');
const cgl = await load('ssc-cgl-2026'), selection = await load('ssc-selection-xiv'), synthetic = await load('synthetic-conflict');
const template = await load('import-example'), driver = await load('ssc-driver-2025');
const rcf = await load('rcf-mt-2026');
const log = message => console.log(message);

try {
  let tabs;
  for(let i=0;i<80;i++) {
    try {
      const port = (await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0].trim();
      tabs = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
      if (tabs.some(t=>t.type==='page')) break;
    } catch {}
    await sleep(100);
  }
  assert.ok(tabs?.some(t=>t.type==='page'),'Browser debugging target');
  ws = new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let counter=0;
  const pending=new Map();
  ws.onmessage = e => {
    const m=JSON.parse(e.data);
    if(m.id){
      const item=pending.get(m.id);
      if(item){pending.delete(m.id);m.error?item.reject(Error(m.error.message)):item.resolve(m.result);}
    }
    if(m.method==='Runtime.exceptionThrown') errors.push({type:'exception',text:m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text});
    if(m.method==='Log.entryAdded' && m.params.entry.level==='error') errors.push({type:'console',text:m.params.entry.text});
    if(m.method==='Network.requestWillBeSent') {
      const request = m.params.request;
      requests.push(request.url);
      requestMethods.push({url:request.url,method:request.method,hasPostData:!!request.hasPostData});
    }
    if(m.method==='Network.responseReceived' && m.params.response.status>=400) errors.push({type:'response',text:m.params.response.status+' '+m.params.response.url});
    if(m.method==='Network.loadingFailed' && !m.params.canceled) errors.push({type:'network',text:m.params.errorText});
  };
  function send(method,params={}) {
    return new Promise((resolve,reject)=>{
      const id=++counter;
      pending.set(id,{resolve,reject}); ws.send(JSON.stringify({id,method,params}));
    });
  }
  async function js(expression) {
    const r = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  async function wait(expression) {
    for(let i=0;i<60;i++) {
      try { if(await js(expression)) return; } catch {}
      await sleep(100);
    }
    throw Error('Wait failed: '+expression);
  }
  async function shot(name) {
    const data=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await writeFile(path.join(output,name+'.png'),Buffer.from(data.data,'base64'));
  }
  async function run(name,fn) {
    try { await fn(); results.push({name,pass:true}); log('PASS '+name); }
    catch(e) { results.push({name,pass:false,error:String(e.stack ?? e)}); log('FAIL '+name+': '+e.message); }
  }
  const click = selector => js('document.querySelector('+JSON.stringify(selector)+').click()');
  const set = (selector,value) => js('(()=>{const x=document.querySelector('+JSON.stringify(selector)+');x.value='+JSON.stringify(value)+';x.dispatchEvent(new Event("change",{bubbles:true}));})()');
  const choose = id => set('#case-picker',id);
  async function key(key,code,vk) {
    await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:vk});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:vk});
  }
  async function keyboardActivate(selector) {
    await js('document.querySelector('+JSON.stringify(selector)+').focus()');
    await key(' ','Space',32);
    await sleep(100);
  }
  async function expand(selector) {
    if (!await js('document.querySelector('+JSON.stringify(selector)+').open')) {
      await keyboardActivate(selector+' > summary');
      assert.ok(await js('document.querySelector('+JSON.stringify(selector)+').open'));
    }
  }
  async function navigate(url) {
    await send('Page.navigate',{url});
    await wait("document.readyState==='complete' && document.querySelector('.case-title')?.textContent.includes('CGL') && document.querySelector('#impact-list [data-row=application-timing]')");
  }
  const rowStatus = id => js('Array.from(document.querySelector(' + JSON.stringify('#impact-list [data-row="'+id+'"] summary') + ').querySelectorAll(".pill"),x=>x.classList[1])');
  async function compareAll(data,facts) {
    const expected = evaluateCase(data,facts);
    assert.ok(expected.caseId);
    const actual = await js("Array.from(document.querySelectorAll('#impact-list [data-row]'),r=>[r.dataset.row,...Array.from(r.querySelector('summary').querySelectorAll('.pill'),x=>x.classList[1])]).sort((a,b)=>a[0]<b[0]?-1:1)");
    const wanted = expected.checks.map(c=>[c.id,c.original.status,c.amended.status,c.impact]);
    assert.deepEqual(actual,wanted);
    const rules = await js("Array.from(document.querySelectorAll('#rule-list [data-row]'),r=>[r.dataset.row,r.querySelector('summary > .pill').classList[1],...Array.from(r.querySelectorAll('summary .value'),cell=>Array.from(cell.children,child=>child.textContent))]).sort((a,b)=>a[0]<b[0]?-1:1)");
    const wantedRules = expected.rules.map(r=>[r.id,r.amended.status!=='resolved'?'unresolved':r.definitionChanged?'direct':r.valueChanged?'dependent':'unchanged',valueLines(r.original),valueLines(r.amended)]);
    assert.deepEqual(rules,wantedRules);
    const sourceLinks = await js("Array.from(document.querySelectorAll('#history a, #impact-list a, #rule-list a'),a=>[a.href,a.target,a.rel])");
    const expectedUrls = new Set(data.documents.filter(d=>d.url).map(d=>new URL(d.url).href));
    for(const url of expectedUrls) assert.ok(sourceLinks.some(([href])=>href===url),'Missing source '+url);
    for(const [href,target,rel] of sourceLinks) {
      assert.ok(expectedUrls.has(href),'Unexpected source '+href);
      assert.equal(target,'_blank'); assert.ok(rel.includes('noopener')&&rel.includes('noreferrer'));
    }
  }
  async function importText(text) {
    await js('(()=>{const transfer=new DataTransfer();transfer.items.add(new File(['+JSON.stringify(text)+'],"case.json",{type:"application/json"}));const file=document.querySelector("#import-file");file.files=transfer.files;file.dispatchEvent(new Event("change"));})()');
    await wait("document.querySelector('#import-preview').textContent.length>20 && !document.querySelector('#import-preview').textContent.includes('Validating file')");
  }
  async function activateImport(data) {
    await click('#import-open');
    await importText(JSON.stringify(data));
    assert.equal(await js("document.querySelector('#import-use').disabled"),false);
    await click('#import-use');
    await wait("!document.querySelector('#import-dialog').open");
  }
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
  summary.browser = await send('Browser.getVersion');
  await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  await run(deployed ? 'deployed initial load and complete displayed check statuses match engine' : 'root default and complete displayed check statuses match engine',async()=>{
    await navigate(rootUrl);
    await compareAll(cgl,{});
    assert.equal(await js("document.querySelector('#profile-picker').value"),'blank');
    assert.deepEqual(await rowStatus('application-timing'),['unknown','unknown','unresolved']);
    assert.deepEqual(await rowStatus('obc-status'),['unknown','unknown','unresolved']);
    assert.ok(await js("document.querySelector('#candidate-overview a').hash==='#facts'"));
    const opening = await js("({title:document.querySelector('h1').innerText,spotlight:document.querySelector('#spotlight').innerText,counts:[...document.querySelectorAll('#rule-summary [data-count]')].map(x=>[x.classList[1],Number(x.dataset.count)]),candidate:document.querySelector('#candidate-overview').innerText,caseTitle:document.querySelector('.case-title').innerText,historyOpen:document.querySelector('#history-section').open,bottom:document.querySelector('#candidate-overview').getBoundingClientRect().bottom,view:innerHeight})");
    const expected=evaluateCase(cgl,{});
    assert.ok(opening.title.includes('What changed for your application?'));
    assert.match(opening.spotlight,/22 Jun 2026, 23:00 IST/);
    assert.match(opening.spotlight,/25 Jun 2026, 23:00 IST/);
    const counts=Object.fromEntries(opening.counts);
    assert.equal(counts.direct,expected.rules.filter(r=>r.definitionChanged&&r.amended.status==='resolved').length);
    assert.equal(counts.dependent,expected.rules.filter(r=>!r.definitionChanged&&r.valueChanged&&r.amended.status==='resolved').length);
    assert.match(opening.candidate,/Check my details/);
    assert.match(opening.candidate,/Try fictional example/);
    assert.match(opening.spotlight,/23 Jun 2026, 23:00 IST/);
    assert.equal(await js("document.querySelectorAll('.intro .primary').length"),1);
    assert.equal(await js("document.querySelector('#rule-section').open || document.querySelector('#conditions').open"),false);
    assert.match(await js("document.querySelector('.dependent-example').innerText"),/22 Jun 2026.*25 Jun 2026/);
    assert.doesNotMatch(opening.candidate,/Newly satisfied|No longer satisfied/);
    assert.equal(opening.historyOpen,false);
    assert.ok(opening.bottom<=opening.view,'Desktop overview must fit viewport');
    assert.ok(!/[\u00c2\u00c3\u00e2]/.test(opening.spotlight+opening.candidate+opening.caseTitle),'Opening contains misdecoded characters');
    summary.opening=opening;
    await shot('desktop-opening');
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await sleep(150); await shot('mobile-opening');
    await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  });
  subpathOnly=true;
  await run('timed clean subpath walkthrough: personal impact, dependency, fixed date and source',async()=>{
    await send('Page.navigate',{url:'about:blank'});
    await send('Network.setCacheDisabled',{cacheDisabled:true});
    const start = performance.now();
    await navigate(projectUrl);
    await click('#candidate-overview a');
    await wait("document.activeElement.id==='facts'");
    await key('Tab','Tab',9);
    assert.equal(await js("document.activeElement.id"),'fact-submission');
    await set('#fact-submission','2026-06-24T12:00');
    await compareAll(cgl,{submission:'2026-06-24T12:00:00+05:30'});
    assert.deepEqual(await rowStatus('application-timing'),['unmet','met','gained']);
    await expand('#conditions');
    await keyboardActivate('#impact-list [data-row=application-timing] summary');
    assert.equal(await js("document.querySelector('#impact-list [data-row=application-timing]').open"),true);
    assert.ok(await js("document.querySelector('#impact-list [data-row=application-timing]').innerText.includes('§3')"));
    await click('#spotlight .text-action');
    await wait("document.querySelector('#rule-list [data-row=application] .detail-body')");
    assert.equal(await js("document.activeElement.parentElement.dataset.row"),'application');
    await click('.rule-jump');
    await keyboardActivate('#rule-list [data-row=category] summary');
    assert.ok(await js("document.querySelector('#rule-list [data-row=category]').innerText.includes('25 Jun 2026')"));
    await keyboardActivate('#rule-list [data-row=age] summary');
    const fixed = await js("document.querySelector('#rule-list [data-row=age]').innerText");
    assert.ok(fixed.includes('1 Aug 2026'));
    const links = await js("Array.from(document.querySelector('#rule-list [data-row=age]').querySelectorAll('a'),a=>a.href)");
    assert.ok(links.some(url=>url.includes('Notice_of_adv_cgl_2026.pdf')));
    const linkVisible = await js("(()=>{const a=document.querySelector('#rule-list [data-row=age] a');a.scrollIntoView({block:'center',behavior:'instant'});const rect=a.getBoundingClientRect();return rect.top>=0 && rect.bottom<=window.innerHeight;})()");
    assert.equal(linkVisible,true);
    summary.walkthroughMs = Math.round(performance.now()-start);
    await shot('judge-source');
    await send('Network.setCacheDisabled',{cacheDisabled:false});
  });
  await run('CGL gap and exact endpoints, full rendered conclusions',async()=>{
    await set('#profile-picker','0');
    const facts = {...presets[cgl.id][0].facts};
    await js("document.querySelector('#impact-list [data-row=application-timing]').open=true");
    for(const [date,expected] of [
      ['2026-06-23T12:00',['unmet','unmet','unchanged']],
      ['2026-06-23T22:59',['unmet','unmet','unchanged']],
      ['2026-06-23T23:00',['unmet','met','gained']],
      ['2026-06-25T23:00',['unmet','met','gained']],
      ['2026-06-25T23:00:01',['unmet','unmet','unchanged']]
    ]) {
      await set('#fact-submission',date);
      assert.deepEqual(await rowStatus('application-timing'),expected);
      facts.submission=date+(date.length===16?':00':'')+'+05:30';
      await compareAll(cgl,facts);
      const detail = await js("document.querySelector('#impact-list [data-row=application-timing] .detail-body').innerText");
      assert.ok(detail.includes(date.slice(11)+' IST'),detail);
      assert.match(detail,/23 Jun 2026, 23:00 IST/);
      assert.match(detail,/25 Jun 2026, 23:00 IST/);
      assert.match(detail,expected[1]==='met' ? /Inside the window/ : /Outside all listed windows/);
      assert.match(await js("document.querySelector('#candidate-overview h3').innerText"),/Edited fictional example/);
    }
  });
  await run('fictional values stay identified through edits and clear removes every answer',async()=>{
    await choose(cgl.id);
    await set('#profile-picker','blank');
    assert.equal(await js("document.querySelector('#fact-submission').value"),'2026-06-24T12:00');
    await set('#profile-picker','0');
    assert.equal(await js("document.querySelector('#fact-submission').value"),'2026-06-25T23:00:01');
    await confirmAction(true,()=>click('#clear'));
    await set('#profile-picker','0');
    await compareAll(cgl,presets[cgl.id][0].facts);
    assert.match(await js("document.querySelector('#candidate-overview').innerText"),/No longer satisfied: Correction timing/);
    await set('#fact-submission','2026-06-23T12:00');
    assert.deepEqual(await rowStatus('application-timing'),['unmet','unmet','unchanged']);
    assert.deepEqual(await rowStatus('correction-timing'),['met','unmet','lost']);
    assert.match(await js("document.querySelector('#impact-summary').innerText"),/fictional example/i);
    assert.match(await js("document.querySelector('#profile-picker').selectedOptions[0].text"),/example/i);
    await confirmAction(true,()=>click('#clear'));
    await compareAll(cgl,{});
    assert.equal(await js("document.activeElement.id"),'profile-picker');
    assert.ok(await js("Array.from(document.querySelectorAll('#facts input,#facts select')).every(field=>!field.value)"));
    assert.equal(await js("document.querySelectorAll('.status-period').length"),0);
    assert.doesNotMatch(await js("document.querySelector('#impact-summary').innerText"),/fictional example/i);
    await set('#fact-submission','2026-06-24T12:00');
    await set('#fact-submission','');
    await compareAll(cgl,{});
    assert.equal(await js("document.querySelector('#profile-picker').value"),'blank');
  });
  await run('Selection suitability, missing scope and isolated drafts on case switch',async()=>{
    await choose(selection.id);
    await compareAll(selection,{});
    await set('#profile-picker','0');
    assert.deepEqual(await rowStatus('check-ER11526-OH'),['unmet','met','gained']);
    await compareAll(selection,presets[selection.id][0].facts);
    await set('#fact-code','');
    assert.deepEqual(await rowStatus('check-ER11526-OH'),['unknown','unknown','unresolved']);
    await set('#fact-code','OL');
    assert.deepEqual(await rowStatus('check-ER11526-OH'),['met','met','unchanged']);
    await set('#fact-code','BA');
    assert.deepEqual(await rowStatus('check-ER11526-OH'),['met','unmet','lost']);
    await compareAll(selection,{...presets[selection.id][0].facts,code:'BA'});
    assert.doesNotMatch(await js("document.querySelector('#candidate-overview h3').innerText"),/BL|gained/);
    assert.match(await js("document.querySelector('#spotlight').innerText"),/Added · BL.*Removed · BA/);
    await set('#fact-post','ER11126'); await set('#fact-group','OH');
    assert.ok(await js("document.querySelector('#impact-list').innerText.includes('No modeled scoped criterion')"));
    await compareAll(selection,{post:'ER11126',group:'OH',code:'BA'});
    await choose(cgl.id); await compareAll(cgl,{});
    await choose(selection.id);
    await compareAll(selection,{post:'ER11126',group:'OH',code:'BA'});
    assert.match(await js("document.querySelector('#spotlight').innerText"),/Example rule/);
    await confirmAction(true,()=>click('#clear')); await compareAll(selection,{});
  });
  await run('reversed and overlapping histories point to the affected controls and recover',async()=>{
    await choose(cgl.id);
    await keyboardActivate('.try-example');
    assert.equal(await js('document.activeElement.id'),'results');
    const date = '.status-period input:nth-of-type(2)';
    await set(date,'2026-05-31');
    assert.match(await js("document.querySelector('.field-error:not(:empty)').innerText"),/Period 1.*end date/);
    assert.equal(await js("document.querySelectorAll('#facts [aria-invalid=true]').length"),2);
    await set(date,'2026-06-24');
    assert.match(await js("document.querySelector('.field-error:not(:empty)').innerText"),/Periods 1 and 2 overlap/);
    assert.ok(await js("[...document.querySelectorAll('[aria-invalid=true]')].every(e=>document.getElementById(e.getAttribute('aria-describedby')).innerText.includes('overlap'))"));
    assert.deepEqual(await rowStatus('category-status'),['unknown','unknown','unresolved']);
    assert.deepEqual(await rowStatus('application-timing'),['unmet','met','gained']);
    await set(date,'2026-06-23');
    assert.equal(await js("document.querySelectorAll('#facts [aria-invalid=true]').length"),0);
    await compareAll(cgl,presets[cgl.id][0].facts);
    await confirmAction(true,()=>click('#clear'));
  });
  await run('conflict, affected criterion and unaffected fixed rule',async()=>{
    await choose(synthetic.id);
    await set('#profile-picker','0');
    assert.match(await js("document.querySelector('#impact-summary').innerText"),/Conflicting changes/);
    assert.deepEqual(await rowStatus('deadline-check'),['unmet','conflict','unresolved']);
    assert.deepEqual(await rowStatus('dependent-check'),['unmet','conflict','unresolved']);
    assert.deepEqual(await rowStatus('fixed-check'),['met','met','unchanged']);
    await compareAll(synthetic,presets[synthetic.id][0].facts);
    await expand('#rule-section');
    await keyboardActivate('#rule-list [data-row=deadline] summary');
    assert.ok(await js("document.querySelector('#rule-list [data-row=deadline]').innerText.includes('A proposes') && document.querySelector('#rule-list [data-row=deadline]').innerText.includes('B proposes')"));
    await shot('conflict');
  });
  await run('invalid imports preserve selected valid case and facts',async()=>{
    await click('#import-open');
    const bad = structuredClone(template); bad.documents[0].url='javascript:alert(1)';
    const wrongOperator = structuredClone(template); wrongOperator.checks[0].operator=['dateOnOrBefore'];
    const credentialed = structuredClone(template); credentialed.documents[0].url='https://user:pass@example.org/';
    for(const text of ['{bad','{"id":1,"id":2}',JSON.stringify(bad),JSON.stringify(credentialed),JSON.stringify(wrongOperator),'x'.repeat(1048577)]) {
      await importText(text);
      assert.equal(await js("document.querySelector('#import-use').disabled"),true);
      assert.ok(await js("document.querySelector('#import-preview').innerText.includes('Case rejected')"));
      assert.deepEqual(await rowStatus('deadline-check'),['unmet','conflict','unresolved']);
    }
    await keyboardActivate('#import-close');
    assert.equal(await js("document.querySelector('#import-dialog').open"),false);
  });
  await run('hostile text is literal and valid unrelated import has fresh facts',async()=>{
    const hostile = structuredClone(template);
    hostile.title='<img src=x onerror="window.injected=true">'+'Q'.repeat(135);
    hostile.original.rules[0].label='<script>window.injected=true</script>';
    hostile.evidence[0].statement='<a href=javascript:alert(1)>text</a>';
    await activateImport(hostile);
    assert.equal(await js("document.querySelector('.case-title').textContent"),hostile.title);
    await expand('#rule-section');
    await click('#rule-list [data-row=library-deadline] summary');
    await wait("document.querySelector('#rule-list [data-row=library-deadline] .detail-body')");
    assert.equal(await js("Boolean(window.injected) || Boolean(document.querySelector('.case-title img, #rule-list script'))"),false);
    assert.deepEqual(await rowStatus('on-time'),['unknown','unknown','unresolved']);
    await set('#fact-filing-day','2026-09-18');
    assert.deepEqual(await rowStatus('on-time'),['unmet','met','gained']);
    await compareAll(hostile,{'filing-day':'2026-09-18'});
    await send('Emulation.setDeviceMetricsOverride',{width:320,height:640,deviceScaleFactor:1,mobile:true});
    await keyboardActivate('#result-help');
    assert.equal(await js("document.querySelector('#help').scrollWidth-document.querySelector('#help').clientWidth"),0);
    assert.equal(await js("document.querySelector('#help img')"),null);
    assert.match(await js("document.querySelector('#help-case').textContent"),/Imported.*unverified.*<img/);
    await keyboardActivate('#help-close');
    await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
    await choose(cgl.id); await choose('imported');
    assert.deepEqual(await rowStatus('on-time'),['unmet','met','gained']);
    await confirmAction(true,()=>click('#clear'));
    assert.deepEqual(await rowStatus('on-time'),['unknown','unknown','unresolved']);
  });
  await run('third historical case uses fictional profiles and preserves holdout outcomes',async()=>{
    const imported=driver.id;
    await choose(imported);
    await set('#profile-picker','0');
    await compareAll(driver,presets[imported][0].facts);
    assert.match(await js("document.querySelector('#spotlight').innerText"),/2 Nov 2025, 23:00 IST/);
    assert.deepEqual(await rowStatus('correction-timing'),['unmet','met','gained']);
    assert.deepEqual(await rowStatus('fee-timing'),['met','met','unchanged']);
    await set('#profile-picker','1');
    assert.deepEqual(await rowStatus('correction-timing'),['met','unmet','lost']);
    await compareAll(driver,presets[imported][1].facts);
    await set('#profile-picker','2');
    assert.deepEqual(await rowStatus('correction-timing'),['unmet','unknown','unresolved']);
    await compareAll(driver,presets[imported][2].facts);
    assert.match(await js("document.querySelector('#spotlight').innerText"),/Opening time unspecified on 31 Oct 2025/);
    assert.match(await js("document.querySelector('#impact-summary').innerText"),/Opening time unspecified/);
    await set('#profile-picker','0');
    await js("window.scrollTo({top:0,behavior:'instant'})");
    await shot('desktop-driver');
  });
  await run('previous holdout also imports with source references and unknown opening',async()=>{
    await activateImport(driver);
    await set('#fact-correction-at','2025-10-31T12:00');
    assert.deepEqual(await rowStatus('correction-timing'),['unmet','unknown','unresolved']);
    await compareAll(driver,{'correction-at':'2025-10-31T12:00:00+05:30'});
    await set('#fact-correction-at','2025-11-02T23:00');
    assert.deepEqual(await rowStatus('correction-timing'),['unmet','met','gained']);
    await compareAll(driver,{'correction-at':'2025-11-02T23:00:00+05:30'});
  });
  await run('regression: allowed inherited-property fact identifier imports and edits normally',async()=>{
    await choose(cgl.id);
    const data = structuredClone(template);
    data.factDefinitions[0].id='toString'; data.checks[0].factId='toString';
    await activateImport(data);
    assert.deepEqual(await rowStatus('on-time'),['unknown','unknown','unresolved']);
    assert.equal(await js("document.querySelector('#fact-toString').value"),'');
    await set('#fact-toString','2026-09-18');
    assert.deepEqual(await rowStatus('on-time'),['unmet','met','gained']);
  });
  await run('regression: legal fact IDs do not collide with status-period control IDs',async()=>{
    await choose(cgl.id);
    const data = structuredClone(template);
    data.factDefinitions.push({id:'periods',label:'Known intervals',kind:'statusHistory'},{id:'periods-0-from',label:'Separate date',kind:'date'});
    await activateImport(data);
    await click('.status-history button');
    const info=await js("({ids:Array.from(document.querySelectorAll('#facts [id]'),n=>n.id),labels:Array.from(document.querySelectorAll('#facts label'),l=>({id:l.htmlFor,name:l.textContent,control:l.control?.id})),fields:Array.from(document.querySelectorAll('#facts label'),l=>l.control?.parentElement===l.parentElement)})");
    assert.equal(new Set(info.ids).size,info.ids.length,'Duplicate input IDs: '+info.ids.join(', '));
    assert.ok(info.labels.every(label=>label.id===label.control),'Missing label association');
    assert.ok(info.fields.every(Boolean),'Label points outside its own field');
  });
  await run('review regression: large valid import only renders evidence on demand',async()=>{
    const data=structuredClone(template);
    data.amendments=[];
    data.evidence=Array.from({length:256},(_,i)=>({...data.evidence[0],id:'e'+i,statement:'Fictional source note '+('x'.repeat(1800))}));
    const ids=data.evidence.map(e=>e.id);
    data.original.rules=Array.from({length:128},(_,i)=>({...data.original.rules[0],id:'r'+i,evidenceIds:ids}));
    data.checks=Array.from({length:128},(_,i)=>({...data.checks[0],id:'c'+i,ruleId:'r'+i,evidenceIds:ids}));
    const bytes=Buffer.byteLength(JSON.stringify(data));
    assert.ok(bytes<1024*1024);
    const start=performance.now();
    await activateImport(data);
    const hidden=await js("({cards:document.querySelectorAll('.detail-body .evidence').length,nodes:document.querySelectorAll('main *').length})");
    assert.equal(hidden.cards,0);
    summary.largeImport={bytes,activationMs:Math.round(performance.now()-start),...hidden};
    await expand('#rule-section');
    await click('#rule-list [data-row=r0] summary');
    await wait("document.querySelectorAll('#rule-list [data-row=r0] .evidence').length===512");
    assert.equal(await js("document.querySelectorAll('.detail-body .evidence').length"),512);
    await expand('#rule-section');
    await click('#rule-list [data-row=r0] summary');
    await wait("document.querySelectorAll('.detail-body .evidence').length===0");
    await set('#fact-filing-day','2026-09-10');
    assert.deepEqual(await rowStatus('c0'),['met','met','unchanged']);
    assert.equal(await js("document.querySelectorAll('.detail-body .evidence').length"),0);
  });
  await run('review regression: date periods require explicit status',async()=>{
    const data=structuredClone(template);
    data.factDefinitions[0].kind='statusHistory';
    data.checks[0].operator='statusAt';
    await activateImport(data);
    await click('.status-history button');
    await set('.status-period input:first-of-type','2026-09-01');
    await set('.status-period input:nth-of-type(2)','2026-09-30');
    assert.equal(await js("document.querySelector('.status-period select').value"),'');
    assert.deepEqual(await rowStatus('on-time'),['unknown','unknown','unresolved']);
    await set('.status-period select','met');
    assert.deepEqual(await rowStatus('on-time'),['met','met','unchanged']);
  });
  await run('keyboard, focus, mobile layout and local-only candidate state',async()=>{
    await choose(cgl.id);
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await js("window.scrollTo(0,0);document.activeElement.blur()");
    await key('Tab','Tab',9);
    const keyboard = await js("({tag:document.activeElement.tagName,visible:document.activeElement.getBoundingClientRect().width>0})");
    assert.ok(keyboard.visible && keyboard.tag!=='BODY');
    await js("document.querySelector('#case-picker').focus()");
    const focusStyle=await js("({style:getComputedStyle(document.activeElement).outlineStyle,width:getComputedStyle(document.activeElement).outlineWidth})");
    assert.ok(focusStyle.style!=='none'&&Number.parseFloat(focusStyle.width)>0);
    await js("document.querySelector('#import-open').focus()");
    assert.equal(await js("getComputedStyle(document.activeElement).outlineColor"),'rgb(166, 109, 35)');
    await js("document.querySelector('#help-open').focus()");
    assert.equal(await js("getComputedStyle(document.activeElement).outlineColor"),'rgb(223, 174, 98)');

    await expand('#conditions');
    await keyboardActivate('#impact-list [data-row=application-timing] summary');
    assert.equal(await js("document.querySelector('#impact-list [data-row=application-timing]').open"),true);
    const layout=await js("({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth,overflow:[...document.querySelectorAll('main input,main select,main button')].filter(e=>e.getBoundingClientRect().width>document.documentElement.clientWidth).length})");
    assert.ok(layout.scroll<=layout.width+1 && layout.body<=layout.width+1 && layout.overflow===0,JSON.stringify(layout));
    const labels=await js("({missing:[...document.querySelectorAll('main select,main input,dialog input')].filter(e=>!e.labels?.length).map(e=>e.id),mismatched:[...document.querySelectorAll('label[for]')].filter(e=>!e.control||e.htmlFor!==e.control.id).map(e=>e.htmlFor)})");
    assert.deepEqual(labels,{missing:[],mismatched:[]});
    summary.focus=focusStyle;
    summary.mobileLayout=layout;
    assert.deepEqual(await js("[localStorage.length,sessionStorage.length,document.cookie]"),[0,0,'']);
    await shot('mobile');
    await navigate(projectUrl);
    await wait('scrollY===0');
    await shot('mobile-top-final');
  });
  const guidedInputs = {
    title:'Northbank archivist recruitment',origin:'synthetic',
    originalTitle:'Northbank archivist notice',originalDate:'2026-10-01',
    amendmentTitle:'Northbank amendment',amendmentDate:'2026-10-08',
    pattern:'deadline',deadlineType:'application',oldDate:'2026-10-12',newDate:'2026-10-19',
    originalLocator:'Clause 2',originalClause:'Applications close on 12 October.',
    amendmentLocator:'Clause 1',amendmentClause:'Applications now close on 19 October.',
    dependent:'yes',dependentLabel:'Certificate cutoff',dependentLocator:'Clause 4',
    dependentClause:'Certificate required by application closing date.',
    fixed:'yes',fixedLabel:'Education cutoff',fixedDate:'2026-10-15',
    fixedLocator:'Clause 5',fixedClause:'Education completion remains fixed on 15 October.',
    primaryFact:'Submission date',dependentFact:'Certificate date',fixedFact:'Education completion date'
  };
  const guidedProfile = {primary:'2026-10-17',dependent:'2026-10-19',fixed:'2026-10-16'};
  const fill = async (object,keys) => {
    for (const name of keys) {
      const selector = '#builder-'+name;
      assert.ok(await js('(()=>{const c=document.querySelector('+JSON.stringify(selector)+');return !!c.getClientRects().length&&!c.disabled})()'),'Field unavailable: '+name);
      await set(selector,object[name]);
    }
  };
  const sourceFields = ['title','origin','originalTitle','originalDate','amendmentTitle','amendmentDate'];
  const sourceClauses = ['originalLocator','originalClause','amendmentLocator','amendmentClause'];
  async function confirmAction(accept,action) {
    await js('window.previousConfirm=window.confirm;window.prompted=false;window.confirm=()=>{window.prompted=true;return '+accept+'};true');
    try {
      await action();
      assert.equal(await js('window.prompted'),true);
    } finally {
      await js('window.confirm=window.previousConfirm;delete window.previousConfirm;delete window.prompted');
    }
  }
  async function nextBuilder() { await click('#builder-next'); }
  async function fillDeadline(overrides={}) {
    const data = {...guidedInputs,...overrides};
    await fill(data,sourceFields);
    if(data.origin==='official') await fill(data,['originalUrl','amendmentUrl']);
    await nextBuilder();
    await fill(data,['pattern','deadlineType','oldDate','newDate',...sourceClauses,'dependent',
      'dependentLabel','dependentLocator','dependentClause','fixed','fixedLabel','fixedDate','fixedLocator','fixedClause']);
    await nextBuilder();
    await fill(data,['primaryFact','dependentFact','fixedFact']);
    await nextBuilder();
  }
  async function datesFacts() {
    for (const [id,value] of Object.entries(guidedProfile)) await set('#fact-'+id,value);
    assert.deepEqual(await rowStatus('primary'),['unmet','met','gained']);
    assert.deepEqual(await rowStatus('dependent'),['unmet','met','gained']);
    assert.deepEqual(await rowStatus('fixed'),['unmet','unmet','unchanged']);
  }
  if (!deployed) await run('local PDF: select two clauses, transfer and clear on reset',async()=>{
    await click('#builder-open');
    await keyboardActivate('.pdf-intake summary');
    for (const [index,day] of ['10','18'].entries()) {
      // ASCII-only fixture so string offsets equal PDF byte offsets.
      const stream = 'BT /F1 12 Tf 20 100 Td (Apply by '+day+'.03.2026) Tj ET';
      const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'
      ];
      let pdf = '%PDF-1.4\n';
      const offsets = ['0000000000 65535 f '];
      objects.forEach((body,i)=>{
        offsets.push(String(pdf.length).padStart(10,'0')+' 00000 n ');
        pdf += (i+1)+' 0 obj\n'+body+'\nendobj\n';
      });
      pdf += 'xref\n0 6\n'+offsets.join('\n')+'\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF';
      const box = '.pdf-intake fieldset:nth-of-type('+(index+1)+')';
      await js(`(()=>{
        const input=document.querySelector('${box} input');
        const files=new DataTransfer();
        files.items.add(new File([${JSON.stringify(pdf)}],'test.pdf',{type:'application/pdf'}));
        input.files=files.files;
        input.dispatchEvent(new Event('change'));
      })()`);
      await wait(`document.querySelector('${box} textarea').value.includes('Apply by')`);
      assert.equal(await js("document.querySelector('.pdf-intake .primary').disabled"),true);
      if (!index) {
        await key('Escape','Escape',27);
        await click('#builder-open');
        assert.equal(await js("document.querySelector('.pdf-intake input').files.length"),1);
      }
      await js(`document.querySelector('${box} textarea').select()`);
      await keyboardActivate(box+' details > button');
      await set(box+' label:last-child select','2026-03-'+day);
    }
    await click('#builder-close');
    await click('#builder-open');
    assert.equal(await js("document.querySelector('.pdf-intake .primary').disabled"),false);
    const kind = '.pdf-intake > label select';
    await set(kind,'correction');
    assert.equal(await js("document.querySelector('.pdf-intake .primary').disabled"),true);
    assert.ok(await js("[...document.querySelectorAll('.deadline-options')].every(e=>e.hidden)"));
    await set(kind,'application');
    for (const [i,day] of ['10','18'].entries()) {
      const box = '.pdf-intake fieldset:nth-of-type('+(i+1)+')';
      await js("(()=>{const e=document.querySelector('"+box+" input[type=search]');e.value='Apply';e.dispatchEvent(new Event('input',{bubbles:true}));})()");
      await keyboardActivate(box+' .page-matches button');
      assert.equal(await js("document.querySelector('"+box+" label:last-child select').disabled"),true);
      await js("document.querySelector('"+box+" textarea').select()");
      await keyboardActivate(box+' details > button');
      await set(box+' label:last-child select','2026-03-'+day);
    }
    await keyboardActivate('.pdf-intake .primary');
    assert.match(await js("document.querySelector('#transfer-status').innerText"),/Copied both quotes/);
    assert.equal(await js("document.querySelector('#builder-oldDate').value"),'2026-03-10');
    assert.equal(await js("document.querySelector('#builder-newDate').value"),'2026-03-18');
    assert.equal(await js("document.querySelector('#builder-originalLocator').value"),'Page 1');
    assert.equal(await js("document.querySelector('#builder-amendmentClause').value"),'Apply by 18.03.2026');
    assert.equal(await js("document.querySelector('.pdf-intake input').files.length"),0);
    await click('#builder-close');
  });
  await run('guided desktop: new deadline case, dependent and fixed values, source and downloaded reimport',async()=>{
    await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
    await choose(cgl.id);
    await keyboardActivate('#builder-open');
    assert.equal(await js("document.querySelector('#builder-dialog').open"),true);
    await fill(guidedInputs,sourceFields);
    await shot('guided-desktop-sources');
    await nextBuilder();
    await fill(guidedInputs,['pattern','deadlineType','oldDate','newDate',...sourceClauses]);
    await js("document.querySelector('#builder-pattern').scrollIntoView({block:'center',behavior:'instant'})");
    await shot('guided-desktop-rule-entry');
    await fill(guidedInputs,['dependent','dependentLabel','dependentLocator','dependentClause','fixed','fixedLabel','fixedDate','fixedLocator','fixedClause']);
    await js("document.querySelector('#builder-dependent').scrollIntoView({block:'center',behavior:'instant'})");
    await shot('guided-desktop-linked-condition');
    await js("document.querySelector('#builder-fixedDate').scrollIntoView({block:'center',behavior:'instant'})");
    await shot('guided-desktop-fixed-condition');
    await nextBuilder();
    await fill(guidedInputs,['primaryFact','dependentFact','fixedFact']);
    await shot('guided-desktop-facts');
    await nextBuilder();
    assert.equal(await js("document.querySelector('#builder-use').disabled"),false);
    assert.match(await js("document.querySelector('#builder-preview').innerText"),/12 Oct 2026 → 19 Oct 2026/);
    assert.match(await js("document.querySelector('#builder-preview').innerText"),/15 Oct 2026 → 15 Oct 2026/);
    assert.match(await js("document.querySelector('#case-heading').innerText"),/CGL/);
    await shot('guided-desktop-review');
    await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:output});
    await click('#builder-download');
    let downloaded;
    const downloadFile=path.join(output,'noticepatch-guided-case.json');
    for(let i=0;i<60;i++) {
      try { downloaded=await readFile(downloadFile,'utf8'); break; } catch {}
      await sleep(100);
    }
    assert.ok(downloaded,'Actual JSON download not found');
    const caseData=JSON.parse(downloaded);
    await click('#builder-use');
    assert.equal(await js("document.querySelector('#case-picker').value"),'guided');
    assert.match(await js("document.querySelector('#case-heading').innerText"),/user-supplied sources unverified/);
    await datesFacts();
    await compareAll(caseData,guidedProfile);
    const afterDirectory = path.join(output,'after-activation');
    await mkdir(afterDirectory,{recursive:true});
    await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:afterDirectory});
    await click('#case-heading button');
    let afterDownload;
    for(let i=0;i<60;i++) {
      try { afterDownload=await readFile(path.join(afterDirectory,'noticepatch-guided-case.json'),'utf8'); break; } catch {}
      await sleep(100);
    }
    assert.equal(afterDownload,downloaded,'Active case JSON must match reviewed download and omit candidate values');
    await js("window.scrollTo({top:0,behavior:'instant'})");
    await shot('guided-desktop-impact');
    await expand('#rule-section');
    await click('#rule-list [data-row=dependent] summary');
    await wait("document.querySelector('#rule-list [data-row=dependent] .detail-body')");
    assert.match(await js("document.querySelector('#rule-list [data-row=dependent] .detail-body').innerText"),/Clause 1.*?Applications now close on 19 October/s);
    await js("document.querySelector('#rule-list [data-row=dependent]').scrollIntoView({block:'start',behavior:'instant'})");
    await shot('guided-desktop-dependency');
    await click('#import-open');
    await send('DOM.enable');
    const {root}=await send('DOM.getDocument');
    const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#import-file'});
    await send('DOM.setFileInputFiles',{nodeId,files:[downloadFile]});
    await wait("!document.querySelector('#import-use').disabled");
    await click('#import-use');
    await datesFacts();
    await compareAll(caseData,guidedProfile);
    assert.match(await js("document.querySelector('#case-heading').innerText"),/sources declared by importer/);
  });
  await run('guided rejected review, required inputs, invalid dates, unsafe URL and cancellation preserve active facts',async()=>{
    const before = await js("document.querySelector('#case-heading').innerText");
    await click('#builder-open');
    await nextBuilder();
    assert.match(await js("document.querySelector('#builder-progress').innerText"),/Step 1/);
    await fill(guidedInputs,sourceFields);
    await set('#builder-originalDate','2026-02-30');
    await nextBuilder();
    assert.match(await js("document.querySelector('#builder-progress').innerText"),/Step 1/);
    // A queued close event from the old dialog must not erase a reopened draft.
    await js(`new Promise(resolve => {
      const dialog = document.querySelector('#builder-dialog');
      dialog.addEventListener('close',() => resolve(true),{once:true});
      document.querySelector('#builder-close').click();
      document.querySelector('#builder-open').click();
      const title = document.querySelector('#builder-title');
      title.value = 'Reopened draft';
      title.dispatchEvent(new Event('input',{bubbles:true}));
    })`);
    assert.equal(await js("document.querySelector('#builder-title').value"),'Reopened draft');
    await fillDeadline({origin:'official',originalUrl:'https://user:pass@example.org/',amendmentUrl:'https://example.org/notice'});
    assert.equal(await js("document.querySelector('#builder-use').disabled"),true);
    assert.equal(await js("document.querySelector('#builder-download').disabled"),true);
    assert.match(await js("document.querySelector('#builder-error').innerText"),/credential-free HTTPS/);
    await shot('guided-validation');
    assert.equal(await js("document.querySelector('#case-heading').innerText"),before);
    assert.deepEqual(await rowStatus('primary'),['unmet','met','gained']);
    await key('Escape','Escape',27);
    assert.equal(await js("document.querySelector('#builder-dialog').open"),false);
    await click('#builder-open');
    assert.equal(await js("document.querySelector('#builder-title').value"),guidedInputs.title);
    assert.match(await js("document.querySelector('#builder-progress').innerText"),/Step 4/);
    for (let i=0;i<3;i++) await click('#builder-back');
    await confirmAction(false,()=>click('#builder-example'));
    assert.equal(await js("document.querySelector('#builder-title').value"),guidedInputs.title);
    await confirmAction(true,()=>click('#builder-example'));
    await nextBuilder(); await nextBuilder(); await nextBuilder();
    assert.equal(await js("document.querySelector('#builder-use').disabled"),false);
    await click('#builder-back');
    await set('#builder-primaryFact','');
    await nextBuilder();
    assert.match(await js("document.querySelector('#builder-progress').innerText"),/Step 3/);
    await click('#builder-back');
    await click('#builder-back');
    await click('#builder-close');
    assert.equal(await js("document.querySelector('#case-heading').innerText"),before);
    assert.deepEqual(await rowStatus('primary'),['unmet','met','gained']);
  });
  await run('guided mobile: post-specific suitability gain and loss and usable layout',async()=>{
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await click('#builder-open');
    const data={...guidedInputs,title:'Northbank technician',originalTitle:'Northbank technician notice',amendmentTitle:'Northbank technician amendment',pattern:'suitability',
      originalClause:'A and C listed.',
      amendmentClause:'B and C listed.',post:'NT-4',group:'Vision',domain:'A,B,C',oldCodes:'A,C',newCodes:'B,C',primaryFact:'Category code'};
    await fill(data,sourceFields);
    await shot('guided-mobile-sources');
    await nextBuilder();
    await confirmAction(false,()=>set('#builder-pattern','suitability'));
    assert.equal(await js("document.querySelector('#builder-pattern').value"),'deadline');
    assert.match(await js("document.querySelector('#builder-originalClause').value"),/12 March/);
    await confirmAction(true,()=>set('#builder-pattern','suitability'));
    for (const id of [...sourceClauses,'oldDate','newDate','primaryFact','dependentClause','fixedDate','notes']) {
      assert.equal(await js("document.querySelector('#builder-"+id+"').value"),'',id);
    }
    await fill(data,['post','group','domain','oldCodes','newCodes']);
    await nextBuilder();
    assert.match(await js("document.querySelector('#builder-progress').innerText"),/Step 2/);
    await fill(data,sourceClauses);
    const layout=await js("({width:innerWidth,dialog:document.querySelector('#builder-dialog').clientWidth,scroll:document.querySelector('#builder-dialog').scrollWidth,overflow:[...document.querySelectorAll('#builder-dialog input,#builder-dialog select,#builder-dialog textarea')].filter(e=>e.getBoundingClientRect().width>innerWidth).length})");
    assert.ok(layout.scroll<=layout.dialog+1 && layout.overflow===0,JSON.stringify(layout));
    await js("document.querySelector('#builder-post').closest('fieldset').scrollIntoView({block:'start',behavior:'instant'})");
    await shot('guided-mobile-rules');
    await nextBuilder();
    await fill(data,['primaryFact']);
    await click('#builder-back');
    for (const key of ['post','group']) {
      const changeScope = () => set('#builder-'+key,'Other');
      await confirmAction(false,changeScope);
      for (const id of ['post','group','domain','oldCodes','newCodes',...sourceClauses,'primaryFact']) {
        assert.equal(await js("document.querySelector('#builder-"+id+"').value"),data[id],id);
      }
      await confirmAction(true,changeScope);
      assert.equal(await js("document.querySelector('#builder-"+key+"').value"),'Other');
      for (const id of ['domain','oldCodes','newCodes',...sourceClauses,'primaryFact']) {
        assert.equal(await js("document.querySelector('#builder-"+id+"').value"),'',id);
      }
      await nextBuilder();
      assert.match(await js("document.querySelector('#builder-progress').innerText"),/Step 2/);
      await fill(data,['post','group','domain','oldCodes','newCodes',...sourceClauses]);
      await nextBuilder();
      await fill(data,['primaryFact']);
      if (key === 'post') await click('#builder-back');
    }
    await nextBuilder();
    assert.equal(await js("document.querySelector('#builder-use').disabled"),false);
    assert.match(await js("document.querySelector('#builder-preview').innerText"),/A, C → B, C/);
    assert.doesNotMatch(await js("document.querySelector('#builder-preview').innerText"),/March|Application submission date/);
    await shot('guided-mobile-review');
    await click('#builder-use');
    assert.deepEqual(await rowStatus('primary'),['unknown','unknown','unresolved']);
    await set('#fact-post','NT-4'); await set('#fact-group','Vision');
    await set('#fact-primary','B');
    assert.deepEqual(await rowStatus('primary'),['unmet','met','gained']);
    await js("document.querySelector('#results').scrollIntoView({block:'start',behavior:'instant'})");
    await shot('guided-mobile-gain');
    await set('#fact-primary','A');
    assert.deepEqual(await rowStatus('primary'),['met','unmet','lost']);
    await js("document.querySelector('#results').scrollIntoView({block:'start',behavior:'instant'})");
    await shot('guided-mobile-impact');
    const activeLayout=await js("({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})");
    assert.ok(activeLayout.scroll<=activeLayout.width+1,JSON.stringify(activeLayout));
    assert.deepEqual(await js("[localStorage.length,sessionStorage.length,document.cookie]"),[0,0,'']);
  });
  await run('guided mobile example and hostile text review: source claims stay literal and cancellation preserves active case',async()=>{
    await click('#builder-open');
    await click('#builder-example');
    await set('#builder-title','<img src=x onerror="window.injected=true">');
    await nextBuilder();
    await set('#builder-originalClause','<script>window.injected=true</script>');
    await nextBuilder(); await nextBuilder();
    assert.equal(await js("document.querySelector('#builder-use').disabled"),false);
    assert.match(await js("document.querySelector('#builder-preview').innerText"),/<img src=x/);
    assert.match(await js("document.querySelector('#builder-preview').innerText"),/<script>window.injected=true/);
    assert.equal(await js("Boolean(window.injected)||Boolean(document.querySelector('#builder-preview img,#builder-preview script'))"),false);
    await shot('guided-mobile-literal');
    await js(`(()=>{
      const previous = window.confirm;
      try {
        window.confirm = () => false;
        document.querySelector('#builder-discard').click();
        if (!document.querySelector('#builder-dialog').open) throw Error('Discard was cancelled');
        window.confirm = () => true;
        document.querySelector('#builder-discard').click();
      } finally {
        window.confirm = previous;
      }
    })()`);
    assert.equal(await js("document.querySelector('#builder-title').value"),'');
    assert.deepEqual(await rowStatus('primary'),['met','unmet','lost']);
    assert.match(await js("document.querySelector('#case-heading').innerText"),/Northbank technician/);
  });
  await run('guided declared source URLs remain user claims and are rendered securely',async()=>{
    await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
    await click('#builder-open');
    await fillDeadline({title:'Test-only declared-source case',origin:'official',
      originalUrl:'https://example.org/original',amendmentUrl:'https://example.org/amendment'});
    assert.equal(await js("document.querySelector('#builder-use').disabled"),false);
    assert.match(await js("document.querySelector('#builder-preview').innerText"),/source claims are declared and unverified/);
    await click('#builder-use');
    assert.match(await js("document.querySelector('#case-heading').innerText"),/user-supplied sources unverified/);
    assert.deepEqual(await js("Array.from(document.querySelectorAll('#history a'),a=>[a.href,a.target,a.rel])"),
      [['https://example.org/original','_blank','noopener noreferrer'],['https://example.org/amendment','_blank','noopener noreferrer']]);
    assert.match(await js("document.querySelector('#history').textContent"),/Declared official/);
  });
  await run('guided predicates are explicit at creation, review and candidate entry',async()=>{
    await click('#builder-open');
    try {
      await click('#builder-example');
      await nextBuilder();
      const rules = await js("document.querySelector('.builder-step:not([hidden])').innerText");
      assert.match(rules,/on or before/i);
      assert.match(rules,/status on a date/i);
      await nextBuilder(); await nextBuilder();
      const review = await js("Array.from(document.querySelectorAll('.builder-review-rule'),e=>e.innerText)");
      assert.equal(review.length,3);
      for (const rule of review) assert.match(rule,/on or before.*calendar date/i);
      await click('#builder-use');
      const facts = await js("Array.from(document.querySelectorAll('#facts input'),e=>document.getElementById(e.getAttribute('aria-describedby'))?.innerText)");
      assert.equal(facts.length,3);
      for (const hint of facts) {
        assert.match(hint,/on or before/i);
        assert.match(hint,/exact times/i);
      }
      await expand('#conditions');
      assert.match(await js("document.querySelector('#impact-list [data-row=dependent] summary').innerText"),/calendar date/i);
    } finally {
      if (await js("document.querySelector('#builder-dialog').open")) await click('#builder-close');
    }
  });
  await run('guided official claims stay unverified in evidence, download, reimport and bundled-ID collision',async()=>{
    await click('#builder-open');
    try {
      await fillDeadline({title:'Declared-source round-trip',origin:'official',
        originalUrl:'https://example.org/original',amendmentUrl:'https://example.org/amendment'});
      assert.equal(await js("document.querySelector('#builder-use').disabled"),false);
      const reviewLabels = await js("Array.from(document.querySelectorAll('#builder-preview .evidence small'),e=>e.innerText)");
      assert.equal(reviewLabels.length,2);
      assert.ok(reviewLabels.every(s=>/declared official.*unverified/i.test(s)));
      await click('#builder-use');
    } finally {
      if (await js("document.querySelector('#builder-dialog').open")) await click('#builder-close');
    }
    const verifyEvidence = async () => {
      await expand('#rule-section');
      await click('#rule-list [data-row=primary] summary');
      await wait("document.querySelector('#rule-list [data-row=primary] .detail-body')");
      const labels = await js("Array.from(document.querySelectorAll('#rule-list [data-row=primary] .evidence small'),e=>e.innerText)");
      assert.ok(labels.length >= 2);
      assert.ok(labels.every(s=>/unverified/i.test(s)),JSON.stringify(labels));
    };
    await verifyEvidence();
    await datesFacts();
    const claimDirectory=path.join(output,'declared-source');
    await mkdir(claimDirectory,{recursive:true});
    await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:claimDirectory});
    await click('#case-heading button');
    const claimFile=path.join(claimDirectory,'noticepatch-guided-case.json');
    let data;
    for(let i=0;i<60;i++) {
      try { data=JSON.parse(await readFile(claimFile,'utf8')); break; } catch {}
      await sleep(100);
    }
    assert.ok(data,'Official-claim JSON download not found');
    assert.ok(!Object.hasOwn(data,'facts'));
    await click('#import-open');
    const {root}=await send('DOM.getDocument');
    const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#import-file'});
    await send('DOM.setFileInputFiles',{nodeId,files:[claimFile]});
    await wait("!document.querySelector('#import-use').disabled");
    assert.match(await js("document.querySelector('#import-preview').innerText"),/Declared official.*unverified/i);
    await click('#import-use');
    assert.match(await js("document.querySelector('#case-heading').innerText"),/Imported.*unverified/i);
    await verifyEvidence();
    assert.deepEqual(await rowStatus('primary'),['unknown','unknown','unresolved']);
    await datesFacts();
    await compareAll(data,guidedProfile);
    await activateImport({...data,id:cgl.id,title:cgl.title});
    assert.match(await js("document.querySelector('#case-heading').innerText"),/Imported.*unverified/i);
    assert.equal(await js("document.querySelector('#profile-picker').checkVisibility()"),false);
    await verifyEvidence();
    await choose(cgl.id);
    assert.match(await js("document.querySelector('#case-heading').innerText"),/Historical example/);
    await expand('#rule-section');
    await click('#rule-list [data-row=application] summary');
    await wait("document.querySelector('#rule-list [data-row=application] .detail-body')");
    const labels = await js("Array.from(document.querySelectorAll('#rule-list [data-row=application] .evidence small'),e=>e.innerText)");
    assert.ok(labels.length >= 2 && labels.every(s=>s==='Manually normalized source'));
  });
  await run('RCF reviewed non-SSC example preserves source and independent candidate outcomes',async()=>{
    await choose(rcf.id);
    await set('#profile-picker','0');
    assert.match(await js("document.querySelector('#case-heading').innerText"),/Historical example.*source-reviewed/);
    assert.deepEqual(await rowStatus('application-timing'),['unmet','met','gained']);
    assert.deepEqual(await rowStatus('education-timing'),['unmet','met','gained']);
    await compareAll(rcf,presets[rcf.id][0].facts);
    await expand('#rule-section');
    const schedule = await js("Array.from(document.querySelectorAll('#rule-list [data-row=application-window] summary .value'), e=>e.innerText)");
    assert.deepEqual(schedule,[
      '8 Aug 2026, 08:00 IST → 24 Aug 2026, 17:00 IST',
      '8 Aug 2026, 08:00 IST → 10 Sep 2026, 17:00 IST'
    ]);
    assert.equal(await js("document.querySelector('#rule-list [data-row=age-reference] summary > .pill').innerText"),'Unchanged');
    assert.equal(await js("document.querySelector('#impact-list [data-row=age-reference]')"),null);
    await click('#history-section > summary');
    const scope = await js("document.querySelector('#case-scope').innerText");
    assert.match(scope,/retrieved advertisement/i);
    assert.match(scope,/version history.*unverified/i);
    assert.match(scope,/portal continuity.*posting time.*unverified/i);
    await click('#history-section > summary');
    await click('#rule-list [data-row=age-reference] summary');
    await wait("document.querySelector('#rule-list [data-row=age-reference] .detail-body')");
    assert.match(await js("document.querySelector('#rule-list [data-row=age-reference]').innerText"),/Age reckoning date.*reference only/is);
    assert.match(await js("document.querySelector('#rule-list [data-row=age-reference]').innerText"),/Point 1/i);
    await js("window.scrollTo({top:0,behavior:'instant'})");
    await shot('desktop-rcf');
    await set('#profile-picker','1');
    assert.deepEqual(await rowStatus('application-timing'),['met','met','unchanged']);
    assert.deepEqual(await rowStatus('education-timing'),['met','met','unchanged']);
    await set('#profile-picker','2');
    assert.deepEqual(await rowStatus('application-timing'),['unmet','unmet','unchanged']);
    assert.deepEqual(await rowStatus('education-timing'),['unmet','unmet','unchanged']);
    await compareAll(rcf,presets[rcf.id][2].facts);
  });
  await run('RCF exact file imports as unverified with fresh local facts and preparation guide',async()=>{
    await click('#import-open');
    assert.match(await js("document.querySelector('#import-dialog').innerText"),/Codex-assisted proposals/);
    const guide = await js("document.querySelector('#import-dialog a[href$=\"notice-normalization.md\"]').href");
    assert.equal(guide,new URL('docs/notice-normalization.md',projectUrl).href);
    const guideResponse = await js("fetch(" + JSON.stringify(guide) + ").then(async r=>({ok:r.ok,body:await r.text()}))");
    assert.equal(guideResponse.ok,true);
    assert.match(guideResponse.body,/Codex-assisted notice preparation/);
    await js(`new Promise(resolve => {
      const dialog = document.querySelector('#import-dialog');
      dialog.addEventListener('close',() => resolve(true),{once:true});
      document.querySelector('#import-close').click();
      document.querySelector('#import-open').click();
      const file = document.querySelector('#import-file');
      const transfer = new DataTransfer();
      transfer.items.add(new File([${JSON.stringify(JSON.stringify(rcf))}],'rcf.json',{type:'application/json'}));
      file.files = transfer.files;
      file.dispatchEvent(new Event('change'));
    })`);
    assert.equal(await js("document.querySelector('#import-file').files.length"),1);
    await wait("!document.querySelector('#import-use').disabled");
    const {root}=await send('DOM.getDocument');
    const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#import-file'});
    await send('DOM.setFileInputFiles',{nodeId,files:[path.join(repo,'cases','rcf-mt-2026.json')]});
    await wait("!document.querySelector('#import-use').disabled");
    assert.match(await js("document.querySelector('#import-preview').innerText"),/Declared official.*unverified/i);
    await click('#import-use');
    assert.match(await js("document.querySelector('#case-heading').innerText"),/Imported.*unverified/i);
    assert.deepEqual(await rowStatus('application-timing'),['unknown','unknown','unresolved']);
    assert.deepEqual(await rowStatus('education-timing'),['unknown','unknown','unresolved']);
    await set('#fact-qualification-attained','2026-08-01');
    await set('#fact-application-at','2026-09-10T17:00');
    await compareAll(rcf,presets[rcf.id][0].facts);
    for (const [instant,expected] of [
      ['2026-08-08T07:59:59',['unmet','unmet','unchanged']],
      ['2026-08-08T08:00:00',['met','met','unchanged']],
      ['2026-08-24T17:00:00',['met','met','unchanged']],
      ['2026-08-24T17:00:01',['unmet','met','gained']],
      ['2026-09-10T17:00:01',['unmet','unmet','unchanged']],
      ['', ['unknown','unknown','unresolved']]
    ]) {
      await set('#fact-application-at',instant);
      assert.deepEqual(await rowStatus('application-timing'),expected);
    }
    await set('#fact-application-at','2026-09-10T17:00');
    await click('#impact-list [data-row=education-timing] summary');
    await wait("document.querySelector('#impact-list [data-row=education-timing] .detail-body')");
    assert.match(await js("document.querySelector('#impact-list [data-row=education-timing]').innerText"),/User-declared official source.*unverified/i);
    assert.deepEqual(await js("[localStorage.length,sessionStorage.length]"),[0,0]);
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await js("window.scrollTo({top:0,behavior:'instant'})");
    await shot('mobile-rcf-import');
    await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  });
  await run('applicant guidance: missing answers, unknown by choice, help focus and reset cancellation',async()=>{
    await navigate(projectUrl);
    await keyboardActivate('#help-open');
    assert.equal(await js("document.activeElement.id"),'help-close');
    await key('Escape','Escape',27);
    await wait("document.activeElement.id==='help-open'");
    await keyboardActivate('[data-fact=submission] .field-help summary');
    await keyboardActivate('[data-fact=submission] .unsure');
    assert.match(await js("document.querySelector('#impact-summary').textContent"),/Marked unknown/);
    assert.deepEqual(await rowStatus('application-timing'),['unknown','unknown','unresolved']);
    await keyboardActivate('#result-help');
    await keyboardActivate('#help-body .advice button');
    assert.equal(await js('document.activeElement.id'),'fact-payment');
    await set('#fact-submission','2026-06-24T12:00');
    assert.doesNotMatch(await js("document.querySelector('#impact-summary').textContent"),/Marked unknown/);
    await set('#profile-picker','0');
    await set('#fact-submission','2026-06-23T12:00');
    await confirmAction(false,()=>click('#profile button'));
    assert.deepEqual(await rowStatus('application-timing'),['unmet','unmet','unchanged']);
    await confirmAction(true,()=>click('#profile button'));
    await compareAll(cgl,presets[cgl.id][0].facts);
    await set('#profile-picker','blank');
    await confirmAction(false,()=>click('#clear'));
    assert.equal(await js("document.querySelector('#fact-submission').value"),'2026-06-24T12:00');
    await keyboardActivate('#result-help');
    await keyboardActivate('#help-body .more-actions summary');
    await keyboardActivate('#help-body .more-actions[open] button');
    assert.equal(await js('document.activeElement.id'),'fact-payment');
    await confirmAction(true,()=>click('#clear'));
    assert.equal(await js("document.querySelector('#help-body').textContent"),'');
    assert.equal(await js("document.querySelector('#fact-submission').value"),'');
  });
  await run('mobile demo lands on the verdict, compares the gap and opens the cited amendment',async()=>{
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await navigate(projectUrl);
    await keyboardActivate('.try-example');
    const location = await js("document.querySelector('#impact-title').getBoundingClientRect().top");
    assert.ok(location>=0 && location<120,'Result heading must be visible near top');
    assert.match(await js("document.querySelector('#impact-summary').innerText"),/3 newly met.*1 no longer met/);
    await keyboardActivate('.result-line button:last-of-type');
    assert.match(await js("document.querySelector('#impact-summary').innerText"),/fell in the gap/);
    await keyboardActivate('#impact-summary .advice.unmet button');
    await wait("document.querySelector('#impact-list .comparison[open] .evidence')");
    assert.equal(await js('document.activeElement.parentElement.dataset.row'),'application-timing');
    assert.match(await js("document.querySelector('#impact-list .comparison[open]').innerText"),/§3/);
    await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  });
  await run('guided assistance follows the current scope, code, source gap and competing claims',async()=>{
    await choose(selection.id);
    await set('#profile-picker','0');
    for (const [code,label] of [['BL','Newly met'],['BA','No longer met'],['OL','Still met'],['D','Code outside this check'],['','Answer needed']]) {
      await set('#fact-code',code);
      await keyboardActivate('#result-help');
      assert.ok(await js("document.querySelector('#help .advice').innerText.includes("+JSON.stringify(label)+")"));
      assert.doesNotMatch(await js("document.querySelector('#help').innerText"),/Fee timing|June noon/);
      if (code) await keyboardActivate('#help-close');
      else {
        await keyboardActivate('#help .advice button');
        assert.equal(await js('document.activeElement.id'),'fact-code');
      }
    }
    await choose(driver.id);
    await set('#profile-picker','2');
    await keyboardActivate('#result-help');
    assert.match(await js("document.querySelector('#help').innerText"),/Opening time unspecified on 31 Oct/);
    await keyboardActivate('#help-close');
    await choose(synthetic.id);
    await set('#profile-picker','0');
    await keyboardActivate('#result-help');
    assert.match(await js("document.querySelector('#help').innerText"),/A proposes 15 Jun.*B proposes 20 Jun/);
    await keyboardActivate('#help-close');
    await compareAll(synthetic,presets[synthetic.id][0].facts);
    assert.deepEqual(await js("(async()=>[localStorage.length,sessionStorage.length,document.cookie,await indexedDB.databases(),await caches.keys()])()"),[0,0,'',[],[]]);
  });
  await run('no page errors, failed assets, or unexpected external requests',async()=>{
    await sleep(150);
    assert.deepEqual(errors,[]);
    const allowedBase = deployed ? projectUrl : origin+'/';
    assert.deepEqual(requestMethods.filter(request => {
      if (request.url.startsWith('data:') || request.url.startsWith('blob:'+origin+'/')) return false;
      return !request.url.startsWith(allowedBase) || !['GET','HEAD'].includes(request.method) || request.hasPostData || !!new URL(request.url).search;
    }),[]);
  });
  await send('Browser.close').catch(()=>{});
} catch(e) {
  results.push({name:'browser harness',pass:false,error:String(e.stack ?? e)});
  process.exitCode=1;
} finally {
  if(ws) ws.close();
  browser.kill();
  if (!deployed) server.close();
  await writeFile(path.join(output,'results.json'),JSON.stringify(summary,null,2)+'\n');
  log(JSON.stringify({product:summary.browser?.product,walkthroughMs:summary.walkthroughMs,passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length,errors:errors.length,requests:requests.length}));
  if(results.some(r=>!r.pass)) process.exitCode=1;
}
