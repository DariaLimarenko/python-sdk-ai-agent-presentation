import { gsap } from 'gsap';

 const edges=[
 ['input','demo','engine','M220 73 H270'],['engine-runner','engine','runner','M520 73 H580'],
 ['runner-chat','runner','chat','M820 73 H900'],['chat-ollama','chat','ollama','M1120 73 H1250'],
 ['engine-cp','engine','checkpoint','M395 116 V185'],['demo-rules','demo','rules','M120 116 V185'],
 ['runner-context','runner','context','M700 116 V185'],
 ['context-embeddings','context','embeddings','M820 228 H900'],['embeddings-ollama','embeddings','ollama','M1120 228 H1190 V94 H1250'],
 ['context-memory','context','memory','M700 271 V315 H420 V345'],
 ['runner-memory','runner','memory','M580 95 H548 V325 H380 V345'],
 ['cp-memory','checkpoint','memory','M395 271 V345'],
 ['rules-memory','rules','memory','M120 271 V385 H270'],
 ['memory-sdk','memory','sdk','M520 390 H580'],['sdk-api','sdk','api','M820 390 H900'],['api-mock','api','mock','M1120 390 H1250'],
 ['mock-disk','mock','sqlite','M1375 435 V475'],['api-real','api','central','M1010 435 V475']
 ];
 const nodes=[
 ['demo',20,30,200,86,'Web Demo / CLI','задача / результат',''],
 ['engine',270,30,250,86,'WorkflowEngine','DAG · планировщик',''],
 ['runner',580,30,240,86,'RoleRunner','входы · валидация',''],
 ['chat',900,30,220,86,'ChatModel','OllamaModel / Mock',''],
 ['ollama',1250,30,250,86,'Ollama','внешний сервис · опция',''],
 ['rules',20,185,200,86,'Consolidator','решение оператора',''],
 ['checkpoint',270,185,250,86,'Checkpoint','снимок запуска',''],
 ['context',580,185,240,86,'ContextBuilder','retrieval · бюджет',''],
 ['embeddings',900,185,220,86,'EmbeddingProvider','векторы · кэш',''],
 ['memory',270,345,250,90,'RunMemory','координаты · ревизии',''],
 ['sdk',580,345,240,90,'Python SDK','MetagraphClient · DTO','sdk-node'],
 ['api',900,345,220,90,'Storage API','OpenAPI · HTTP',''],
 ['mock',1250,345,250,90,'Mock Storage','локальные снимки в RAM',''],
 ['sqlite',1250,475,250,76,'SQLiteState','опциональный журнал',''],
 ['central',900,475,220,76,'Central Storage','будущая интеграция','future-node']
 ];
 const rd=['memory-sdk','sdk-api','api-mock','-api-mock','-sdk-api','-memory-sdk'];
 const architectureRoutes=[
 {label:'Задача поступает в WorkflowEngine; готовые роли передаются RoleRunner',edges:['input','engine-runner'],active:'runner'},
 {label:'Отбор контекста: область, тип, теги и ревизия проверяются до ранжирования',edges:['runner-context','context-memory',...rd,'-context-memory','-runner-context'],active:'context'},
 {label:'Опциональная векторизация допустимых записей через EmbeddingProvider и Ollama',edges:['context-embeddings','embeddings-ollama','-embeddings-ollama','-context-embeddings'],active:'embeddings'},
 {label:'Генеративная роль получает ответ выбранной модели; вычислительная роль может работать без неё',edges:['runner-chat','chat-ollama','-chat-ollama','-runner-chat'],active:'chat'},
 {label:'Точный handoff перечитывает сохранённые результаты предшественников',edges:['runner-memory',...rd,'-runner-memory'],active:'memory'},
 {label:'RoleRunner проверяет результат; отклонённый ответ не публикуется',edges:[],active:'runner'},
 {label:'Координатор фиксирует контрольную точку и ссылки на подтверждённые результаты',edges:['engine-cp','cp-memory',...rd,'-cp-memory','-engine-cp'],active:'checkpoint'},
 {label:'При настроенном state-path Mock сохраняет журнал SQLite',edges:['mock-disk','-mock-disk'],active:'sqlite'},
 {label:'Отдельный сценарий: оператор подтверждает правило, консолидация использует память и SDK',edges:['demo-rules','rules-memory',...rd,'-rules-memory','-demo-rules'],active:'rules'},
 {label:'Движок возвращает итог вызывающему приложению',edges:['-input'],active:'demo'}
 ];
 const architectureMarkup=`<div class="architecture architecture-v2" data-architecture><svg class="architecture-v2-svg" viewBox="0 0 1530 575" role="img" aria-label="Архитектура SDK-05: runtime, контекст, модели, SDK и альтернативные хранилища">
 <defs><marker id="arch-arrow-v2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="#6b7b7b"/></marker></defs>
 <g class="arch4-edges">${edges.map(([id,from,to,d])=>`<path id="edge-${id}" data-from="${from}" data-to="${to}" d="${d}" class="${id==='api-real'?'future-edge':''}"/>`).join('')}</g>
 ${nodes.map(([id,x,y,w,h,t,s,c])=>`<g class="arch4-node ${c}" data-node="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/><text x="${x+w/2}" y="${y+33}">${t}</text><text class="arch4-sub" x="${x+w/2}" y="${y+57}">${s}</text></g>`).join('')}
 <text class="arch4-note" x="20" y="550">AgentWorkflow (DEMO-01) сохранён как отдельный совместимый режим.</text><circle class="moving-packet" r="8"/>
 </svg><div class="arch-step-label" aria-live="polite">Архитектура SDK-05 · текущий локальный стенд</div><div class="arch-triggers">${architectureRoutes.map((_,i)=>`<span class="fragment" data-fragment-index="${i}"></span>`).join('')}</div></div>`;
 function createArchitecture(root,reduced){
   let tween;
   const packet=root.querySelector('.moving-packet');
   function destroy(){tween?.kill();tween=null;gsap.set(packet,{autoAlpha:0});}
   function setProgress(step,animate=false){
     destroy();step=Math.max(0,Math.min(architectureRoutes.length,step));root.dataset.step=step;
     const route=architectureRoutes[step-1];root.querySelector('.arch-step-label').textContent=route?.label||'Архитектура SDK-05 · текущий локальный стенд';
     root.querySelectorAll('[data-node]').forEach(n=>n.classList.toggle('active-node',n.dataset.node===route?.active));
     root.querySelectorAll('[data-from]').forEach(n=>n.classList.toggle('active-edge',route?.edges.some(e=>e.replace(/^-/,'')===n.id.slice(5))||false));
     root.dataset.route=route?.edges.join(',')||'';root.dataset.trace='[]';
     if(!animate||reduced.matches||!route?.edges.length)return;
     const pos={p:0},trace=[];let previous=null;
     const tl=gsap.timeline({onComplete:()=>gsap.set(packet,{autoAlpha:0})});tl.set(packet,{autoAlpha:1});
     for(const edge of route.edges){
       const reverse=edge.startsWith('-'),id=reverse?edge.slice(1):edge,path=root.querySelector('#edge-'+id),length=path.getTotalLength(),first=path.getPointAtLength(reverse?length:0),last=path.getPointAtLength(reverse?0:length);
       if(previous&&Math.hypot(previous.x-first.x,previous.y-first.y)>.1)tl.to(packet,{attr:{cx:first.x,cy:first.y},duration:.09,ease:'none'});
       tl.call(()=>{pos.p=reverse?1:0;packet.setAttribute('cx',first.x);packet.setAttribute('cy',first.y);trace.push({edge,kind:'start',x:first.x,y:first.y});root.dataset.trace=JSON.stringify(trace);});
       tl.to(pos,{p:reverse?0:1,duration:.22,ease:'none',onUpdate(){const p=path.getPointAtLength(length*pos.p);packet.setAttribute('cx',p.x);packet.setAttribute('cy',p.y);},onComplete(){trace.push({edge,kind:'end',x:last.x,y:last.y});root.dataset.trace=JSON.stringify(trace);}});
       previous=last;
     }
     tween=tl;
   }
   return {setProgress,destroy};
 }

export { architectureMarkup, architectureRoutes, createArchitecture };
