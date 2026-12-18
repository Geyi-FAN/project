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
let step=13,t=tour[step][0],play=false,io=0;
function stop(){play=false;$('play').textContent='▶ Play'}
function select(i){
 
 stop();
 step=(i+tour.length)%tour.length;t=tour[step][0];io=0;
 draw(true);
}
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
 stop();scrub(D.chunks[i].t);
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
$('time').oninput=e=>{stop();scrub(+e.target.value)};
let raf=0;
$('play').onclick=()=>{
 if(play)return stop();
 if(t>=187.09)scrub(0);
 play=true;$('play').textContent='Ⅱ Pause';let then=performance.now();
 function tick(now){if(!play)return;scrub(t+(now-then)/1000*+$('speed').value);then=now;
 if(t>=187.1)stop();else raf=requestAnimationFrame(tick)}
 cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop()}});

buttons('ground-buttons',null,i=>{
 press('ground-buttons',i);
 const p=D.chunks.find(x=>x.operation===['close_middle','grasp_wine_bottle','bottle_cabinet'][i]);
 $('example').innerHTML=code(D.calls[[1,7,8][i]].output.current_subgoal_template+'\n↓\n'+p.prompt.split('\n')[1]);
});
$('ground-buttons').firstElementChild.click();
draw();
})();