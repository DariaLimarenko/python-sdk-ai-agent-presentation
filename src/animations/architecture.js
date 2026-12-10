import { gsap } from 'gsap';

const edges=[
 ['input','demo','engine','M140 98 V170'],
 ['legacy-input','demo','legacy','M255 63 H265 V155 H470 V170'],
 ['engine-runner','engine','runner','M280 201 H320 V301 H350','shared'],
 ['legacy-runner','legacy','runner','M470 232 V270','shared'],
 ['engine-cp','engine','checkpoint','M160 232 V270'],
 ['demo-rules','demo','rules','M20 63 H10 V441 H350'],
 ['runner-chat','runner','chat','M590 285 H615 V201 H950'],
 ['chat-ollama','chat','ollama','M1170 201 H1250','optional'],
 ['runner-context','runner','context','M590 301 H650'],
 ['context-retrieval','context','retrieval','M890 301 H950'],
 ['retrieval-embeddings','retrieval','embeddings','M1060 332 V365','optional'],
 ['embeddings-ollama','embeddings','ollama','M1170 396 H1365 V232','optional'],
 ['retrieval-memory','retrieval','memory','M1000 332 V350 H910 V455 H890'],
 ['runner-memory','runner','memory','M470 332 V385 H625 V435 H650'],
 ['cp-memory','checkpoint','memory','M280 301 H300 V478 H650'],
 ['rules-memory','rules','memory','M590 441 H650'],
 ['rules-sdk','rules','sdk','M470 472 V572 H650'],
 ['memory-sdk','memory','sdk','M770 490 V540'],
 ['sdk-mock','sdk','mock','M890 572 H950'],
 ['mock-disk','mock','sqlite','M1170 572 H1250','optional'],
 ['sdk-real','sdk','central','M890 590 H915 V647 H950','future']
];
const nodes=[
 ['demo',20,28,235,70,'Web Demo / Python','DemoApplication / вызов SDK','entry-node'],
 ['engine',40,170,240,62,'WorkflowEngine','DAG · планировщик',''],
 ['legacy',350,170,240,62,'AgentWorkflow','режим DEMO-01',''],
 ['runner',350,270,240,62,'RoleRunner','входы · валидация',''],
 ['checkpoint',40,270,240,62,'Checkpoint','состояние запуска',''],
 ['rules',350,410,240,62,'MemoryConsolidator','решение оператора',''],
 ['context',650,270,240,62,'ContextBuilder','сборка · бюджет',''],
 ['chat',950,170,220,62,'ChatModel','OllamaModel / MockChatModel',''],
 ['retrieval',950,270,220,62,'retrieval.retrieve','фильтрация · ранжирование',''],
 ['embeddings',950,365,220,62,'EmbeddingProvider','векторы · кэш',''],
 ['memory',650,425,240,65,'RunMemory','координаты · ревизии',''],
 ['sdk',650,540,240,65,'Python SDK','MetagraphClient · HTTP/DTO','sdk-node'],
 ['mock',950,540,220,65,'Mock Storage','локальные снимки в RAM',''],
 ['sqlite',1250,540,250,65,'SQLiteState','опциональный журнал',''],
 ['central',950,620,220,55,'Central Storage','будущая интеграция','future-node'],
 ['ollama',1250,170,250,62,'Ollama','chat / embed · опционально','']
];
const dagNodes=[
 ['planner',525,42,180,40,'Planner'],
 ['executor',815,13,180,37,'Executor'],
 ['analyst',815,72,180,37,'Analyst'],
 ['reviewer',1105,42,180,40,'Reviewer']
];
const dagEdges=[
 ['planner','executor','M705 55 H750 V31 H815'],
 ['planner','analyst','M705 69 H750 V91 H815'],
 ['executor','reviewer','M995 31 H1050 V55 H1105'],
 ['analyst','reviewer','M995 91 H1050 V69 H1105'],
 ['planner','reviewer','M615 82 V123 H1195 V82']
];
const roundTrip=['memory-sdk','sdk-mock','-sdk-mock','-memory-sdk'];
const architectureRoutes=[
 {label:'Задача поступает в WorkflowEngine; готовые роли используют общую логику RoleRunner.',edges:['input','engine-runner'],active:'runner',roles:['planner']},
 {label:'До выполнения ролей движок сохраняет контрольную точку запуска.',edges:['engine-cp','cp-memory',...roundTrip,'-cp-memory','-engine-cp'],active:'checkpoint',roles:['planner']},
 {label:'ContextBuilder запрашивает память: координата, тип, теги и ревизия проверяются до ранжирования.',edges:['runner-context','context-retrieval','retrieval-memory',...roundTrip,'-retrieval-memory','-context-retrieval','-runner-context'],active:'retrieval',roles:['planner']},
 {label:'Опционально: допустимые записи векторизуются через OllamaEmbeddingProvider; тестовый провайдер не вызывает Ollama.',edges:['context-retrieval','retrieval-embeddings','embeddings-ollama','-embeddings-ollama','-retrieval-embeddings','-context-retrieval'],active:'embeddings',roles:['planner']},
 {label:'Planner получает план через выбранную модель. Показан путь OllamaModel; MockChatModel не обращается к Ollama.',edges:['runner-chat','chat-ollama','-chat-ollama','-runner-chat'],active:'chat',roles:['planner']},
 {label:'RoleRunner валидирует результат; координатор сохраняет артефакт и контрольную точку через RunMemory.',edges:['engine-cp','cp-memory',...roundTrip,'-cp-memory','-engine-cp'],active:'checkpoint',roles:['planner']},
 {label:'Executor и Analyst могут работать параллельно; handoff перечитывает подтверждённый план по ID и ревизии.',edges:['runner-memory',...roundTrip,'-runner-memory'],active:'memory',roles:['executor','analyst']},
 {label:'Невалидный результат не публикуется. При resume завершённые роли проверяются, допустимые незавершённые роли выполняются снова.',edges:['engine-cp','cp-memory',...roundTrip,'-cp-memory','-engine-cp'],active:'checkpoint',roles:['executor','analyst']},
 {label:'Reviewer получает три проверенных входа: план, результат Executor и результат Analyst.',edges:['runner-memory',...roundTrip,'-runner-memory'],active:'memory',roles:['reviewer']},
 {label:'После проверки Reviewer координатор сохраняет результаты и возвращает EngineResult вызывающему приложению.',edges:['engine-cp','cp-memory',...roundTrip,'-cp-memory','-engine-cp','-input'],active:'demo',roles:['reviewer']},
 {label:'Отдельная опция хранения: при --state-path Mock сохраняет ревизии и метаданные в SQLite.',edges:['mock-disk','-mock-disk'],active:'sqlite',roles:[]},
 {label:'Отдельная операция: MemoryConsolidator читает эпизоды, а подтверждённое оператором правило записывает через SDK.',edges:['demo-rules','rules-memory',...roundTrip,'-rules-memory','rules-sdk','sdk-mock','-sdk-mock','-rules-sdk','-demo-rules'],active:'rules',roles:[]}
];
const architectureMarkup=`<div class="architecture architecture-v2 architecture-v3" data-architecture><svg class="architecture-v2-svg" viewBox="0 0 1530 690" role="img" aria-label="Архитектура SDK-05: DAG ролей, компоненты агентной подсистемы, клиент SDK и альтернативные хранилища">
<defs>
 <marker id="arch-arrow-v2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="#6b7b7b"/></marker>
 <marker id="dag-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10Z" fill="#6b7b7b"/></marker>
</defs>
<rect class="arch-region" x="290" y="2" width="1220" height="134" rx="14"/>
<text class="arch-region-title" x="310" y="33">СЦЕНАРИЙ DEMO-02</text>
<text class="arch-annotation" x="310" y="57">Зависимости DAG;</text>
<text class="arch-annotation" x="310" y="76">данные — через память.</text>
<text class="arch-annotation" x="1310" y="55">Executor и Analyst:</text>
<text class="arch-annotation" x="1310" y="75">независимые ветви</text>
<g class="dag-edges">${dagEdges.map(([from,to,d])=>`<path data-dag-from="${from}" data-dag-to="${to}" d="${d}"/>`).join('')}</g>
${dagNodes.map(([id,x,y,w,h,t])=>`<g class="arch4-node dag-role" data-role="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/><text x="${x+w/2}" y="${y+h/2+6}">${t}</text></g>`).join('')}
<rect class="arch-region" x="28" y="143" width="1165" height="369" rx="14"/>
<text class="arch-region-title" x="680" y="164">АГЕНТНАЯ ПОДСИСТЕМА · metagraph_sdk.agents</text>
<text class="arch-region-title" x="1250" y="160">ВНЕШНИЙ СЕРВИС</text>
<text class="arch-region-title" x="650" y="531">КЛИЕНТ SDK</text>
<text class="arch-region-title" x="950" y="531">ХРАНИЛИЩЕ · HTTP / OpenAPI 3.1</text>
<g class="arch4-edges">${edges.map(([id,from,to,d,c=''])=>`<path id="edge-${id}" data-from="${from}" data-to="${to}" d="${d}" class="${c==='future'?'future-edge':c==='optional'?'optional-edge':c==='shared'?'shared-edge':''}" ${id==='input'||id==='legacy-input'?'marker-start="url(#arch-arrow-v2)"':''}/>`).join('')}</g>
${nodes.map(([id,x,y,w,h,t,s,c])=>`<g class="arch4-node ${c}" data-node="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/><text x="${x+w/2}" y="${y+26}">${t}</text><text class="arch4-sub" x="${x+w/2}" y="${y+47}">${s}</text></g>`).join('')}
<text class="arch-annotation edge-label" x="303" y="194">общая</text>
<text class="arch-annotation edge-label" x="303" y="209">логика</text>
<text class="arch-annotation edge-label" x="1208" y="193">chat</text>
<text class="arch-annotation" x="1250" y="287">OllamaModel /</text>
<text class="arch-annotation" x="1250" y="305">OllamaEmbeddingProvider</text>
<text class="arch-annotation" x="1250" y="323">только при выборе Ollama</text>
<text class="arch-annotation edge-label" x="560" y="563">put_memory()</text>
<text class="arch-annotation" x="40" y="502">Отдельная операция консолидации</text>
<text class="arch-annotation" x="40" y="527">сплошная — используемая связь · пунктир — условная / будущая</text>
<text class="arch-annotation" x="40" y="548">Движки используют RoleRunner; стрелки не являются UML-наследованием.</text>
<text class="arch-annotation" x="40" y="569">Результат возвращается вызывающему коду (EngineResult / WorkflowResult).</text>
<circle class="moving-packet" r="8"/>
</svg><div class="arch-step-label" aria-live="polite">Архитектура SDK-05 · текущий локальный стенд</div><div class="arch-triggers">${architectureRoutes.map((_,i)=>`<span class="fragment" data-fragment-index="${i}"></span>`).join('')}</div></div>`;
 function createArchitecture(root,reduced){
   let tween;
   const packet=root.querySelector('.moving-packet');
   function destroy(){tween?.kill();tween=null;gsap.set(packet,{autoAlpha:0});}
   function setProgress(step,animate=false){
     destroy();step=Math.max(0,Math.min(architectureRoutes.length,step));root.dataset.step=step;
     const route=architectureRoutes[step-1];root.querySelector('.arch-step-label').textContent=route?.label||'Архитектура SDK-05 · текущий локальный стенд';
     root.querySelectorAll('[data-node]').forEach(n=>n.classList.toggle('active-node',n.dataset.node===route?.active));
     root.querySelectorAll('[data-role]').forEach(n=>n.classList.toggle('active-node',route?.roles?.includes(n.dataset.role)||false));
     root.querySelectorAll('[data-from]').forEach(n=>n.classList.toggle('active-edge',route?.edges.some(e=>e.replace(/^-/,'')===n.id.slice(5))||false));
     root.dataset.route=route?.edges.join(',')||'';root.dataset.trace='[]';
     if(!animate||reduced.matches||!route?.edges.length)return;
     const pos={p:0},trace=[];let previous=null;
     const tl=gsap.timeline({onComplete:()=>gsap.set(packet,{autoAlpha:0})});tl.set(packet,{autoAlpha:1});
     for(const edge of route.edges){
       const reverse=edge.startsWith('-'),id=reverse?edge.slice(1):edge,path=root.querySelector('#edge-'+id),length=path.getTotalLength(),first=path.getPointAtLength(reverse?length:0),last=path.getPointAtLength(reverse?0:length);
       if(previous&&Math.hypot(previous.x-first.x,previous.y-first.y)>.1)tl.to(packet,{autoAlpha:0,duration:.06}).set(packet,{attr:{cx:first.x,cy:first.y}}).to(packet,{autoAlpha:1,duration:.06});
       tl.call(()=>{pos.p=reverse?1:0;packet.setAttribute('cx',first.x);packet.setAttribute('cy',first.y);trace.push({edge,kind:'start',x:first.x,y:first.y});root.dataset.trace=JSON.stringify(trace);});
       tl.to(pos,{p:reverse?0:1,duration:.22,ease:'none',onUpdate(){const p=path.getPointAtLength(length*pos.p);packet.setAttribute('cx',p.x);packet.setAttribute('cy',p.y);},onComplete(){trace.push({edge,kind:'end',x:last.x,y:last.y});root.dataset.trace=JSON.stringify(trace);}});
       previous=last;
     }
     tween=tl;
   }
   return {setProgress,destroy};
 }

export { architectureMarkup, architectureRoutes, createArchitecture };
