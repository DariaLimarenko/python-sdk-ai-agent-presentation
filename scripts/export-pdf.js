import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
const port=4174,base=process.env.PREVIEW_URL||'http://127.0.0.1:'+port;
const server=process.env.PREVIEW_URL?null:spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'ignore'});
let browser;
try{
 let ready=false;for(let i=0;i<120;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{};if(server&&server.exitCode!==null)throw Error('Preview exited');await delay(250)}if(!ready)throw Error('Preview unavailable');
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.goto(base+'/?print-pdf',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.deck?.isReady());
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));document.querySelector('.arch-step-label').textContent='SDK-05 · текущий локальный стенд';window.deck.layout()});
 await page.addStyleTag({content:'@media print{html.print-pdf .reveal .slides section{top:0!important;left:0!important;width:100%!important;height:1122px!important;padding:72px 100px!important;background:#e5e6e1!important}html.print-pdf .reveal .slides section.dark-slide{background:#1c1c1e!important}html.print-pdf .reveal .dark-slide h2{color:#f5f5f5!important}}'});
 const out=process.env.PDF_OUTPUT||'python-sdk-ai-agent-presentation-sdk05.pdf';
 await page.pdf({path:out,width:'1920px',height:'1080px',printBackground:true,preferCSSPageSize:true,margin:{top:'0px',right:'0px',bottom:'0px',left:'0px'}});
 const pdf=await PDFDocument.load(await readFile(out));if(pdf.getPageCount()!==14)throw Error('Expected 14 pages, got '+pdf.getPageCount());
 console.log('PDF: '+pdf.getPageCount()+' pages');
}finally{await browser?.close();server?.kill()}
