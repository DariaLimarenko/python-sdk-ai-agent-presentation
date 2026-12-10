import { chromium } from 'playwright';
import { mkdtemp, copyFile, readdir, readFile, rm } from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

 const dir=await mkdtemp(path.join(tmpdir(),'sdk05-single-html-'));
 const file=path.join(dir,'presentation.html');
 let browser;
 try {
  await copyFile('presentation.html',file);
  assert.deepEqual(await readdir(dir),['presentation.html']);
  const html=await readFile(file,'utf8');
  assert(!/<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(html));
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const context=await browser.newContext({offline:true,viewport:{width:1600,height:900},reducedMotion:'reduce'});
  const errors=[],external=[];
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  context.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  const page=await context.newPage();
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(()=>window.deck?.isReady());
  const info=await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));return {slides:document.querySelectorAll('.slides>section').length,notes:document.querySelectorAll('aside.notes').length,allInline:[...document.images].every(i=>i.src.startsWith('data:')),fonts:document.fonts.check('24px "Inter Variable"')}});
  assert.equal(info.slides,14);assert.equal(info.notes,14);assert(info.allInline);assert(info.fonts);
  for(const [name,role] of [["Корнеев Григорий Ильич","Team Lead, System Architect"],["Олейник Владимир Дмитриевич","Python SDK Developer"],["Шебордаев Андрей Дмитриевич","AI Agent Developer"],["Стеганцева Ксения Михайловна","QA Engineer"],["Лимаренко Дарья Алексеевна","Full-Stack Developer"]])assert(await page.locator('.team-info').filter({hasText:name}).textContent().then(s=>s.includes('Роль: '+role)),name+' role');
  for(let i=0;i<14;i++){
   await page.evaluate(i=>window.deck.slide(i,0,999),i);
   assert.equal(await page.evaluate(()=>window.deck.getCurrentSlide().dataset.slideNumber),String(i+1));
  }
  await page.evaluate(()=>window.deck.slide(3,0,-1));
  await page.evaluate(()=>window.deck.nextFragment());
  assert.equal(await page.locator('[data-architecture]').getAttribute('data-step'),'1');
  await page.evaluate(()=>window.deck.prevFragment());
  assert.equal(await page.locator('[data-architecture]').getAttribute('data-step'),'0');
  await page.evaluate(()=>window.deck.slide(4,0,999));
  const popupPromise=context.waitForEvent('page');
  await page.keyboard.press('s');
  const popup=await popupPromise;
  await popup.waitForFunction(()=>document.title.includes('Speaker View'));
  await popup.waitForFunction(()=>[...document.querySelectorAll('iframe')].length>=2);
  assert(popup.url().startsWith('about:'));
  await popup.close();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS standalone file:// offline: 14 slides, embedded images/fonts, architecture fragments, speaker window, zero HTTP requests.');
 } finally {await browser?.close();await rm(dir,{recursive:true,force:true})}
