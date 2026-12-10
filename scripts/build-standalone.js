import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

 const dist=path.resolve(process.argv[2]||'dist');
 const output=path.resolve(process.argv[3]||'presentation.html');
 const mime={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.gif':'image/gif','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'};
 async function dataURL(file){
  const bytes=await readFile(file);
  const kind=bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?'image/png':mime[path.extname(file).toLowerCase()];
  if(!kind)throw Error('Unsupported asset: '+file);
  return 'data:'+kind+';base64,'+bytes.toString('base64');
 }
 function inside(base,relative){
  const p=path.resolve(base,decodeURIComponent(relative));
  if(p!==dist&&!p.startsWith(dist+path.sep))throw Error('Asset outside dist: '+relative);
  return p;
 }
 function escapeScript(s){return s.replace(/<\/script/gi,'<\\/script');}
 async function inlineCSS(file){
  let css=await readFile(file,'utf8');
  const urls=[...css.matchAll(/url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/g)];
  const mapped=new Map();
  for(const [whole,,url] of urls){
   if(url.startsWith('data:')||url.startsWith('#'))continue;
   if(/^(?:[a-z]+:|\/\/)/i.test(url))throw Error('External CSS asset: '+url);
   if(!mapped.has(whole))mapped.set(whole,'url("'+await dataURL(inside(path.dirname(file),url))+'")');
  }
  css=css.replace(/url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/g,m=>mapped.get(m)||m);
  return css.replace(/<\/style/gi,'<\\/style');
 }
 const assets={};
 for(const folder of ['team','screenshots']){
  const dir=path.join(dist,'assets',folder);
  for(const item of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   if(!item.isFile())throw Error('Unexpected asset directory '+item.name);
   assets[folder+'/'+item.name]=await dataURL(path.join(dir,item.name));
  }
 }
 let html=await readFile(path.join(dist,'index.html'),'utf8');
 const scripts=[...html.matchAll(/<script\b[^>]*\bsrc="([^"\n]+)"[^>]*>\s*<\/script>/gi)];
 const styles=[...html.matchAll(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"\n]+)"[^>]*>/gi)];
 if(scripts.length!==1||styles.length!==1)throw Error('Expected exactly one JS bundle and one stylesheet');
 const [scriptTag,jsRef]=scripts[0], [styleTag,cssRef]=styles[0];
 let js=await readFile(inside(dist,jsRef),'utf8');
 // Fail closed rather than silently produce an incomplete file if the bundle changes.
 const helper=/\b([\w$]+)=>`\.\/assets\/\$\{\1\}`/g;
 const found=[...js.matchAll(helper)];
 if(found.length!==1)throw Error('Expected one presentation asset helper, found '+found.length);
 js=js.replace(helper,(_,arg)=>arg+'=>globalThis.__PRESENTATION_ASSETS__['+arg+']||(()=>{throw Error("Missing embedded asset: "+'+arg+')})()');
 // In-memory navigation avoids History API errors in file:// documents.
 const hashConfig=/(width:1920,height:1080,margin:\.04,hash:)!(?:0)/g;
 if([...js.matchAll(hashConfig)].length!==1)throw Error('Missing Reveal hash config');
 js=js.replace(hashConfig,'$1!1');
 const css=await inlineCSS(inside(dist,cssRef));
 html=html.replace(styleTag,()=>'<style>'+css+'</style>');
 html=html.replace(scriptTag,()=>'<script>globalThis.__PRESENTATION_ASSETS__='+escapeScript(JSON.stringify(assets))+';</script>\n<script type="module">'+escapeScript(js)+'</script>');
 await writeFile(output,html,'utf8');
 console.log('Standalone: '+output+' · '+Buffer.byteLength(html)+' bytes · '+Object.keys(assets).length+' images');
