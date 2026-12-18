(()=>{
'use strict';
const D=window.shineTrace, $=s=>document.getElementById('hx-'+s);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const fmt=t=>t.toFixed(2)+' s';
const press=(id,i)=>[...$(id).children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
function buttons(id,names,fn){
 if(names)$(id).innerHTML=names.map(x=>`<button>${x}</button>`).join('');
 [...$(id).children].forEach((b,i)=>b.onclick=()=>fn(i));
}
const names={speech:'Speech & state',omni:'Qwen-Omni',manager:'Task manager',wording:'Wording',planning:'Subgoal planning',memory:'Scene memory',ground:'Point grounding',bind:'Reference Binder',vla:'VLA executor',action:'Robot actions',sense:'Physical scene',verifier:'Verification',rules:'Rule checks',recovery:'Recovery',response:'Response'};
const tour=[
 [0,'speech','Open the middle drawer','The user asks to open the middle drawer. The benchmark prepares the switch state with fixed actions.','Spoken request','Open the middle drawer'],
 [11.701,'omni','Stop the current task','The user interrupts. The task manager pauses version 1 at physical step 114.','“Stop. First, please close…”','v2 · Paused'],
 [20.397,'manager','Replace the old task','Version 3 replaces the open-drawer task. Close the drawer first, then place the wine bottle on the cabinet.','Current task · v1 → v2','v3 · Close, then place'],
 [25.919,'wording','Keep the order intact','The Wording Agent rewrites the accepted task once. All three subgoals reuse this wording.','Accepted instruction','Close using the handle, then place the bottle',0],
 [33.595,'planning','Plan from the switch state','The planner selects three operations. Closing the drawer needs no pixel coordinate.','Scene memory + task','Close → Grasp → Place',1],
 [33.73,'vla','Close the drawer','π0.5 receives both camera views, robot state, the complete task and the current text-only subgoal.','Task + text-only subgoal','First revised action at 33.95 s'],
 [47.763,'verifier','A visual check is not enough','The agent reports completion, but only one of four frames has valid handle depth. The stage stays open.','Frames 151, 154, 157, 160','completed · blocked by geometry',2],
 [60.243,'recovery','Request another observation','Recovery requests observation only. The robot needs stronger evidence before the planner can advance.','Insufficient sustained depth','observe_only',3],
 [80.885,'rules','Check the handle geometry','A calibrated ray estimate passes at frame 169. The system still needs another confirmation.','Depth missing · frame 169','Ray check passed · wait',4],
 [91.932,'recovery','Clear the view','Recovery requests a clearer view of the cabinet. Verification must assess the new evidence.','Occluded handle','observe_clear_cabinet',5],
 [111.545,'memory','Remember the closed drawer','Depth is available in all four recent frames. The checks at frames 169 and 199 support a completion event.','Verification + rule checks','close_middle · confirmed',6],
 [134.806,'planning','Plan the grasp','The planner reads the confirmed closure and requests the current K1 grasp point on the bottle.','Drawer closed · frame 199','current.wine_bottle.K1',7],
 [138.603,'ground','Find the bottle','YOLO locates the bottle in the main image. The K1 grasp point is expressed in the 224 × 224 policy grid.','Current RGB · frame 235','Bottle K1 · ⟨98, 125⟩'],
 [138.603,'bind','Bind a point to the subgoal','The Reference Binder fills the grasp template with the current bottle point. The executor receives the coordinates as text.','current.wine_bottle.K1','Grasp and lift at ⟨98, 125⟩'],
 [155.93,'sense','Check the grasp','The gripper closes, the bottle follows its motion and lifts clear of the table. This evidence enters the next planning call.','Gripper + object motion','Holding wine bottle · frame 331'],
 [163.271,'planning','Choose the destination','The planner now requests the cabinet’s placement point. Earlier completion events stay in memory.','Drawer closed + bottle held','current.cabinet_top_placement.K3',8],
 [163.304,'action','Place and release','The binder supplies the K3 point on the cabinet. The VLA receives the placement subgoal with ⟨95, 182⟩.','Cabinet K3 · ⟨95, 182⟩','Place the bottle and release'],
 [175.894,'response','Confirm the revised task','The drawer closed before placement. The released bottle remained supported for 40 simulation steps.','Order + release + stability','v4 · Task complete']
];
let mode=0,step=13,t=tour[step][0],auto=null,play=false,real=false,io=0;
const jumpMap={speech:0,omni:1,manager:2,wording:3,planning:4,vla:5,verifier:6,recovery:7,rules:8,memory:10,ground:12,bind:13,sense:14,action:16,response:17};
const icons={
 speech:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8',
 omni:'M2 12h2m3-6v12m5-15v18m5-14v10m3-5h2',
 manager:'M8 4H4v17h16V4h-4M8 2h8v5H8zM8 13l3 3 5-6',
 wording:'M3 4h18v13H11l-5 4v-4H3zM7 9h10M7 13h6',
 planning:'M2 3h6v6H2zM16 15h6v6h-6zM5 9v9h8m-3-3 3 3-3 3M11 6h8v6m-3-3 3 3 3-3',
 memory:'M4 5c0-4 16-4 16 0s-16 4-16 0v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0',
 ground:'M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 0 .01 0M12 11v2',
 bind:'M10 6l2-2a5.65 5.65 0 0 1 8 8l-3 3M7 9l-3 3a5.65 5.65 0 0 0 8 8l3-3M8 16l8-8',
 vla:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 action:'M2 22h12M5 22l3-10m3 10L9 12M8 12a4 4 0 1 0-.01 0M11 5l7-2 2 4-8 3M19 7v5m-3 5-1-3 4-2 3 2-1 3',
 sense:'M2 5h20v15H2zM3 18l5-6 4 4 3-3 6 6M16 9h1',
 verifier:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 12l3 3 5-6',
 rules:'M2 6l2 2 4-5M11 6h11M2 17l2 2 4-5M11 17h11',
 recovery:'M3 3v6h6M3 9a9 9 0 1 1 1 9M12 7v6l3 2',
 response:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8M19 4q7 8 0 16'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const nodes=[
 ['speech',24,25,168,52,'Speech + RGB-D','Robot state'],['omni',228,25,150,52],['response',705,25,140,52],['action',880,25,177,52],
 ['manager',410,103,260,48,'Versioned task manager'],['memory',236,177,210,57,'Scene memory','Start · Switch · Now'],['ground',495,177,204,57,'Point grounding','YOLO keypoints'],
 ['wording',24,264,165,58,'Wording','Agent 01'],['planning',236,264,210,58,'Subgoal planning','Agent 02'],['bind',495,264,204,58],['vla',749,264,138,58,'VLA executor','π0.5'],['action',932,264,125,58,'Execute'],
 ['recovery',24,364,165,56,'Recovery','Agent 04'],['verifier',236,364,210,56,'Verification','Agent 03'],['rules',495,364,204,56,'Rule checks','Grip · Depth · Stability'],['sense',749,364,308,56,'Ongoing physical scene','RGB-D + proprioception']
];
const edges=[
 ['speech','omni','M192 51H228'],['omni','manager','M378 51H410'],['response','response','M670 51H705'],['action','action','M670 42V13H968V25'],
 ['manager','manager','M540 78V103'],['manager','wording','M410 127H107V264'],['memory','planning','M341 234V264'],['memory','bind','M410 234V246H534V264'],['ground','bind','M597 234V264'],['wording','planning','M189 293H236'],['planning','bind','M446 293H495'],['bind','vla','M699 293H749'],['vla','action','M887 293H932'],['action','sense','M994 322V364'],['sense','vla','M818 364V322'],['sense','rules','M749 392H699'],['rules','verifier','M495 392H446'],['verifier','recovery','M236 404H189'],['recovery','verifier','M189 380H236'],['verifier','planning','M341 364V322'],['verifier','memory','M381 364V343H468V205H446']
];
const paper=[
 ['speech',25,29,211,46],['omni',276,31,90,43],['manager',428,80,233,44],['response',753,31,140,40],['action',898,31,152,40],['wording',36,196,137,41],['planning',251,194,207,44],['bind',517,198,119,43],['vla',655,199,103,42],['action',836,198,137,40],['ground',525,128,167,47],['memory',290,128,159,45],['recovery',37,272,134,48],['verifier',298,286,180,41],['rules',486,286,181,41],['sense',765,250,211,81]];
const clusters={wording:1,planning:1,vla:1,action:1,ground:2,memory:2,recovery:2,verifier:3,rules:3,bind:3,manager:3};
function ray(x,y,w,h,origin,night=false,center=540){
 const spread=Math.max(24,w*.57),base=y+h*.35,clr=night?'#a999ff':'#8850ff';
 return `<defs><linearGradient id="hx-light" x2="0" y2="1"><stop stop-color="${clr}" stop-opacity=".12"/><stop offset="1" stop-color="${clr}" stop-opacity=".39"/></linearGradient></defs>
 <g class="hx-rays" fill="url(#hx-light)"><path d="M${center-40} ${origin}H${center+40}L${x+spread} ${base}H${x-spread}Z"/>
 ${[-1,-.3,.6,1].map(i=>`<path d="M${center+i*40} ${origin}L${x+i*spread} ${base}" stroke="${clr}" opacity=".55" stroke-width="1.4" />`).join('')}
 <path class="hx-sweep" d="M${center} ${origin}L${x} ${base}" stroke="#fffad6" stroke-width="5" pathLength="400"/></g>`;
}
const narrow=matchMedia('(max-width:700px)');
narrow.addEventListener('change',renderMap);
function compact(k){
 const order=['speech','omni','manager','wording','planning','memory','ground','bind','vla','action','sense','rules','verifier','recovery','response'];
 const idx=order.indexOf(k);
 return `<div class="hx-compact"><svg viewBox="0 0 300 435" preserveAspectRatio="none">${ray(50+100*(idx%3),75+71*Math.floor(idx/3),76,52,47,false,150)}</svg><img src="brand/shine.svg" alt="SHINE"><div>${order.map(key=>`<button data-node="${key}" aria-pressed="${k===key}">${icon(key)}${names[key]}</button>`).join('')}</div></div>`
}
function mapView(k,isPaper){
 if(!isPaper&&narrow.matches)return compact(k);
 const list=isPaper?paper:nodes,H=isPaper?360.33:446;
 const [,x,y,w,h]=list.filter(n=>n[0]===k).at(-1);
 const spot=ray(x+w/2,y,w,h,y<80?4:isPaper?76:77);
 const links=edges.map(([a,b,path])=>`<path d="${path}" class="${a===k||b===k?'lit':''} ${b==='recovery'?'warn':''}" marker-end="url(#hx-arrow)"/>`).join('');
 const labels=list.map(([key,left,top,width,height,title,sub])=>`<button data-node="${key}" aria-label="${names[key]}" aria-pressed="${key===k}" class="hx-node g${clusters[key]||0}" style="left:${left/10.8}%;top:${top/H*100}%;width:${width/10.8}%;height:${height/H*100}%">${isPaper?'':icon(key)+`<span>${sub?.startsWith('Agent')?`<small>${sub}</small>`:''}${title||names[key]}${sub&&!sub.startsWith('Agent')?`<small>${sub}</small>`:''}</span>`}</button>`).join('');
 return `<div class="hx-drawing ${isPaper?'paper':'light'}">${isPaper?'<img src="harness/fig5b.webp" alt="SHINE Agent Harness, Figure 5b">':''}
 <svg viewBox="0 0 1080 ${H}" aria-hidden="true">${isPaper?'':`<defs><marker id="hx-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5 0 10Z" fill="#8779b6"/></marker><linearGradient id="hx-fan" x2="0" y2="1"><stop stop-color="#e1d7ff"/><stop offset="1" stop-color="#f8f6ff"/></linearGradient></defs>
 <path d="M410 74H670L1078 254H2Z" fill="url(#hx-fan)"/><rect y="250" width="1080" height="196" fill="#f0edfb" opacity=".8"/>`}
 ${spot}
 ${isPaper?'':`<g class="hx-lines">${links}</g><g fill="#71628e" font-size="13" font-weight="600"><text x="118" y="182">Accepted</text><text x="118" y="200">task</text><text x="507" y="350">Stage verification</text></g><g fill="#7968af" font-size="14" letter-spacing="2"><text x="797" y="204">SHINE AGENT LOOP</text></g>`}
 </svg>${isPaper?'':`<div class="hx-logo"><img src="brand/shine.svg" alt="SHINE"> Agent Harness</div>`}${labels}</div>`;
}

function night(k){
 const e=tour[step];
 return `<div class="hx-night"><img src="harness/shine-dark.svg" alt="SHINE"><svg class="beam" viewBox="0 0 1080 300" preserveAspectRatio="none">${ray(540,198,282,18,51,true)}</svg>
 <div class="hx-focus"><div><small>Input</small>${e[4]}</div><strong>${icon(k)}${names[k]}</strong><div><small>Output</small>${e[5]}</div></div>
 <div class="hx-orbit">${Object.keys(jumpMap).map(n=>`<button data-node="${n}" aria-label="${names[n]}" title="${names[n]}" aria-pressed="${n===k}">${icon(n)}</button>`).join('')}</div></div>`
}
function renderMap(){
 const [time,k,title,why]=tour[step];
 const old=$('art').querySelector(':focus')?.dataset.node;
 $('art').innerHTML=mode===1?night(k):mapView(k,mode===2);
 if(old)$('art').querySelector(`[data-node="${old}"]`)?.focus({preventScroll:true});
 $('what').textContent=`${step+1} / ${tour.length}   ·   ${fmt(time)}   ·   ${title}`;
 $('why').textContent=why;
 $('tip').textContent=['Select any module or play the guided tour.','Select a symbol to inspect its input and output.','Hover to magnify the figure. Select a module to inspect it.'][mode];
 press('modes',mode);
 const el=[...$('art').querySelectorAll('[aria-pressed=true]')].at(-1);
 if(el&&$('art').scrollWidth>$('art').clientWidth)$('art').scrollLeft=el.offsetLeft+el.offsetParent.offsetLeft+el.offsetWidth/2-$('art').clientWidth/2;
}
function stopTour(){clearInterval(auto);auto=null;$('auto').textContent='▶ Tour'}
function stop(){play=false;$('play').textContent='▶ Play'}
function select(i,cycling=false){
 if(!cycling)stopTour();
 stop();if(real)chooseCase(0);
 step=(i+tour.length)%tour.length;t=tour[step][0];io=0;
 renderMap();draw(true);
}
$('auto').onclick=()=>{
 if(auto)return stopTour();
 select(0);$('auto').textContent='Ⅱ Pause';
 auto=setInterval(()=>{select(step+1,true);if(step===tour.length-1)stopTour()},4600)
};
$('back').onclick=()=>select(step-1);$('next').onclick=()=>select(step+1);
$('art').onclick=e=>{const b=e.target.closest('[data-node]');if(b)select(jumpMap[b.dataset.node])};
// Magnify the PDF rendering independently of the interactive regions.
$('art').addEventListener('pointermove',ev=>{
 if(mode!==2||ev.pointerType!=='mouse')return;
 const panel=$('art').querySelector('.paper'),box=panel.getBoundingClientRect();
 let lens=panel.querySelector('.hx-lens');
 if(!lens){lens=document.createElement('div');lens.className='hx-lens';panel.append(lens)}
 const x=ev.clientX-box.left,y=ev.clientY-box.top;
 lens.style.left=Math.max(0,Math.min(box.width-258,x-129))+'px';
 lens.style.top=(y>box.height/2?4:box.height-132)+'px';
 lens.style.backgroundSize=box.width*2.15+'px auto';
 lens.style.backgroundPosition=(126-x*2.15)+'px '+(61-y*2.15)+'px';
});
$('art').addEventListener('pointerleave',()=>$('art').querySelector('.hx-lens')?.remove());
$('jump').onclick=()=>{stopTour();chooseCase(0)};
buttons('modes',null,i=>{mode=i;renderMap()});
const cv=$('film').querySelector('canvas'),ctx=cv.getContext('2d');
const sheets=new Map();
const captions=[
 [0,3,'User','Open the middle drawer of the cabinet.'],
 [5.526,7.368,'SHINE','Task instruction sent.'],
 [10.94,17.42,'User','Stop. First, please close the middle drawer. Then, put the wine bottle on top of the cabinet.'],
 [11.732,14.694,'SHINE','Arm paused. Holding position.'],
 [20.43,22.271,'SHINE','Task instruction sent.'],
 [35.486,38.208,'SHINE','The arm has started the task.'],
 [182.905,186.907,'SHINE','Task complete. Physical state verified.']
];
const subs=document.createElement('div');
subs.id='hx-subtitles';$('film').append(subs);
let frame=-1,lastKey='',lastMem='';
function paint(n){
 if(n===frame)return;
 frame=n;
 const sheet=n>>5;
 if(!sheets.has(sheet)){
  const im=new Image();sheets.set(sheet,im);
  im.onload=()=>{if(frame>>5===sheet){const f=frame;frame=-1;paint(f)}};
  im.src=`harness/sim/${sheet}.jpg`;
  if(sheets.size>3)sheets.delete(sheets.keys().next().value);
 }
 const img=sheets.get(sheet);
 if(img.naturalWidth)ctx.drawImage(img,(n%4)*512,((n%32)>>2)*256,512,256,0,0,512,256);
 else ctx.clearRect(0,0,512,256);
}
const last=(arr,fn)=>arr.findLast(fn);
const stages=[0,2,5,6,13,16,17];
buttons('stages',['Start','Revision','Close drawer','Recheck','Grasp bottle','Place on top','Complete'],i=>select(stages[i]));
const steps=tour.flatMap((e,i)=>e[6]!=null?[i]:[]);
buttons('calls',steps.map((j,i)=>`<small>${fmt(D.calls[i].end)}</small>${{planning:'Planning',verifier:'Verification',recovery:'Recovery',wording:'Wording'}[D.calls[i].role]}`),i=>select(steps[i]));
const code=x=>`<pre>${esc(typeof x==='string'?x:JSON.stringify(x,null,2))}</pre>`;
const pill=(a,b)=>`<div class="hx-kv"><span>${a}</span><strong>${b}</strong></div>`;
function memory(p){
 const version=last(D.events,a=>a.time<=t)?.version||0;
 const label=['Listening','Open drawer','Paused','Close, then place','Complete'][version];
 const mem=[t>=11.701,t>=111.545,t>=155.93,t>=175.894];
 const key=version+':'+mem.join()+p?.frame;
 if(key!==lastMem){
 lastMem=key;
 $('memory').innerHTML=`<div class="hx-tracktitle"><b>Scene memory</b><span>v${version} · ${label}</span></div>
 <div class="hx-history"><div><small>Episode start</small>Initial RGB-D</div><div><small>Interruption</small>${mem[0]?'Step 114 · paused':'—'}</div><div><small>Latest evidence</small>${mem[3]?'Stable placement':mem[2]?'Bottle held · F331':mem[1]?'Closed · F199':mem[0]?'Closure pending':'No revision'}</div></div>
 <div class="hx-current"><small>Latest VLA subgoal</small>${p?esc(p.prompt.split('\n')[1].replace('Current subgoal: ','')):'Awaiting the revised instruction.'}</div>`;
 }
 const caption=captions.filter(a=>a[0]<=t&&t<a[1]).map(a=>`<div><b>${a[2]}</b> ${a[3]}</div>`).join('');
 if(subs.innerHTML!==caption)subs.innerHTML=caption;
 $('now').textContent=fmt(t);
 $('time').value=t;
}
function sensorPanel(c,i){
 const f=c?.input.recent_frames;
 if(f)return `<div class="hx-evidence">${f.map((r,j)=>`<div><img src="harness/sim/c${i}-${j+1}.jpg" alt="Main and wrist views at frame ${r.frame}"><b>F${r.frame}</b>${(1000*r.robot_proprioception.width).toFixed(1)} mm<small>${r.depth_WORLD_xyz_m['middle_handle.K1']?'Depth valid':'No depth'}</small></div>`).join('')}</div><small>Gripper width and middle-handle depth availability</small>`;
 if(c?.role==='recovery')return `<div class="hx-evidence">${c.output.evidence_frames.map((f,j)=>`<div><img src="harness/sim/c${i}-${j}.jpg" alt="Sensor pair">F${f}</div>`).join('')}</div>`+pill('Gripper width',(1000*c.input.measured_gripper_width_m).toFixed(1)+' mm');
 return '';
}
function inspect(p,c,idx,pending){
 const e=tour[step];
 const label=c?({verifier:'Verification',wording:'Wording',planning:'Subgoal planning',recovery:'Recovery'})[c.role]+' Agent':names[e[1]];
 const title=pending?'Awaiting the agent response':e[2];
 const narrative=pending?'The call is in progress. Its decision will appear when the response arrives.':e[3];
 $('event').innerHTML=`<div class="hx-k">${label} · ${c?c.start.toFixed(2)+' – '+fmt(c.end):fmt(e[0])}</div><h3>${title}</h3><p>${narrative}</p>`;
 const tabs=c?['Evidence','Input','Output','VLA']:['Evidence','VLA','Memory'];
 const contents=()=>{
  if(c&&io===1)return code(c.input);
  if(c&&io===2)return pending?'Waiting for response…':code({output:c.output,guard:c.guard});
  if(tabs[io]==='Memory')return code({task_events:D.events.filter(a=>a.time<=t),confirmed:t>=155.93?D.calls[8].input.completed_events:t>=111.545?D.calls[7].input.completed_events:[]});
  if(tabs[io]==='VLA')return p?`<div class="hx-pager"><button data-offset="-1" aria-label="Previous policy request" ${p===D.chunks[0]?'disabled':''}>‹</button>π0.5 · ${D.chunks.indexOf(p)+1} / 60 · Frame ${p.frame}<button data-offset="1" aria-label="Next policy request" ${p===D.chunks.at(-1)?'disabled':''}>›</button></div>`+code(p.prompt)+code({ref:p.ref,source:p.source,resolution:p.resolution,yx:p.yx}):'No revised policy request yet.';
  if(pending)return code(c.input);
  if(c){
   if(c.role==='wording')return pill('Input',c.input.original_user_message)+pill('Output',c.output.execution_task);
   if(c.role==='planning')return pill('Remaining plan',c.output.remaining_plan.map(x=>x.operation.replaceAll('_',' ')).join(' → '))+code(c.output.current_subgoal_template);
   if(c.role==='recovery')return sensorPanel(c,idx)+pill('Request',c.output.recovery_request);
   return sensorPanel(c,idx)+pill('Visual verdict',c.output.status)+pill('Geometry',c.guard.reason||'Passed')+pill('Memory update',idx===6?'Closure confirmed':'Await more evidence');
  }
  if(step===17)return D.checks.map(x=>pill(x.name.replaceAll('_',' '),x.status)).join('');
  if(step===14)return code(D.calls[8].input.completed_events[1]);
  if(p&&p.yx)return pill('Reference',p.ref.time_source+' · '+p.ref.entity+' · '+p.ref.keypoint)+pill('YOLO · frame '+p.frame, '⟨'+p.yx.join(', ')+'⟩ · '+p.resolution)+code(p.prompt.split('\n')[1]);
  if(p)return pill('Grounding','Text only')+code(p.prompt);
  return `<div class="hx-depth"><img src="harness/sim/start.webp" alt="Episode-start depth"><div><b>Episode-start depth</b><div class="hx-scale"></div>0.7 m → 1.6 m<p>Fixed reference view</p></div></div>`;
 };
 function fill(i){io=i;press('io',i);$('detail').innerHTML=contents();$('detail').scrollTop=0}
 buttons('io',tabs,fill);fill(Math.min(io,tabs.length-1));
}
$('detail').onclick=e=>{
 const b=e.target.closest('[data-offset]');if(!b)return;
 const i=D.chunks.findLastIndex(x=>x.t<=t)+Number(b.dataset.offset);
 if(!D.chunks[i])return;
 stopTour();stop();scrub(D.chunks[i].t);
 [...$('io').children].find(x=>x.textContent==='VLA').click();
};
function draw(force=false){
 const physics=last(D.clock,r=>r[0]<=t)?.[1]||0;
 const p=last(D.chunks,r=>r.t<=t);
 const live=D.calls.find(c=>t>=c.start&&t<c.end);
 const idx=live?D.calls.indexOf(live):tour[step][6];
 const c=D.calls[idx],key=[step,idx,!!live,p?.frame,!!p?.yx&&t-p.t<=1.1].join('/');
 paint(Math.max(0,Math.floor(physics/2)-1));memory(p);
 
 if(key!==lastKey||force){
  if(lastKey.split('/')[0]!=step||lastKey.split('/')[1]!=String(idx??''))io=0;
  lastKey=key;
  const dot=$('point');
  dot.hidden=!p?.yx||step===17||t-p.t>1.1;
  if(!dot.hidden){
   const [y,x]=p.yx;dot.style.left=(x+.5)/448*100+'%';dot.style.top=(y+.5)/224*100+'%';
   dot.dataset.text=p.ref.keypoint+'  ⟨'+y+','+x+'⟩';
  }
  inspect(p,c,idx,live);press('calls',idx);press('stages',stages.findLastIndex(j=>step>=j));
 }
}
function scrub(v){
 t=Math.min(v,187.1);
 const i=tour.findLastIndex(s=>s[0]<=t);
 if(step!==i){step=i;renderMap()}
 draw();
}
$('time').oninput=e=>{stopTour();stop();scrub(+e.target.value)};
let raf=0;
$('play').onclick=()=>{
 stopTour();if(play)return stop();
 if(t>=187.09)scrub(0);
 play=true;$('play').textContent='Ⅱ Pause';let then=performance.now();
 function tick(now){if(!play)return;scrub(t+(now-then)/1000*+$('speed').value);then=now;
 if(t>=187.1)stop();else raf=requestAnimationFrame(tick)}
 cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopTour();stop()}});

const keyLabels=['Grasp orange','Lift orange','Revise','Release','Grasp bowl','Lift bowl','Finish'];
const prompts=['Grasp the orange.','Place the orange on the plate.','Return the orange to its original position.','Return the orange to its original position.','Grasp the bowl.','Place the bowl on the plate.','End of trial'];
function robot(i){
 const r=D.robot[i],a=r.points.orange;
 press('keys',i);
 $('sensors').innerHTML=`<div class="hx-views">${['main','wrist','depth'].map((v,j)=>`<div><img alt="${v} at tick ${r.tick}" src="harness/robot/${r.index}-${v}.webp"><small>${['Main · RGB','Wrist · RGB','Depth · 0.45 – 1.50 m'][j]}</small>${!j&&a?`<i style="left:${a[0]/6.4}%;top:${a[1]/3.6}%"></i>`:''}</div>`).join('')}</div>
 <div class="hx-split"><div class="hx-info"><div class="hx-k">E1 · ${fmt(r.t)} · tick ${r.tick}</div><h3>${prompts[i]}</h3>${pill('Gripper command',r.command==null?'—':r.command?'Close':'Open')}${pill('Measured opening',r.width==null?'—':r.width+' mm')}${pill('End effector · xyz (m)',r.eef?.join(' / ')||'—')}</div>
 <div class="hx-info"><b>Orange position · offline</b>${pill('Initial grasp · x, y',D.robot[0].points.orange.join(', '))}${pill('Interruption · x, y',i>=2?D.robot[2].points.orange.join(', '):'—')}${pill('Selected frame · x, y',a?.join(', ')||'—')}<small>640 × 360 main view. The yellow ring marks the offline estimate. Gripper commands and measured openings can differ.</small></div></div>`;
}
function chooseCase(i){stop();stopTour();real=!!i;press('cases',i);$('sim').hidden=real;$('real').hidden=!real;if(real)robot(2)}
buttons('keys',keyLabels,robot);buttons('cases',null,chooseCase);
buttons('ground-buttons',null,i=>{
 press('ground-buttons',i);
 const p=D.chunks.find(x=>x.operation===['close_middle','grasp_wine_bottle','bottle_cabinet'][i]);
 $('example').innerHTML=code(D.calls[[1,7,8][i]].output.current_subgoal_template+'\n↓\n'+p.prompt.split('\n')[1]);
});
$('ground-buttons').firstElementChild.click();
const opt=new URLSearchParams(location.search);
mode=Math.max(0,['A','B','C'].indexOf(opt.get('view')));
chooseCase(0);renderMap();draw();
if(opt.get('case')==='E1')chooseCase(1);

})();
