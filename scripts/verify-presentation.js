import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
const port=4173, base=process.env.PREVIEW_URL||'http://127.0.0.1:'+port;
const server=process.env.PREVIEW_URL?null:spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'ignore'});
let browser,checks=0; const errors=[],results=[];
const check=(condition,message)=>{assert.ok(condition,message);checks++;};
try {
 await mkdir('screenshots',{recursive:true});
 let ready=false;for(let i=0;i<120;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{};if(server&&server.exitCode!==null)throw Error('Preview exited');await delay(250)}check(ready,'preview ready');
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const avatars={'DariaLimarenko.png':'f04b8baad62f6b9df2f3e3af74d5ec886a3533db','Sqizeeeeee.png':'fe94aadc8312be950ddbdad44cac3568ce46b38f','gregkorneev.jpg':'14c9dc85b09e6d7fc8e6308b401969f2e52419c1','kseniyastegantseva.png':'c35cfc0ba063a2b104043f246f915de9b8e2ae6a','tagooc.png':'c2a158f7c9e373f64b67995f0db9c741c2a66f20'};
 for(const [name,sha] of Object.entries(avatars)){const b=await readFile('public/assets/team/'+name);check(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===sha,'original avatar '+name)}
 for(const [width,height] of [[1920,1080],[1600,900],[1366,768]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
   await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('data:')?r.continue():r.abort());
   await page.goto(base,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.deck?.isReady());
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
   const info=await page.evaluate(()=>({slides:document.querySelectorAll('.slides>section').length,notes:[...document.querySelectorAll('.slides>section aside.notes')].filter(n=>n.textContent.trim()).length,images:[...document.images].filter(x=>!x.complete||!x.naturalWidth).length,roles:[...document.querySelectorAll('.team-info')].map(n=>n.textContent)}));
   check(info.slides===13,'13 slides');check(info.notes===13,'13 notes');check(info.images===0,'no broken images');
   for(const [name,role] of [["Корнеев Григорий Ильич","Team Lead, System Architect"],["Олейник Владимир Дмитриевич","Python SDK Developer"],["Шебордаев Андрей Дмитриевич","AI Agent Developer"],["Стеганцева Ксения Михайловна","QA Engineer"],["Лимаренко Дарья Алексеевна","Full-Stack Developer"]])check(info.roles.some(r=>r.includes(name)&&r.includes('Роль: '+role)),'role assignment '+name);
   for(let i=0;i<13;i++){
     await page.evaluate(i=>{window.deck.slide(i,0,999);window.deck.layout()},i);await page.waitForTimeout(100);
     const state=await page.evaluate(()=>{const s=window.deck.getCurrentSlide(),r=s.getBoundingClientRect();const issues=[...s.querySelectorAll('h1,h2,.team-member,.demo-callout,.chart-panel,.release-grid pre,.developer-strip,.comparison figure,.revision-card,.strategy-legend,.final-next')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&(b.left<r.left-3||b.right>r.right+3||b.top<r.top-3||b.bottom>r.bottom+3)}).map(e=>e.className||e.tagName);return{number:s.dataset.slideNumber,issues}});
     check(state.number===String(i+1),'slide number '+(i+1));
     check(await page.locator('.slides>section.present .page').textContent()===String(i+1).padStart(2,'0')+' / 13','page counter '+(i+1));check(!state.issues.length,'overflow slide '+(i+1)+' '+state.issues.join(','));
     const [slideBackground, canvasBackground]=await page.evaluate(()=>[
       getComputedStyle(window.deck.getCurrentSlide()).backgroundColor,
       getComputedStyle(document.querySelector('.reveal'),'::before').backgroundColor,
     ]);
     check(slideBackground==='rgb(229, 230, 225)'&&canvasBackground===slideBackground,'light background on slide '+(i+1));
     await page.screenshot({path:'screenshots/'+width+'-slide-'+String(i+1).padStart(2,'0')+'.png'});
   }
   await page.evaluate(()=>window.deck.slide(10,0,999));await page.waitForTimeout(200);
   const bars=await page.evaluate(()=>[...document.querySelectorAll('.data-row')].map(el=>({value:Number(el.dataset.value),ratio:el.querySelector('.bar-fill').getBoundingClientRect().width/el.querySelector('.bar-track').getBoundingClientRect().width})));
   check(bars.map(x=>x.value).join(',')==='16.7,100,100,0,12.5,12.5,25,62.5,62.5','experiment values');
   for(const b of bars)check(Math.abs(b.ratio-b.value/100)<.015,'chart geometry '+b.value);
   const routes=await page.evaluate(()=>window.architectureRoutes.map(r=>({label:r.label,edges:r.edges.map(e=>{const p=document.querySelector('#edge-'+e.replace(/^-/,'') );return p?{from:e.startsWith('-')?p.dataset.to:p.dataset.from,to:e.startsWith('-')?p.dataset.from:p.dataset.to}:null})})));
   check(routes.length===12,'twelve architecture steps');
   const graph=await page.evaluate(()=>({roles:[...document.querySelectorAll('[data-role]')].map(e=>e.dataset.role),dag:[...document.querySelectorAll('[data-dag-from]')].map(e=>e.dataset.dagFrom+'>'+e.dataset.dagTo),nodes:[...document.querySelectorAll('[data-node]')].map(e=>e.dataset.node),labels:document.querySelector('[data-architecture]').textContent}));
   check(graph.roles.join(',')==='planner,executor,analyst,reviewer','four roles');
   check(graph.dag.join(',')==='planner>executor,planner>analyst,executor>reviewer,analyst>reviewer,planner>reviewer','exact DEMO-02 DAG');
   for(const node of ['legacy','retrieval','rules','checkpoint','sdk','central','sqlite'])check(graph.nodes.includes(node),'architecture node '+node);
   check(graph.labels.includes('данные — через память'),'dependency semantics');
   check(graph.labels.includes('только при выборе Ollama'),'optional models');
   await page.evaluate(()=>window.deck.slide(3,0,999));
   const archFont=await page.locator('.architecture-v3 .arch4-sub').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
   check(archFont>=16,'architecture subtitles at least 16 SVG units');
   check(await page.locator('.strategy-legend').textContent().then(s=>s.includes('без истории')&&s.includes('текстовая история')&&s.includes('типизированная память SDK')),'research strategy legend');
   check(await page.locator('.final-next').textContent().then(s=>s.includes('SDK-04')&&s.includes('реальным метаграфовым хранилищем')),'explicit integration boundary');
   check(await page.locator('section[data-slide-number="7"]').textContent().then(s=>s.includes('если их результаты подтверждены')&&!s.includes('4 задачи:')),'resume caption clarified');
   check(await page.locator('section[data-slide-number="5"]').textContent().then(s=>s.includes('Python 3.9+')&&s.includes('Сохранение состояния Mock (опция)')),'stack captions');
   for(const r of routes){check(r.edges.every(Boolean),'existing paths '+r.label);for(let i=1;i<r.edges.length;i++)check(r.edges[i-1].to===r.edges[i].from,'continuous nodes '+r.label)}
   await page.evaluate(()=>window.deck.slide(12,0,999));await page.waitForTimeout(150);
   const qr=PNG.sync.read(await page.locator('section[data-slide-number="13"] img.qr').screenshot());
   check(jsQR(Uint8ClampedArray.from(qr.data),qr.width,qr.height)?.data==='https://github.com/gregkorneev-BMSTU/python_sdk_AI-agent','QR');
   results.push({width,height,slides:13});await page.close();
 }
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.goto(base,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.deck?.isReady());
 await page.evaluate(()=>window.deck.slide(3,0,-1));await page.waitForTimeout(900);
 await page.evaluate(()=>window.deck.nextFragment());await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-architecture]').dataset.trace||'[]').some(t=>t.kind==='end'));
 await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-architecture]').dataset.trace||'[]').some(t=>t.edge==='input'&&t.kind==='end'));
 const trace=await page.evaluate(()=>JSON.parse(document.querySelector('[data-architecture]').dataset.trace||'[]'));
 check(trace.some(t=>t.edge==='input'&&t.kind==='start'),'packet begins at application');
 check(trace.some(t=>t.edge==='input'&&t.kind==='end'),'packet reaches WorkflowEngine');
 await page.evaluate(()=>window.deck.slide(3,0,1));
 await page.evaluate(()=>window.deck.nextFragment());
 await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-architecture]').dataset.trace||'[]').some(t=>t.edge==='engine-runner'&&t.kind==='end'));
 check(await page.locator('[data-architecture]').getAttribute('data-step')==='3','RoleRunner after initial checkpoint');
 // Verify the return-to-caller path, not only the first fragment.
 await page.evaluate(()=>window.deck.slide(3,0,8));
 await page.evaluate(()=>window.deck.nextFragment());
 await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-architecture]').dataset.trace||'[]').some(t=>t.edge==='-input'&&t.kind==='end'));
 check(await page.locator('[data-architecture]').getAttribute('data-step')==='10','result returned on stage 10');
 await page.evaluate(()=>window.deck.slide(3,0,0));
 await page.evaluate(()=>window.deck.prevFragment());await page.waitForTimeout(100);
 check(await page.locator('[data-architecture]').getAttribute('data-step')==='0','reverse navigation');
 await page.evaluate(()=>window.deck.slide(4));await page.waitForTimeout(100);
 await page.close();
 check(errors.length===0,'browser errors '+errors.join('; '));
 console.log(JSON.stringify({checks,results,errors},null,2));
 await writeFile('screenshots/verification.json',JSON.stringify({checks,results,errors},null,2));
} catch(error){await writeFile('screenshots/verification.json',JSON.stringify({checks,results,errors,error:String(error)},null,2)).catch(()=>{});throw error}
finally{await browser?.close();server?.kill()}
