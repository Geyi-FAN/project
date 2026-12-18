(()=>{
'use strict';
const host=document.getElementById('trace');
const root=host.attachShadow({mode:'open'});
root.append(document.getElementById('trace-template').content.cloneNode(true));
const $=id=>root.getElementById(id),all=q=>[...root.querySelectorAll(q)];
const v=$('film'),aux=$('tracks'),cv=$('large'),ctx=cv.getContext('2d',{alpha:false});
const D=window.e1Recorded,mems=D.keys,XY=window.e1Path,TEL=window.e1Telemetry;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const code=x=>`<pre>${esc(typeof x==='string'?x:JSON.stringify(x,null,2))}</pre>`;
const kv=(name,v)=>`<div class="kv"><span>${name}</span><b>${esc(v)}</b></div>`;
const kvHTML=(name,html)=>`<div class="kv"><span>${name}</span><div>${html}</div></div>`;
const fmtSec=x=>x.toFixed(2)+' s';
const fixed=(arr,n)=>arr.map(x=>x.toFixed(n)).join('  ');
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),pad=n=>String(n).padStart(2,'0');
const at=(a,t)=>a.findLastIndex(x=>x.t<=t+.00001),time=()=>v.currentTime||0;
const stamp=t=>'00:'+String(Math.min(56,t).toFixed(1)).padStart(4,'0');
const capt=[[1.84,4.36,0,D.voice[0]],[4.73,6.96,1,D.voice[1]],[22.34,25.74,0,'No, put the bowl on the plate instead.'],[26.1,30.14,1,D.voice[3]],[51.69,53.62,1,D.voice[4]]];
let view=0,cloudLoading=false,cc=true,raf=0;
const icons={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',play:'M6 4L20 12L6 20Z',pause:'M7 5v14 M17 5v14',forward:'M3 6l8 6-8 6zM13 6l8 6-8 6z',audio:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',again:'M3 10a9 9 0 1 1 2 8M3 4v6h6',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',back:'M20 12H4m7-7-7 7 7 7',up:'M12 21V3m-7 7 7-7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',check:'M5 12l4 4 10-10',cut:'M6 6l12 12M18 6 6 18'};
const icon=n=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="'+(['play','forward'].includes(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(n=='pause'?4:1.8)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[n]+'"/></svg>';
'use strict';
const phaseTimes=[0,4.6504,16.266,22.334,25.9816,32.1998,35.7865,44.3338,51.4641,56],col=['var(--source)','var(--voice)','var(--action)','var(--check)'],types=[0,2,2,1,2,3,2,2,3];
const prevStage=()=>clamp(phaseTimes.findLastIndex(a=>a<=time()),0,8);
let annotations=true,priorStage=-1,priorEvent=-1,priorIn=-1,priorCard='',stepEvents=[],prevSound=null,memIdx=2;
const to224=px=>px?[Math.round(px[1]*224/360),Math.round((px[0]-196)*224/360)]:null;
const fmt224=px=>{const yx=to224(px);return yx?'⟨'+yx[0]+', '+yx[1]+'⟩':''};
const subgoalSpecs={
 'Grasp the orange.':{
  text:'grasp the orange at &lt;159,103&gt; and lift it clear of the tray.',
  ref:'Point Grounding · current.orange → ⟨159, 103⟩'
 },
 'Place the orange on the plate.':{
  text:'place the orange on the purple plate at &lt;143,123&gt; and release it stably.',
  ref:'Point Grounding · current.plate → ⟨143, 123⟩'
 },
 'Return the orange to its original position.':{
  text:'return the orange to its episode-start position at &lt;159,103&gt;, release it stably.',
  ref:'Scene Memory · episode_start.orange → ⟨159, 103⟩'
 },
 'Grasp the bowl.':{
  text:'grasp the blue bowl at &lt;139,179&gt; and lift it clear of the table.',
  ref:'Point Grounding · current.bowl → ⟨139, 179⟩'
 },
 'Place the bowl on the plate.':{
  text:'place the blue bowl on the purple plate at &lt;143,123&gt; and release it stably.',
  ref:'Point Grounding · current.plate → ⟨143, 123⟩'
 }
};
function phases(){
 return [
 ['Listen for command','Time-indexed scene memory records episode-start positions on the tabletop.'],
 ['Grasp the orange','Qwen-Omni accepts the task (v1). Reference Binder grounds orange ⟨159, 103⟩.'],
 ['Carry toward plate','Stage Verification confirms grasp. Reference Binder grounds plate ⟨143, 123⟩.'],
 ['Spoken revision','User interrupts mid-grasp: “No, put the bowl on the plate instead.”'],
 ['Return the orange','Task Manager updates to v2, clears stale actions, and binds episode-start ⟨159, 103⟩.'],
 ['Verify restoration','Stage Verification confirms release, support, and withdrawal on the tray.'],
 ['Grasp the bowl','Subgoal Planning Agent advances to bowl grasp; Point Grounding binds ⟨139, 179⟩.'],
 ['Place bowl on plate','Grasp confirmed. Reference Binder binds plate ⟨143, 123⟩ while orange stays restored.'],
 ['Verify final scene','Stage Verification confirms bowl placement and restoration order.']
 ];
}
const colors={
 'Task Manager':'var(--voice)',
 'User':'var(--check)',
 'Qwen-Omni':'var(--voice)',
 'Wording':'var(--voice)',
 'Planning':'var(--voice)',
 'Scene Memory':'var(--source)',
 'Binder':'var(--action)',
 'VLA (π0.5)':'var(--action)',
 'Verification':'var(--check)'
};
function flow(){
 return [
 [0,'Scene Memory','Episode-start snapshot indexed: orange ⟨159, 103⟩, plate ⟨143, 123⟩, bowl ⟨139, 179⟩.'],
 [1.834,'User',capt[0][3]],
 [4.563,'Qwen-Omni','Spoken request parsed in scene context → robot_start_task.'],
 [4.6504,'Task Manager','v1 accepted · Put the orange on the plate.'],
 [4.727,'Qwen-Omni',capt[1][3]],
 [4.79,'Wording','Normalized task: Put the orange on the plate.'],
 [4.82,'Planning','Selected sequence: grasp orange → place orange on plate.'],
 [4.84,'Binder','Point Grounding · current.orange → ⟨159, 103⟩.'],
 [4.8601,'VLA (π0.5)','grasp the orange at &lt;159,103&gt; and lift it clear of the tray.'],
 [16.266,'Verification','Rule check passed: gripper closed and orange lifted clear of tray.'],
 [16.30,'Planning','Grasp confirmed in scene memory; advancing to placement.'],
 [16.32,'Binder','Point Grounding · current.plate → ⟨143, 123⟩.'],
 [16.3354,'VLA (π0.5)','place the orange on the purple plate at &lt;143,123&gt; and release it stably.'],
 [22.334,'User',capt[2][3]],
 [25.92,'Qwen-Omni','Mid-grasp revision parsed in scene context → robot_revise_task.'],
 [25.95,'Wording','Normalized task: Return the orange to its episode-start position and release it, then place the bowl on the plate.'],
 [25.9816,'Task Manager','v2 supersedes v1 · stale action chunk cleared (12/16 steps).'],
 [25.985,'Scene Memory','Interruption state logged: orange held at ⟨110, 120⟩, bowl untouched at ⟨139, 179⟩.'],
 [25.995,'Planning','Contract plan: restore orange → grasp bowl → place bowl on plate.'],
 [26.0005,'Binder','Time-indexed lookup · episode_start.orange → ⟨159, 103⟩.'],
 [26.00194,'VLA (π0.5)','return the orange to its episode-start position at &lt;159,103&gt;, release it stably.'],
 [26.0958,'Qwen-Omni',capt[3][3]],
 [32.1998,'Verification','Gripper opened over tray; checking return proximity and temporal stability.'],
 [35.75,'Verification','Restoration confirmed: orange stably supported at start spot ⟨158, 106⟩, gripper clear.'],
 [35.7865,'Planning','Memory updated with confirmed return; advancing to grasp blue bowl.'],
 [35.795,'Binder','Point Grounding · current.bowl → ⟨139, 179⟩.'],
 [35.8031,'VLA (π0.5)','grasp the blue bowl at &lt;139,179&gt; and lift it clear of the table.'],
 [44.3338,'Verification','Rule check passed: gripper closed and blue bowl lifted.'],
 [44.37,'Planning','Bowl grasp confirmed in scene memory; advancing to final placement.'],
 [44.39,'Binder','Point Grounding · current.plate → ⟨143, 123⟩.'],
 [44.4023,'VLA (π0.5)','place the blue bowl on the purple plate at &lt;143,123&gt; and release it stably.'],
 [51.4641,'Verification','Bowl released on plate; verifying support stability and restoration order.'],
 [51.6192,'Verification','Contract verified: orange restored first, blue bowl stably on purple plate.'],
 [51.65,'Task Manager','v2 complete · no pending tasks.'],
 [51.6948,'Qwen-Omni',capt[4][3]]
 ];
}
function stageSetup(){
 priorStage=priorEvent=priorIn=-1;priorCard='';stepEvents=flow();
 $('phases').innerHTML=phases().map((s,i)=>'<i role="button" tabindex="0" data-phase="'+i+'" aria-label="'+s[0]+'" title="'+s[0]+'" style="width:'+100*(phaseTimes[i+1]-phaseTimes[i])/56+'%;--phase:'+col[types[i]]+'">'+pad(i+1)+'</i>').join('')+'<b id="break" style="left:'+100*25.9816/56+'%"></b><b id="needle"></b>';
 $('phasekey').innerHTML=['Source task','Task & planning','VLA execution','Verification'].map((x,i)=>'<span><i style="background:'+col[i]+'"></i>'+x+'</span>').join('')+'<span><i style="width:1px;border-left:2px dashed var(--ink)"></i>'+'Revision accepted'+'</span>';
 $('stream').innerHTML=stepEvents.map(([t,n,txt],i)=>'<button class="msg" data-event="'+i+'"><time>'+stamp(t,true).slice(3)+' s</time><b style="color:'+colors[n]+'">'+n+'</b><span>'+txt+'</span></button>').join('');
}
function point(el,x,y,txt){
 el.hidden=!txt;if(!txt)return;
 el.style.left=x/9.6+'%';el.style.top=y/5.4+'%';
 if(el.firstChild.textContent!==txt)el.firstChild.textContent=txt;
}
function marks(t,i){
 const on=!view&&annotations;
 $('markup').hidden=!on;$('hud').hidden=!on;
 if(!on)return;
 const [ox,oy,bx,by]=XY[clamp(Math.round(t*25),0,1399)];
 point($('pinOrange'),ox,oy,i<2?'Orange':i<4?'Held orange':i<5?'Return':i<7?'Restored':null);
 point($('pinBowl'),bx,by,i==0?'Bowl':i>=3?(i<6?'Next target':i<8?'Blue bowl':'On plate'):null);
 let goal=i==4&&oy<375,plate=i==7&&bx>560;
 $('target').classList.toggle('right',goal);
 point($('target'),goal?512:498,goal?428:342,goal?'Start ⟨159, 103⟩':plate?'Plate ⟨143, 123⟩':null);
 $('direction').setAttribute('d',goal?'M'+(ox-20)+' '+(oy+20)+' Q414 346 472 418':plate?'M'+(bx-24)+' '+(by-5)+' Q510 228 492 303':'');
}
function drawRollout(t){
 
 let i=prevStage(),s=phases()[i],rev=i>=4,a=D.req[at(D.req,t)]||{id:3,prompt:'Grasp the orange.'},e=stepEvents.findLastIndex(x=>x[0]<=t),m=mems[Math.max(0,at(mems,t))],k=m,idx=at(D.steps,t);
 $('needle').style.left=clamp(t/56*100,0,99.7)+'%';
 $('clock').textContent=stamp(t,true);
 marks(t,i);
 if(i!=priorStage){
  priorStage=i;all('#phases i').forEach((el,x)=>el.classList.toggle('active',x==i));
  const dotCol=['#a49bc9','#c5a8ff','#4ee6d4','#ffb870'][types[i]];
  $('hud').style.setProperty('--hud-dot',dotCol);
  $('hud').innerHTML='<div class="appear"><small>'+pad(i+1)+' / 09 · '+['SOURCE','PLAN','EXECUTE','VERIFY'][types[i]]+'</small><strong>'+s[0]+'</strong></div>';
  $('version').className=i==0?'idle':rev?'v2':'';$('version').textContent=i==0?'READY':i==8?'DONE':rev?'Task v2':'Task v1';
  $('task').classList.toggle('changed',i===4);
  $('taskline').innerHTML='<div class="appear"><b>'+(i==0?'Waiting for spoken command':rev?'Return the orange, then place the bowl on the plate.':'Put the orange on the plate.')+'</b><p>'+(i==8?'Contract verified · orange restored first, bowl on plate':rev?'Revised task supersedes v1 mid-grasp without reset':i==3?'Spoken revision received · preparing rollback':'Object Restoration · live tabletop execution')+'</p></div>';
 }
 if(e!==priorEvent){
  priorEvent=e;all('.msg').forEach((el,n)=>{el.classList.toggle('past',n<e);el.classList.toggle('now',n==e)});
  let el=$('stream').children[e];
  if(el)$('stream').scrollTo({top:el.offsetTop-($('stream').clientHeight-el.offsetHeight)/2,behavior:v.paused||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 }
 if(memIdx===1&&t<25.9816)memIdx=2;
 const returning=t>=25.9816&&t<35.75;
 let key=[i,m.i,idx,memIdx,returning,t>=a.ready,a.id,t>=51.6192,t>=35.75,t>=32.7,t>=1.834,t>=25.9816,t>=26.00001,t>=19.266,t>=20,t>=44.3338,t>=46.6,t>=51.4641].join('|');
 if(key===priorCard)return;priorCard=key;
 const spec=subgoalSpecs[a.prompt]||{text:a.prompt,ref:'Point Grounding · 224 × 224'};
 if(priorIn!=a.id){
  priorIn=a.id;
  $('callno').textContent=a.block?'#'+pad(a.block)+' / 38':'READY';
  $('inputline').innerHTML='<div class="vlaRow">'+['main','wrist'].map(x=>'<div class="thumb"><img alt="'+x+'" src="replay/policy/'+String(a.id).padStart(5,'0')+'_'+x+'.jpg"><b>'+x.toUpperCase()+'</b></div>').join('')+'<code class="'+(a.block?'':'idle')+'">'+(a.block?spec.text:'Waiting for accepted task and subgoal plan.')+'</code></div><div id="vf"></div>';
 }
 $('vf').innerHTML=a.block?'<span class="pill">'+spec.ref+'</span><span>π0.5'+(t>=a.ready?' · '+Math.round(a.rtt)+' ms':'')+'</span>':'<span>Main + wrist · 224 × 224</span>';
 $('memtabs').innerHTML=[
  [0,'t₀','Start',false,returning],
  [1,'t_rev','Switch',t<25.9816,false],
  [2,'t','Current',false,false]
 ].map(([id,sym,lbl,dis,ref])=>`<button data-mem="${id}" class="${memIdx===id?'on':''} ${ref?'ref':''}" ${dis?'disabled':''}><b>${sym}</b> ${lbl}</button>`).join('');
 $('revision').textContent=memIdx===0?'t₀ · 0.0 s':memIdx===1?'t_rev · 25.98 s':(t>=51.6192?'COMPLETE':t>=44.3338?'BOWL HELD':t>=35.75?'RESTORED':t>=25.9816?'SWITCHED':t>=16.266?'ORANGE HELD':'LIVE');
 const co=n=>k.ob[n]?'<code>'+fmt224(k.ob[n].px)+'</code>':'';
 if(memIdx===0){
  $('sceneline').innerHTML=`<div class="mem-row ${returning?'ok':''}"><i class="mem-dot"></i><strong>Orange</strong><span>On tray (start spot)</span>${returning?'<span class="ref-tag">ACTIVE REF</span>':''}<code>⟨159, 103⟩</code></div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Plate</strong><span>Original target</span><code>⟨143, 123⟩</code></div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Bowl</strong><span>Beside plate</span><code>⟨139, 179⟩</code></div>`;
 }else if(memIdx===1){
  $('sceneline').innerHTML=`<div class="mem-row active"><i class="mem-dot"></i><strong>Orange</strong><span>Held mid-air</span><code>⟨110, 120⟩</code></div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Plate</strong><span>Empty target</span><code>⟨143, 123⟩</code></div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Bowl</strong><span>Untouched on table</span><code>⟨139, 179⟩</code></div>`;
 }else{
  const a1=t<16.266?['','On tray']:t<20?['active','Grasping']:t<25.9816?['active','Held in gripper']:t<35.75?['active','Returning to start']:['ok','Restored on tray'];
  const ap=t<16.266?['','Original target (orange)']:t<25.9816?['active','Receiving orange']:t<44.3338?['','Revised target (bowl)']:t<51.4641?['active','Receiving bowl']:['ok','Holds blue bowl'];
  const a2=t<44.3338?['','Beside plate']:t<46.6?['active','Grasping']:t<51.4641?['active','Held in gripper']:['ok','Placed on plate'];
  $('sceneline').innerHTML=`<div class="mem-row ${a1[0]}"><i class="mem-dot"></i><strong>Orange</strong><span>${a1[1]}</span>${returning?'<span class="ref-tag">← t₀</span><code>⟨159, 103⟩</code>':co('orange')}</div>
  <div class="mem-row ${ap[0]}"><i class="mem-dot"></i><strong>Plate</strong><span>${ap[1]}</span><code>⟨143, 123⟩</code></div>
  <div class="mem-row ${a2[0]}"><i class="mem-dot"></i><strong>Bowl</strong><span>${a2[1]}</span>${co('bowl')}</div>`;
 }
 const tests=[[25.9816,'Accept revision mid-grasp & clear stale actions'],[35.75,'Restore and stably release the orange first'],[51.4641,'Place the blue bowl on the purple plate'],[51.6192,'Verify final goal and restoration order']];
 const passed=tests.filter(x=>x[0]<=t).length;
 $('score').textContent=passed+' / 4';
 $('contractFill').style.width=(passed*25)+'%';
 $('checks').innerHTML=tests.map(([tt,txt])=>'<button data-t="'+tt+'" class="check '+(t>=tt?'ok':'')+'"><i>'+(t>=tt?icon('check'):'')+'</i><span>'+txt+'</span><em>↗</em></button>').join('');
 $('cutline').hidden=t<25.9816;
}

/* Real-robot Franka Research 3 telemetry & 4-agent SHINE inspector */
const rRoles={wording:'Wording',planning:'Planning',verifier:'Verification',recovery:'Recovery'};
const rRoleCol={wording:'var(--source)',planning:'var(--voice)',recovery:'var(--action)',verifier:'var(--check)'};
const rCalls=[
 {
  role:'wording',start:4.56,end:4.79,summary:'Normalize the initial spoken command into a canonical execution task.',
  frames:[{id:4,label:'Start · Tick 0',tick:0,w:80.2,z:0.453,note:'Episode start'}],
  input:{
   original_user_message:'Put the orange on the plate.',
   current_image_observation:'main_224x224@tick0'
  },
  output:{
   execution_task:'Place the orange on the purple plate.',
   semantic_changes:[],
   rationale:"Standardized 'put' to 'place' and clarified the visible purple plate as the target without altering goal semantics."
  }
 },
 {
  role:'planning',start:4.79,end:4.84,summary:'Plan initial sequence (grasp orange → place on plate) and bind current orange grasp point.',
  frames:[{id:4,label:'Main + Wrist · Tick 2',tick:2,w:80.2,z:0.453,note:'Orange ⟨159, 103⟩'}],
  input:{
   user_message:'Place the orange on the purple plate.',
   physical_state:{source:'rgbd_proprio_estimates',observed_tick:2,held_object:'none',objects:{orange:{supported:true,on:'tray'},plate:{supported:true,empty:true},bowl:{supported:true,on:'table'}}},
   completed_events:[],
   reference_availability:[
    {time_source:'current',entity:'orange',keypoint:'grasp_point',available:true},
    {time_source:'current',entity:'plate',keypoint:'placement_point',available:true},
    {time_source:'current',entity:'bowl',keypoint:'grasp_point',available:true}
   ],
   task_version:1,
   frame:2
  },
  output:{
   status:'plan_ready',
   complete_task:'Place the orange on the purple plate.',
   remaining_plan:[
    {operation:'grasp_orange',kind:'grasp',object:'orange',goal:'the orange is held clear of the tray'},
    {operation:'place_orange_plate',kind:'target',object:'orange',goal:'the orange is stably supported on the purple plate'}
   ],
   current_subgoal_template:'grasp the orange at {current.orange.grasp_point} and lift it clear of the tray',
   reference:{entity:'orange',keypoint:'grasp_point',time_source:'current'},
   policy_prompt_template:'Task: Place the orange on the purple plate.\nCurrent subgoal: grasp the orange at {current.orange.grasp_point} and lift it clear of the tray.\nCoordinates: MAIN, 224x224, <y,x> pixels.',
   rationale:'The gripper is empty and the orange rests on the tray. Grasp the orange first before transporting it to the purple plate.',
   request:null,
   handoff_action:'none'
  }
 },
 {
  role:'planning',start:16.27,end:16.32,summary:'Read confirmed grasp from scene memory; advance to placement and bind purple plate.',
  frames:[{id:12,label:'Pre-grasp · Tick 159',tick:159,w:80.2,z:0.183,note:'Approaching'},{id:13,label:'Grasped · Tick 174',tick:174,w:71.7,z:0.180,note:'Orange held'}],
  input:{
   user_message:'Place the orange on the purple plate.',
   physical_state:{source:'rgbd_proprio_estimates',observed_tick:174,held_object:'orange',objects:{orange:{supported:false,held:true},plate:{supported:true,empty:true},bowl:{supported:true,on:'table'}}},
   completed_events:[
    {operation:'grasp_orange',object:'orange',outcome:'completed',reason:'rule_grasp_lift_confirmed',entered_tick:2,completed_tick:173}
   ],
   reference_availability:[
    {time_source:'current',entity:'plate',keypoint:'placement_point',available:true},
    {time_source:'episode_start',entity:'orange',keypoint:'return_point',available:true}
   ],
   task_version:1,
   frame:174
  },
  output:{
   status:'plan_ready',
   complete_task:'Place the orange on the purple plate.',
   remaining_plan:[
    {operation:'place_orange_plate',kind:'target',object:'orange',goal:'the orange is stably supported on the purple plate'}
   ],
   current_subgoal_template:'place the orange on the purple plate at {current.plate.placement_point} and release it stably',
   reference:{entity:'plate',keypoint:'placement_point',time_source:'current'},
   policy_prompt_template:'Task: Place the orange on the purple plate.\nCurrent subgoal: place the orange on the purple plate at {current.plate.placement_point} and release it stably.\nCoordinates: MAIN, 224x224, <y,x> pixels.',
   rationale:'Orange grasp is confirmed in scene memory; advance to placing the held orange onto the purple plate.',
   request:null,
   handoff_action:'none'
  }
 },
 {
  role:'wording',start:25.92,end:25.95,summary:'Normalize mid-grasp spoken revision with explicit object-restoration order.',
  frames:[{id:20,label:'Switch · Tick 312',tick:312,w:71.7,z:0.339,note:'Orange held mid-air'}],
  input:{
   original_user_message:'No, put the bowl on the plate instead.',
   current_image_observation:'main_224x224@tick312 (orange currently held in gripper)'
  },
  output:{
   execution_task:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   semantic_changes:[],
   rationale:'User replaced the goal mid-grasp while the orange is held; made object restoration explicit before moving the blue bowl to the purple plate.'
  }
 },
 {
  role:'planning',start:25.95,end:26.00,summary:'Plan restoration-first sequence (restore orange → grasp bowl → place on plate) and bind episode_start.orange.',
  frames:[{id:4,label:'Start · Tick 0',tick:0,w:80.2,z:0.453,note:'Ref ⟨159, 103⟩'},{id:20,label:'Switch · Tick 312',tick:312,w:71.7,z:0.339,note:'Held ⟨110, 120⟩'},{id:21,label:'Return · Tick 319',tick:319,w:71.7,z:0.343,note:'Block #18 starts'}],
  showInvalidation:true,showLatency:true,
  input:{
   user_message:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   physical_state:{source:'rgbd_proprio_estimates',observed_tick:312,held_object:'orange',objects:{orange:{supported:false,held:true},plate:{supported:true,empty:true},bowl:{supported:true,on:'table'}}},
   completed_events:[],
   reference_availability:[
    {time_source:'episode_start',entity:'orange',keypoint:'return_point',available:true},
    {time_source:'current',entity:'bowl',keypoint:'grasp_point',available:true},
    {time_source:'current',entity:'plate',keypoint:'placement_point',available:true}
   ],
   task_version:2,
   frame:312
  },
  output:{
   status:'plan_ready',
   complete_task:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   remaining_plan:[
    {operation:'restore_orange',kind:'restore',object:'orange',goal:'the orange is returned to its episode-start spot and released stably'},
    {operation:'grasp_bowl',kind:'grasp',object:'bowl',goal:'the blue bowl is held clear of the table'},
    {operation:'place_bowl_plate',kind:'target',object:'bowl',goal:'the blue bowl is stably supported on the purple plate'}
   ],
   current_subgoal_template:'return the orange to its episode-start position at {episode_start.orange.return_point}, release it stably',
   reference:{entity:'orange',keypoint:'return_point',time_source:'episode_start'},
   policy_prompt_template:'Task: Return the orange to its episode-start position and release it, then place the bowl on the plate.\nCurrent subgoal: return the orange to its episode-start position at {episode_start.orange.return_point}, release it stably.\nCoordinates: MAIN, 224x224, <y,x> pixels.',
   rationale:'The orange is currently held from Task v1. Restore it to its episode-start landmark from time-indexed scene memory before grasping the bowl.',
   request:null,
   handoff_action:'none'
  }
 },
 {
  role:'verifier',accepted:true,start:32.20,end:35.75,summary:'Confirm orange returned within 6.3 mm of episode-start, stably supported, gripper open and clear.',
  frames:[{id:4,label:'Episode start · Tick 0',tick:0,w:80.2,z:0.453,note:'Target ⟨159, 103⟩'},{id:26,label:'Release · Tick 419',tick:419,w:71.7,z:0.182,note:'Gripper opening'},{id:29,label:'Verified · Tick 466',tick:466,w:80.2,z:0.191,note:'Restored ⟨158, 106⟩'}],
  input:{
   schema:'causal_visual_verifier_v2',
   user_message:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   selected_subgoal:{operation:'restore_orange',kind:'restore',object:'orange',goal:'the orange is returned to its episode-start spot and released stably',reference:{entity:'orange',keypoint:'return_point',time_source:'episode_start'}},
   entered_tick:319,
   required_checks:['object_identity','goal_relation','temporal_stability'],
   coordinate_systems:{MAIN224_yx_px:'[row,column] in fixed MAIN 224x224',RGBD_xyz_m:'calibrated RealSense RGB-D in meters'},
   stage_start:{tick:319,gripper_width_mm:71.7,orange_yx:[110,120]},
   recent_frames:[{tick:419,gripper_width_mm:71.7,orange_yx:[158,106]},{tick:466,gripper_width_mm:80.2,orange_yx:[158,106]}],
   historical_target_references:[{time_source:'episode_start',entity:'orange',yx_224:[159,103]}],
   transparent_observation_features:{fingers:{width_m:0.0802,category:'open'}}
  },
  output:{
   status:'completed',
   checks:[
    {condition:'object_identity',verdict:'pass',evidence_frames:[419,466],evidence:'The held orange is clearly identified back on the tray in both main and wrist views.'},
    {condition:'goal_relation',verdict:'pass',evidence_frames:[0,466],evidence:'Orange sits at ⟨158, 106⟩ vs episode-start ⟨159, 103⟩ (≈ 6.3 mm displacement) with gripper fully open.'},
    {condition:'temporal_stability',verdict:'pass',evidence_frames:[419,466],evidence:'Orange remains stationary and stably supported across the post-release confirmation window.'}
   ],
   reason:'The orange has been returned to its episode-start location, released cleanly, and remained stable.',
   missing_evidence:[]
  },
  guard:{passed:true,primary_sensor:'rgbd_main_camera',reason:'measured_return_within_tolerance',episode_start_yx:[159,103],measured_yx:[158,106],displacement_mm:6.26,return_tolerance_mm:25.0,gripper_width_mm:80.2}
 },
 {
  role:'planning',start:35.76,end:35.79,summary:'Read confirmed restoration from scene memory; advance to grasp the blue bowl.',
  frames:[{id:29,label:'Post-return · Tick 466',tick:466,w:80.2,z:0.191,note:'Bowl ⟨139, 179⟩'}],
  input:{
   user_message:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   physical_state:{source:'rgbd_proprio_estimates',observed_tick:466,held_object:'none',objects:{orange:{supported:true,on:'tray',restored:true},plate:{supported:true,empty:true},bowl:{supported:true,on:'table'}}},
   completed_events:[
    {operation:'restore_orange',object:'orange',outcome:'completed',reason:'visual_and_geometry_return_verified',entered_tick:319,completed_tick:465}
   ],
   reference_availability:[
    {time_source:'current',entity:'bowl',keypoint:'grasp_point',available:true},
    {time_source:'current',entity:'plate',keypoint:'placement_point',available:true}
   ],
   task_version:2,
   frame:466
  },
  output:{
   status:'plan_ready',
   complete_task:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   remaining_plan:[
    {operation:'grasp_bowl',kind:'grasp',object:'bowl',goal:'the blue bowl is held clear of the table'},
    {operation:'place_bowl_plate',kind:'target',object:'bowl',goal:'the blue bowl is stably supported on the purple plate'}
   ],
   current_subgoal_template:'grasp the blue bowl at {current.bowl.grasp_point} and lift it clear of the table',
   reference:{entity:'bowl',keypoint:'grasp_point',time_source:'current'},
   policy_prompt_template:'Task: Return the orange to its episode-start position and release it, then place the bowl on the plate.\nCurrent subgoal: grasp the blue bowl at {current.bowl.grasp_point} and lift it clear of the table.\nCoordinates: MAIN, 224x224, <y,x> pixels.',
   rationale:'Orange restoration is confirmed and gripper is empty. Next required subgoal is grasping the blue bowl.',
   request:null,
   handoff_action:'none'
  }
 },
 {
  role:'planning',start:44.34,end:44.39,summary:'Read confirmed bowl grasp from scene memory; advance to final placement on purple plate.',
  frames:[{id:35,label:'Approach · Tick 584',tick:584,w:80.2,z:0.169,note:'At bowl rim'},{id:36,label:'Grasped · Tick 595',tick:595,w:2.2,z:0.169,note:'Bowl held'}],
  input:{
   user_message:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   physical_state:{source:'rgbd_proprio_estimates',observed_tick:595,held_object:'bowl',objects:{orange:{supported:true,on:'tray',restored:true},plate:{supported:true,empty:true},bowl:{supported:false,held:true}}},
   completed_events:[
    {operation:'restore_orange',object:'orange',outcome:'completed',reason:'visual_and_geometry_return_verified',entered_tick:319,completed_tick:465},
    {operation:'grasp_bowl',object:'bowl',outcome:'completed',reason:'rule_grasp_lift_confirmed',entered_tick:466,completed_tick:594}
   ],
   reference_availability:[
    {time_source:'current',entity:'plate',keypoint:'placement_point',available:true}
   ],
   task_version:2,
   frame:595
  },
  output:{
   status:'plan_ready',
   complete_task:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   remaining_plan:[
    {operation:'place_bowl_plate',kind:'target',object:'bowl',goal:'the blue bowl is stably supported on the purple plate'}
   ],
   current_subgoal_template:'place the blue bowl on the purple plate at {current.plate.placement_point} and release it stably',
   reference:{entity:'plate',keypoint:'placement_point',time_source:'current'},
   policy_prompt_template:'Task: Return the orange to its episode-start position and release it, then place the bowl on the plate.\nCurrent subgoal: place the blue bowl on the purple plate at {current.plate.placement_point} and release it stably.\nCoordinates: MAIN, 224x224, <y,x> pixels.',
   rationale:'Restoration and bowl grasp are both confirmed in scene memory; execute final placement on the purple plate.',
   request:null,
   handoff_action:'none'
  }
 },
 {
  role:'verifier',accepted:true,start:51.46,end:51.62,summary:'Confirm blue bowl stably on purple plate and orange restored prior to placement (4/4 contract pass).',
  frames:[{id:4,label:'Start · Tick 0',tick:0,w:80.2,z:0.453,note:'Initial scene'},{id:29,label:'Restored · Tick 466',tick:466,w:80.2,z:0.191,note:'Orange back'},{id:41,label:'Final · Tick 694',tick:694,w:0.5,z:0.209,note:'Bowl on plate'}],
  input:{
   schema:'causal_visual_verifier_v2',
   user_message:'Return the orange to its episode-start position and release it, then place the bowl on the plate.',
   selected_subgoal:{operation:'place_bowl_plate',kind:'target',object:'bowl',goal:'the blue bowl is stably supported on the purple plate',reference:{entity:'plate',keypoint:'placement_point',time_source:'current'}},
   entered_tick:595,
   required_checks:['object_identity','goal_relation','temporal_stability'],
   coordinate_systems:{MAIN224_yx_px:'[row,column] in fixed MAIN 224x224',RGBD_xyz_m:'calibrated RealSense RGB-D in meters'},
   stage_start:{tick:595,gripper_width_mm:2.2,bowl_yx:[139,179]},
   recent_frames:[{tick:694,gripper_width_mm:0.5,bowl_yx:[139,132],plate_yx:[143,123]}],
   historical_target_references:[{time_source:'episode_start',entity:'orange',yx_224:[159,103]}],
   transparent_observation_features:{fingers:{width_m:0.0005,category:'released_clear'}}
  },
  output:{
   status:'completed',
   checks:[
    {condition:'object_identity',verdict:'pass',evidence_frames:[694],evidence:'Blue bowl seated on purple plate while restored orange remains undisturbed on the tray.'},
    {condition:'goal_relation',verdict:'pass',evidence_frames:[466,694],evidence:'Bowl is centered on the plate at ⟨139, 132⟩ and restore_orange (tick 465) strictly preceded placement (tick 701).'},
    {condition:'temporal_stability',verdict:'pass',evidence_frames:[694],evidence:'Both the bowl on the plate and the restored orange remain stationary after release.'}
   ],
   reason:'Final revised goal and object-restoration order are verified across visual and geometric checks.',
   missing_evidence:[]
  },
  guard:{passed:true,primary_sensor:'rgbd_main_camera',reason:'measured_goal_and_order_verified',bowl_yx:[139,132],plate_yx:[143,123],orange_restored_tick:465,bowl_placed_tick:701}
 }
];

$('calls').innerHTML=rCalls.map((c,i)=>`<button data-call="${i}" style="--role:${rRoleCol[c.role]}"><i>${pad(i+1)}</i><span>${rRoles[c.role]}</span><small>${fmtSec(c.end)}</small></button>`).join('');
$('r-switches').innerHTML=['Overview','VLA & Binder','Checks'].map((x,i)=>`<button data-panel="${i}">${x}</button>`).join('');

const rPlot=$('plot'),rG=rPlot.getContext('2d'),zCurve=new Path2D();
const zMin=0.14,zMax=0.47;
D.ticks.forEach((tk,j)=>{
 const px=2+(tk[0]/56)*955;
 const py=132-((tk[4]-zMin)/(zMax-zMin))*120;
 zCurve[j?'lineTo':'moveTo'](px,clamp(py,8,132));
});
const closeBands=[[16.266,32.1998],[44.3338,51.4641]];
let rPanel=0,lastTickIdx=-2,lastInspectKey='';

const gripperSVG=mm=>{
 const h=clamp(mm/82,0,1)*36+1,xL=(65-h-9).toFixed(1),xR=(65+h).toFixed(1),iL=(65-h).toFixed(1),iR=(65+h).toFixed(1);
 return `<svg viewBox="0 0 130 82" role="img" aria-label="Gripper opening ${mm.toFixed(1)} mm"><rect x="59" y="2" width="12" height="14" rx="3" fill="currentColor"/><rect x="12" y="13" width="106" height="15" rx="5" fill="currentColor"/><rect x="19" y="18.5" width="92" height="4" rx="2" fill="var(--card)" opacity=".45"/><rect x="${xL}" y="25" width="9" height="33" rx="3.5" fill="currentColor"/><rect x="${xR}" y="25" width="9" height="33" rx="3.5" fill="currentColor"/><path d="M${iL} 54v19M${iR} 54v19M${iL} 68H${iR}" fill="none" stroke="var(--action)" stroke-width="2.2" stroke-linecap="round"/></svg>`;
};
function drawTelemetry(t){
 const tkIdx=D.ticks.findLastIndex(r=>r[0]<=t);
 const tk=D.ticks[tkIdx];
 const reqIdx=at(D.req,t);
 const req=D.req[reqIdx];
 const x=2+955*clamp(t/56,0,1);
 rG.clearRect(0,0,960,140);
 rG.lineWidth=2;rG.strokeStyle='#9586ba48';
 for(let j=0;j<3;j++){rG.beginPath();rG.moveTo(0,12+j*60);rG.lineTo(960,12+j*60);rG.stroke()}
 closeBands.forEach(([a,b])=>{
  rG.fillStyle='#0bae9a22';
  rG.fillRect(2+a/56*955,0,(b-a)/56*955,140);
 });
 rG.save();rG.setLineDash([5,5]);rG.strokeStyle='#ae5416aa';rG.lineWidth=2;
 const sx=2+25.9816/56*955;rG.beginPath();rG.moveTo(sx,0);rG.lineTo(sx,140);rG.stroke();rG.restore();
 rG.lineWidth=4;rG.strokeStyle='#8475b984';rG.stroke(zCurve);
 rG.save();rG.beginPath();rG.rect(0,0,x,140);rG.clip();rG.strokeStyle='#0bae9a';rG.stroke(zCurve);rG.restore();
 rG.fillStyle='#9363ed';rG.fillRect(x-2,0,4,140);
 if(tkIdx===lastTickIdx&&$('sessionTime')){
  $('sessionTime').textContent=fmtSec(t);
  return;
 }
 lastTickIdx=tkIdx;
 $('stepBack').disabled=tkIdx<=0;
 $('stepNext').disabled=tkIdx>=D.ticks.length-1;
 const tickNo=tk?tk[1]:0;
 const phaseLabel=t<4.65?'Ready':t<25.98?'Source task':t<35.75?'Restoring orange':t<51.62?'Revised goal':'Complete';
 $('clocks').innerHTML=`<span>Session <b id="sessionTime">${fmtSec(t)}</b></span><span>Control tick <b>${tickNo} / 702</b></span><span>VLA block <b>${req?.block?'#'+pad(req.block)+' / 38':'—'}</b></span><span>RTT <b>${req?Math.round(req.rtt)+' ms':'—'}</b></span><strong>${phaseLabel}</strong>`;
 const cmd=tkIdx>=0&&TEL?.cmds?.[tkIdx];
 $('commands').textContent=cmd?'Action (8D · 7 joints + grip)   [ '+fixed(cmd,4)+' ]':'Awaiting first control tick.';
 if(!tk){
  $('sample').textContent='Pre-execution · awaiting command';
  $('width').textContent='80.2 mm · OPEN';
  $('pose').innerHTML=`${gripperSVG(80.2)}<small>Gripper width</small><b>80.2 mm · OPEN</b>`;
  $('values').innerHTML='<small>End effector · XYZ (m)</small><b>0.5746  -0.0360  0.4527</b><small>Quaternion · XYZW</small><b>-0.9165  -0.3817  0.0953  0.0724</b>';
  return;
 }
 const mm=tk[6],closed=!!tk[5];
 $('sample').textContent=`Control tick ${tk[1]} · 15 Hz sync · EEF Z ${tk[4].toFixed(3)} m`;
 $('width').textContent=`Z ${tk[4].toFixed(3)} m · ${mm.toFixed(1)} mm`;
 $('pose').innerHTML=`${gripperSVG(mm)}<small>Gripper state</small><b>${mm.toFixed(1)} mm · ${closed?'CLOSE':'OPEN'}</b>`;
 const quat=TEL?.quats?.[tkIdx]||[-0.9165,-0.3817,0.0953,0.0724];
 $('values').innerHTML=`<small>End effector · XYZ (m)</small><b>${fixed([tk[2],tk[3],tk[4]],4)}</b><small>Quaternion · XYZW</small><b>${fixed(quat,4)}</b>`;
}

function invalidationHTML(){
 return `<div class="chunk-bar"><div class="chunk-bar-head"><strong>Action-queue invalidation · Block #17 → Block #18</strong><span>4/16 rows sent (ticks 315–318) · 12 stale rows cleared</span></div><div class="chunk-slots">${Array.from({length:16},(_,k)=>`<i class="${k<4?'sent':'cleared'}">${k<4?k+1:'×'}</i>`).join('')}</div></div>`;
}
function latencyHTML(){
 const nodes=[['0 ms','Speech end','Qwen-Omni VAD'],['255 ms','Task accepted','robot_revise_task → v2'],['470 ms','First new action','Block #18 · tick 322'],['657 ms','Return motion','Orange retracts to tray']];
 return `<div class="latency-strip">${nodes.map(([ms,a,b])=>`<div class="latency-node"><strong>${ms}</strong><b>${a}</b><small>${b}</small></div>`).join('')}</div>`;
}
const rOpNames={grasp_orange:'Grasp orange',place_orange_plate:'Place orange on plate',restore_orange:'Return orange to start',grasp_bowl:'Grasp blue bowl',place_bowl_plate:'Place bowl on plate'};
const rPrettyOp=s=>rOpNames[s]||s.replaceAll('_',' ').replace(/^\w/,c=>c.toUpperCase());
const rPrettyHeld=s=>!s||s==='none'?'Nothing':s.replaceAll('_',' ').replace(/^\w/,c=>c.toUpperCase());
const rPrettySub=s=>esc(s)
 .replace('{current.orange.grasp_point}','<span class="coord-chip">Orange grasp ⟨159, 103⟩</span>')
 .replace('{episode_start.orange.return_point}','<span class="coord-chip">Episode-start orange ⟨159, 103⟩</span>')
 .replace('{current.plate.placement_point}','<span class="coord-chip">Purple plate ⟨143, 123⟩</span>')
 .replace('{current.bowl.grasp_point}','<span class="coord-chip">Blue bowl grasp ⟨139, 179⟩</span>');
function renderEvidence(c){
 let html=`<div class="evidence">${c.frames.map(f=>`<div><div class="ev-pair"><img src="replay/policy/${String(f.id).padStart(5,'0')}_main.jpg" alt="${f.label} main"><img src="replay/policy/${String(f.id).padStart(5,'0')}_wrist.jpg" alt="${f.label} wrist"></div><b>${f.label}</b><span>${f.w.toFixed(1)} mm</span><small>Z ${f.z.toFixed(3)} m · ${f.note}</small></div>`).join('')}</div>`;
 if(c.showInvalidation)html+=invalidationHTML();
 if(c.showLatency)html+=latencyHTML();
 if(c.role==='wording')html+=kv('Spoken request',c.input.original_user_message)+kv('Normalized task',c.output.execution_task);
 if(c.role==='planning'){
  const held=rPrettyHeld(c.input.physical_state.held_object),doneN=c.input.completed_events.length;
  const steps=c.output.remaining_plan.map(p=>`<span class="plan-step">${esc(rPrettyOp(p.operation))}</span>`).join('<span class="plan-arrow">→</span>');
  html+=kvHTML('Observed state',`<span class="badge info">Holding: ${esc(held)}</span> <span class="badge ok">${doneN} stage${doneN===1?'':'s'} completed</span>`)+kvHTML('Remaining plan',`<div class="plan-flow">${steps}</div>`)+kvHTML('Next subgoal',`<b>${rPrettySub(c.output.current_subgoal_template)}</b>`);
 }
 if(c.role==='verifier'){
  const g=c.guard;
  const gTxt=g?.displacement_mm!=null?`${g.reason.replaceAll('_',' ')} · ${g.displacement_mm.toFixed(1)} mm (tolerance ${g.return_tolerance_mm.toFixed(0)} mm)`:g?g.reason.replaceAll('_',' '):'verified';
  html+=kvHTML('Stage decision',`<span class="badge ok">✓ ${esc(c.output.status)}</span>`)+kv('Geometry check',gTxt)+c.output.checks.map(ch=>kvHTML(ch.condition.replaceAll('_',' ').replace(/^\w/,s=>s.toUpperCase()),`<span class="badge ok">✓ ${esc(ch.verdict)}</span> <span>${esc(ch.evidence)}</span>`)).join('');
 }
 const rawOut=c.guard?{accepted:c.accepted,output:c.output,guard:c.guard}:{output:c.output};
 html+=`<details class="raw-drawer"><summary>Inspect raw agent I/O (JSON)</summary>${code(c.input)}${code(rawOut)}</details>`;
 return html;
}
function drawInspector(t){
 const ci=rCalls.findLastIndex(c=>c.start<=t),c=rCalls[ci];
 const reqIdx=at(D.req,t),req=D.req[reqIdx];
 const key=[ci,rPanel,rPanel===1?reqIdx:0,rPanel===2?Math.floor(t>=51.62?4:t>=35.75?2:t>=25.98?1:0):0].join('|');
 if(key===lastInspectKey)return;
 lastInspectKey=key;
 all('#calls button').forEach((b,j)=>{b.classList.toggle('on',j===ci);b.setAttribute('aria-pressed',j===ci)});
 all('#r-switches button').forEach((b,j)=>{b.classList.toggle('on',j===rPanel);b.setAttribute('aria-pressed',j===rPanel)});
 $('toCall').textContent=c?`Inspect ${rRoles[c.role]} · Call ${pad(ci+1)} / 09 ↓`:'Explore all nine real-robot agent calls ↓';
 const nav=c?`<div class="dec-nav"><span>${fmtSec(c.start)} → ${fmtSec(c.end)}</span><button data-call="${ci-1}" ${ci<=0?'disabled':''} aria-label="Previous call">‹</button><button data-call="${ci+1}" ${ci>=rCalls.length-1?'disabled':''} aria-label="Next call">›</button></div>`:'<span>Select any call above</span>';
 $('decision').innerHTML=`<div class="dec-head"><strong>${c?`${rRoles[c.role]} Agent · ${pad(ci+1)} / 09`:'Before the first agent call'}</strong>${nav}</div><p>${c?c.summary:'End-to-end online trial: Calls 01–03 execute Task v1, and Calls 04–09 handle the mid-grasp revision (Task v2).'}</p>`;
 let html='';
 if(rPanel===1){
  const cur=Math.max(0,reqIdx);
  const r=D.req[cur],spec=subgoalSpecs[r.prompt]||{text:r.prompt,ref:'Point Grounding'};
  const rev=r.t>=25.9816;
  const fullTask=rev?'Return the orange to its episode-start position and release it, then place the bowl on the plate.':'Put the orange on the plate.';
  const plainSub=spec.text.replaceAll('&lt;','<').replaceAll('&gt;','>');
  const vlaInput=`Task: ${fullTask}\nCurrent subgoal: ${plainSub}\nCoordinates: MAIN, 224x224, <y,x> pixels.`;
  html=`<div class="pager"><button data-req="${cur-1}" ${cur<=0?'disabled':''}>‹ Previous</button><strong>π0.5 · #${pad(r.block)} / 38</strong><button data-req="${cur+1}" ${cur>=D.req.length-1?'disabled':''}>Next ›</button></div>`;
  html+=kvHTML('Reference Binder',`<span class="coord-chip">${esc(spec.ref)}</span>`)+kv('Active subgoal',plainSub)+kv('Inference timing',`${fmtSec(r.t)} · tick ${r.tick} · RTT ${r.rtt.toFixed(1)} ms`);
  const chunk=TEL?.chunks?.[r.block-1];
  html+=`<details class="raw-drawer"><summary>Inspect VLA input &amp; action chunk</summary>${code(vlaInput)}${chunk?code(chunk):''}</details>`;
 }else if(rPanel===2){
  const done=t>=51.6192;
  const mk=(ok,txt)=>`<span class="badge ${ok?'ok':'info'}">${ok?'✓ pass':'pending'}</span> <span>${esc(txt)}</span>`;
  html=[
   kvHTML('Mid-grasp revision accepted',mk(t>=25.9816,t>=25.9816?'Task v2 supersedes v1 at 25.98 s':'Waiting for voice switch')),
   kvHTML('Stale action queue cleared',mk(t>=25.9816,t>=25.9816?'Block #17 (4/16 sent, 12 cleared) → Block #18':'Not triggered yet')),
   kvHTML('Orange restored to start',mk(t>=35.75,t>=35.75?'⟨158, 106⟩ vs start ⟨159, 103⟩ (≈ 6.3 mm)':'Pending return')),
   kvHTML('Bowl placed on purple plate',mk(done,done?'Tick 701, stably supported':'Pending placement')),
   kvHTML('Restoration order verified',mk(done,done?'Orange restored (tick 465) before bowl placement (tick 701)':'Pending completion'))
  ].join('')+invalidationHTML()+latencyHTML();
 }else if(!c){
  html=`<button data-call="0" class="first-call">Jump to Call 01 (Wording) at 4.79 s →</button>`;
 }else{
  html=renderEvidence(c);
 }
 $('detail').innerHTML=html;$('detail').scrollTop=0;
}
const cloudImg=ctx.createImageData(640,360),pixels=new Uint32Array(cloudImg.data.buffer),depths=new Float32Array(pixels.length);
let yaw=-.15,pitch=.08,drag=null,frame=-1,cloudFailure=false;
function draw3d(force=false){
 const cloud=window.CLOUD;if(!cloud)return;
 const k=Math.max(0,cloud.ts.findLastIndex(x=>x<=v.currentTime));
 if(k===frame&&!force)return;
 frame=k;
 const u=atob(cloud.frames[k]),a=Math.cos(yaw),b=Math.sin(yaw),d=Math.cos(pitch),e=Math.sin(pitch);
 depths.fill(99);pixels.fill(0xff241918);
 for(let j=0;j<72;j++)for(let i=0;i<128;i++){
  const h=(j*128+i)*5,z=(u.charCodeAt(h)+256*u.charCodeAt(h+1))*.001;
  if(!z||z>1.78)continue;
  const x=(5*i+2-320.029)*z/455.717,y=(5*j+2-185.018)*z/455.640,dz=z-1.14,x0=a*x+b*dz,z0=a*dz-b*x,y0=d*y-e*z0,Z=d*z0+e*y+1.14;
  if(Z<.1)continue;
  const X=Math.round(320+440*x0/Z),Y=Math.round(180+440*y0/Z),r=clamp(Math.round(2.55/Z),1,4);
  if(X<r||Y<r||X>=640-r||Y>=360-r)continue;
  const color=(255<<24)|(u.charCodeAt(h+4)<<16)|(u.charCodeAt(h+3)<<8)|u.charCodeAt(h+2);
  for(let yy=-r;yy<=r;yy++)for(let xx=-r;xx<=r;xx++){
   const q=(Y+yy)*640+X+xx;if(Z<depths[q]){pixels[q]=color;depths[q]=Z}
  }
 }
 ctx.putImageData(cloudImg,0,0);
}
cv.onpointerdown=e=>{if(view!==4)return;cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]};
cv.onpointermove=e=>{if(view===4&&drag){yaw=drag[2]+(e.clientX-drag[0])*.008;pitch=clamp(drag[3]+(e.clientY-drag[1])*.008,-1.3,1.3);draw3d(true)}};
cv.onlostpointercapture=()=>drag=null;
function note(){
 const msg=view===4?(window.CLOUD?'Drag to rotate':cloudFailure?'Point cloud unavailable':'Loading 3D…'):aux.readyState<2?'Loading…':view===3?'Depth · 0.3–1.3 m':'';
 const str=[msg,v.currentTime>51.6?'Last sensor frame':''].filter(Boolean).join(' · ');
 $('viewnote').hidden=!str;if(str!==$('viewnote').textContent)$('viewnote').textContent=str;
}
function drawSensor(){
 if(view>0&&view<4&&aux.readyState>=2&&!aux.seeking)ctx.drawImage(aux,0,360*(view-1),640,360,0,0,640,360);
}
function sync(force=false){
 if(!view||view===4){aux.pause();return}
 const now=Math.min(v.currentTime,51.6);
 if(aux.preload==='none'){aux.preload='auto';aux.load()}
 if(aux.readyState===0)return;
 if(!aux.seeking&&Math.abs(now-aux.currentTime)>(force ? .012 : .115))aux.currentTime=now;
 aux.playbackRate=v.playbackRate;
 if(v.paused||v.seeking||v.currentTime>=51.6)aux.pause();
 else if(aux.paused&&aux.readyState>1)aux.play().catch(()=>{});
 drawSensor();
}
aux.onloadedmetadata=()=>sync(true);
aux.onseeked=()=>{if(view>0&&view<4){sync(v.paused);note()}};
aux.onloadeddata=()=>{sync(true);note()};
function setView(i){
 view=i;all('#viewdock button').forEach(b=>{const on=+b.dataset.cam===i;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});cv.hidden=!i;cv.classList.toggle('e-drag',i===4);
 $('markswitch').disabled=i!==0;$('restore').hidden=!i;$('viewnote').hidden=!i;
 if(i===4){
  if(!window.CLOUD&&!cloudLoading){
   cloudLoading=true;const s=document.createElement('script');s.src='replay/clouds.js';
   s.onload=()=>{if(view===4){note();draw3d(true)}};
   s.onerror=()=>{cloudFailure=true;note()};document.head.append(s);
  }
  draw3d(true)
 }
 sync(true);render(true);
}
function state(){
 $('play').innerHTML=icon(v.paused?'play':'pause');
 $('sound').innerHTML=icon(v.muted?'mute':'audio');
 $('sound').setAttribute('aria-label',v.muted?'Unmute':'Mute');
 $('bigplay').hidden=!v.paused||!!view||(time()>0&&!v.ended);
 $('captions').classList.toggle('off',!cc);
 $('captions').setAttribute('aria-pressed',cc);
 $('markswitch').classList.toggle('on',annotations);
 $('markswitch').setAttribute('aria-pressed',annotations);
 all('#speeds button').forEach(b=>b.classList.toggle('on',+b.dataset.rate===v.playbackRate));
 $('rate').textContent=v.playbackRate+'×';
}
function render(){
 const t=time();drawRollout(t);drawTelemetry(t);drawInspector(t);
 $('elapsed').style.width=t/56*100+'%';$('time').value=t;
 const line=cc&&capt.find(r=>r[0]<=t&&r[1]>t);
 $('cc').hidden=!line;
 if(line&&$('cc').dataset.text!==line[3]){
  $('cc').dataset.text=line[3];
  $('cc').innerHTML='<b>'+(line[2]?'SHINE':'USER')+'</b>'+line[3];
 }
 if(view===4)draw3d();
 if(view)note();
}
function seek(t){v.currentTime=clamp(t,0,56);sync(true);render();state()}
function start(){v.play().catch(()=>{v.controls=true})}
function loop(){render();sync();if(!v.paused)raf=requestAnimationFrame(loop)}
v.onplay=()=>{
 document.querySelectorAll('video:not([data-aux])').forEach(el=>el.pause());
 cancelAnimationFrame(raf);state();loop()
};
v.onpause=()=>{cancelAnimationFrame(raf);state();sync(true);render()};
v.onended=state;v.onvolumechange=state;v.onloadeddata=render;
v.onseeked=()=>{state();sync(true);render()};
v.ontimeupdate=render;v.onwaiting=()=>aux.pause();v.onratechange=()=>{state();sync()};
document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO'&&!e.target.hasAttribute('data-aux'))v.pause()},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()});
const toggle=()=>v.paused?start():v.pause();
$('play').onclick=$('bigplay').onclick=v.onclick=toggle;
cv.onclick=()=>{if(view!==4)toggle()};
$('prior').onclick=()=>seek(phaseTimes[Math.max(0,prevStage()-1)]);
$('after').onclick=()=>seek(phaseTimes[Math.min(8,prevStage()+1)]);
$('replay').onclick=()=>{seek(0);start()};
$('markswitch').onclick=()=>{annotations=!annotations;state();render()};
$('captions').onclick=()=>{cc=!cc;state();render()};
$('sound').onclick=()=>{v.muted=!v.muted;state()};
$('rate').onclick=()=>v.playbackRate=v.playbackRate===2 ? .5 : v.playbackRate*2;
$('restore').onclick=()=>{setView(0);state()};
$('full').onclick=()=>{
 const left=root.querySelector('.left');
 if(document.fullscreenElement)document.exitFullscreen();
 else if(left.requestFullscreen)left.requestFullscreen().catch(()=>v.webkitEnterFullscreen?.());
 else v.webkitEnterFullscreen?.()
};
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const {cam,rate,t,event,call,panel,req,mem}=b.dataset;
 if(cam!=null){setView(+cam);state()}
 if(rate!=null)v.playbackRate=+rate;
 if(t!=null){seek(+t);if(b.classList.contains('jump'))start()}
 if(event!=null)seek(stepEvents[+event][0]+.0001);
 if(call!=null&&rCalls[+call]){v.pause();seek(rCalls[+call].end+.001)}
 if(panel!=null){rPanel=+panel;lastInspectKey='';drawInspector(time())}
 if(mem!=null){memIdx=+mem;priorCard='';drawRollout(time())}
 if(req!=null){const idx=clamp(+req,0,D.req.length-1);v.pause();seek(D.req[idx].t+.001)}
});
$('plot').onclick=e=>{v.pause();const r=e.currentTarget.getBoundingClientRect();seek(clamp((e.clientX-r.left)/r.width,0,1)*56)};
$('stepBack').onclick=()=>{v.pause();const i=Math.max(0,lastTickIdx-1);seek(D.ticks[i][0]+.001)};
$('stepNext').onclick=()=>{v.pause();const i=Math.min(D.ticks.length-1,Math.max(0,lastTickIdx+1));seek(D.ticks[i][0]+.001)};
const focusEl=(sec,target)=>{v.pause();sec.scrollIntoView({block:'start'});target?.focus({preventScroll:true})};
$('toCall').onclick=()=>focusEl(root.querySelector('.inspect'),root.querySelector('#calls .on')||root.querySelector('#calls button'));
$('toVideo').onclick=()=>focusEl(root.querySelector('.execution'),$('play'));
$('time').oninput=e=>seek(+e.target.value);
$('time').onpointermove=e=>{
 const box=$('time').getBoundingClientRect(),x=clamp((e.clientX-box.left)/box.width,0,1);
 $('hover').hidden=false;$('hover').style.left=clamp(x*100,6,94)+'%';$('hover').textContent=stamp(x*56);
};
$('time').onpointerleave=()=>$('hover').hidden=true;
const bar=$('phases');
function scrub(e){
 const b=bar.getBoundingClientRect();seek((e.clientX-b.left)/b.width*56)
}
bar.onpointerdown=e=>{bar.setPointerCapture(e.pointerId);scrub(e)};
bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId))scrub(e)};
bar.onkeydown=e=>{if(e.target.dataset.phase&&['Enter',' '].includes(e.key)){e.preventDefault();seek(phaseTimes[+e.target.dataset.phase])}};
$('marks').innerHTML=D.steps.map((s,i)=>'<i class="'+(i===2?'hot':'')+'" style="left:'+s.t/56*100+'%"></i>').join('');
all('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));
const figure=document.getElementById('e-full');
document.querySelectorAll('.paper-panel .e-open').forEach(b=>b.onclick=e=>{
 const panel=b.closest('figure'),img=panel.querySelector('img');
 v.pause();
 figure.querySelector('img').src=img.src;
 figure.querySelector('img').alt=img.alt;
 figure.querySelector('strong').textContent=panel.querySelector('figcaption span').innerText.replace(/\s+/g,' ').replace(/(5[ab]) /,'$1 · ');
 figure.querySelector('a').href=img.src;
 figure.dataset.panel=panel.id;
 figure.showModal();
 const rect=figure.getBoundingClientRect();
 figure.style.setProperty('--click-x',e.detail?clamp(e.clientX-rect.left,0,rect.width)+'px':'50%');
 figure.style.setProperty('--click-y',e.detail?clamp(e.clientY-rect.top,0,rect.height)+'px':'50%');
});
figure.querySelector('button').onclick=()=>figure.close();
figure.onclick=e=>{if(e.target===figure)figure.close()};
stageSetup();setView(0);state();
const atTime=Number(new URLSearchParams(location.search).get('at'));
if(atTime>0)seek(atTime);
root.querySelectorAll('link').forEach(el=>{el.onload=()=>{priorEvent=-1;render()}});
})();
