(() => {
'use strict';
const real=document.querySelector('#trace'), host=document.querySelector('#simulation');
const realRoot=real.shadowRoot,root=host.attachShadow({mode:'open'});
const rawD=window.shineTrace, T=window.t3Data;
const segs=[[0,5.55,4.4],[5.55,10.94,5.39],[10.94,11.75,0.81],[11.75,18.8,6.45],[18.8,33.73,6.25],[33.73,41.21,7.48],[41.21,91.5,5.5],[91.5,94.97,3],[94.97,134.78,6],[134.78,138.6,2.2],[138.6,155.93,14],[155.93,163.3,2],[163.3,172.5,8.5],[172.5,187.1,7.02]];
const mapT=t=>{let acc=0;for(const [a,b,nd] of segs){if(t<=b)return acc+Math.max(0,t-a)/(b-a)*nd;acc+=nd}return acc};
const D={
 ...rawD,
 clock:rawD.clock.map(r=>[mapT(r[0]),...r.slice(1)]),
 events:rawD.events.map(e=>({...e,time:mapT(e.time)})),
 calls:rawD.calls.map(c=>({...c,start:mapT(c.start),end:mapT(c.end)})),
 chunks:rawD.chunks.map(c=>({...c,t:mapT(c.t)}))
};
const calls=D.calls, chunks=D.chunks, end=79.0;
const tSwitch=mapT(10.94), tRevised=mapT(20.39684), tAtTarget=mapT(169.78761), tComplete=mapT(175.89341);
const kpName=k=>k==='K1'?'Grasp point':k==='K3'?'Placement point':'Target point';
const $=id=>root.getElementById(id),q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
const pad=x=>String(x).padStart(2,'0'), fmt=x=>x.toFixed(2)+' s';
const stamp=x=>{const tenths=Math.round(x*10);return pad(Math.floor(tenths/600))+':'+(tenths%600/10).toFixed(1).padStart(4,'0')};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const code=x=>`<pre>${esc(typeof x==='string'?x:JSON.stringify(x,null,2))}</pre>`;
const roles={wording:'Wording',planning:'Planning',verifier:'Verification',recovery:'Recovery'};
const icon=id=>realRoot.getElementById(id).innerHTML;
const tabs=(items,attr)=>items.map((x,i)=>`<button data-${attr}="${i}">${x}</button>`).join('');
const select=(s,i)=>all(s).forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)});
const phases=[
 [0,'Preparation','Open the middle drawer','Initial command accepted; robot begins opening the middle drawer.',0],
 [10.94,'Revision','Stop and hold','User interrupts: close the drawer first, then put the wine bottle on the cabinet.',1],
 [20.39684,'Planning','Preserve the order','Wording and planning formalize the revised two-stage goal.',1],
 [33.72916,'Execution','Close the drawer','First revised subgoal executes with text-only conditioning.',2],
 [41.20682,'Verification','Check the handle','Only one valid depth sample is visible; requesting another view.',3],
 [61.41038,'Recovery','Resolve occlusion','Calibrated ray check passes, but a clearer view is requested for confirmation.',3],
 [94.97472,'Verification','Confirm closure','All four views report valid handle depth; drawer closure confirmed.',3],
 [111.54478,'Planning','Read scene memory','Planner reads confirmed drawer closure and schedules bottle grasp.',1],
 [138.60259,'Execution','Grasp the bottle','Point Grounding binds the bottle grasp point in the current main image.',2],
 [155.93034,'Planning','Select destination','Bottle lift confirmed; planner schedules final cabinet-top placement.',1],
 [163.30344,'Execution','Place and release','Point Grounding binds the cabinet-top placement point and releases the bottle.',2],
 [175.89341,'Complete','Verify final scene','Wine bottle remains stably supported on the cabinet across the check window.',3]
].map(([t,...rest])=>[mapT(t),...rest]);
const summaries=[
 'Use the handle and preserve the order of the two tasks.',
 'Close the drawer → grasp the bottle → place it on the cabinet.',
 'Visual check says complete, but only 1 of 4 views has handle depth, so geometry verification blocks completion.',
 'Request a new observation without disturbing the drawer.',
 'Handle depth is missing. The calibrated ray check passes, so SHINE requests a clearer view to confirm closure.',
 'Move slightly for a clearer view of the cabinet handle.',
 'All four views have valid handle depth; drawer closure is confirmed.',
 'Read the confirmed drawer closure from memory and ground the wine bottle grasp point.',
 'Read the confirmed bottle grasp from memory and ground the cabinet-top placement point.'
];
const subtitles=[
 [0.20, 2.25, 'User', 'Open the middle drawer of the cabinet.'],
 [2.50, 4.38, 'SHINE', "Okay, I'll open the middle drawer."],
 [9.79, 16.75, 'User', 'Stop. First, please close the middle drawer. Then put the wine bottle on top of the cabinet.'],
 [17.15, 21.55, 'SHINE', "Okay, I'll close the middle drawer first, then put the wine bottle on top of the cabinet."],
 [73.65, 76.80, 'SHINE', 'Done. The wine bottle is on top of the cabinet.']
];
const log=[
 [0.20,'User',subtitles[0][3]],
 [2.50,'Qwen-Omni',subtitles[1][3]],
 [mapT(5.39148),'Task Manager','Task v1 accepted · Open the middle drawer.'],
 [mapT(5.55218),'Source','Initial motion begins (opening middle drawer).'],
 [9.79,'User',subtitles[2][3]],
 [mapT(11.70098),'Task Manager','Paused · Arm halted cleanly on interruption (step 114).'],
 [17.15,'Qwen-Omni',subtitles[3][3]],
 [tRevised,'Task Manager','Task v2 accepted · Revision supersedes initial task.'],
 [mapT(33.72916),'VLA (π0.5)','Close the middle drawer using its handle.'],
 [mapT(33.95245),'VLA (π0.5)','First revised action chunk executed.'],
 [mapT(37.3188),'Verification','Drawer reaches closed gap; checking depth & stability.'],
 [mapT(138.60259),'Binder','Point Grounding → Grasp point ⟨98, 125⟩ · wine bottle.'],
 [mapT(155.93034),'Scene Memory','Bottle grasp confirmed by upward lift and gripper co-motion.'],
 [mapT(163.30344),'Binder','Point Grounding → Placement point ⟨95, 182⟩ · cabinet top.'],
 [tAtTarget,'Verification','Wine bottle reaches cabinet top; checking release stability.'],
 [tComplete,'Task Manager','Completed · Drawer closed first, wine bottle stably placed.'],
 [73.65,'Qwen-Omni',subtitles[4][3]],
 ...calls.flatMap((c,i)=>[[c.start,roles[c.role],`Call ${i+1} · Request sent.`],[c.end,roles[c.role],summaries[i]]])
].sort((a,b)=>a[0]-b[0]);
root.innerHTML=`<link rel="stylesheet" href="replay/trace.css"><link rel="stylesheet" href="replay/simulation.css">
<div class="execution"><div class="lead"><div class="intro"><div class="label">Audio-Switch · Goal Revision (Fixture Rollback)</div>
<h3>Close the drawer first.</h3><p>SHINE closes the partially opened drawer before placing the wine bottle on the cabinet.</p></div>
<button class="jump" data-time="${tSwitch.toFixed(3)}">${realRoot.querySelector('.jump').innerHTML}</button></div>
<section class="theatre"><div class="director"><div class="left">
<div class="screen"><video id="clockMedia" playsinline muted preload="none" aria-label="HD simulation replay"></video>
<canvas id="pair" width="512" height="256" aria-label="Simulation cameras"></canvas>
<div id="ground" hidden><b></b></div>
<div id="hud"></div><div id="viewdock">${tabs(['Dual','Main','Wrist','Depth'],'view')}</div>
<span id="viewname"></span><span id="wrist">Wrist</span><button id="bigplay" aria-label="Play simulation">${icon('bigplay')}</button><div id="cc" hidden></div></div>
${realRoot.querySelector('.transport').outerHTML}</div>
<div class="phasebox"><div id="phases"></div><div id="phasekey"></div></div>
<div id="stream" tabindex="0" aria-label="Simulation events"></div>
<div class="sim-links"><button class="anchor" id="toCall"></button>
<a class="anchor" id="downloadHD" href="replay/t3-hd.mp4" download="SHINE-Sim-HD.mp4" title="Download the synchronized 2160 × 1080 replay with audio"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>HD · 1080p</a></div></div>
<div class="dash">
<section class="deck" id="task"><div class="decktop"><h3>Task manager</h3><span id="version"></span></div><div id="taskline"></div></section>
<section class="deck" id="inp"><div class="decktop"><h3>VLA input</h3><span id="callno"></span></div>
<div class="vlaRow"><canvas id="request" width="512" height="256" aria-label="Session cameras at the latest request"></canvas><code id="instruction"></code></div><p id="vf"></p></section>
<section class="deck" id="scene"><div class="decktop"><h3>Scene memory</h3><span id="revision"></span></div><div class="mem-tabs" id="memtabs"></div><div id="memory" class="mem-list"></div></section>
<section class="deck" id="rules"><div class="decktop"><h3>Revision contract</h3><span id="score"></span></div><div class="contract-bar"><i id="contractFill" style="width:0%"></i></div><div id="checks"></div></section>
</div></section></div>
<div class="sim-extra">
<section id="telemetry" class="deck"><div class="decktop"><h3>Robot state</h3><span id="sample"></span></div>
<div class="telegrid"><div id="pose"></div><div><div class="plot-title">Gripper opening <strong id="width"></strong></div><canvas id="plot" width="960" height="140" aria-label="Gripper width over the session"></canvas></div><div id="values"></div></div>
<div id="clocks"></div>
<div class="stepbar"><div id="commands"></div><div><button id="stepBack" aria-label="Previous physics step">‹ Step</button><button id="stepNext" aria-label="Next physics step">Step ›</button></div></div></section>
<section class="inspect"><div class="decktop"><h3>Agent calls</h3><span>Qwen3.8-27B · 4 roles · 9 calls</span></div>
<div id="calls"></div><div class="deck" id="reader">
<div id="decision"></div><div class="switches">${tabs(['Overview','VLA & Binder','Checks'],'panel')}</div>
<div id="detail" tabindex="0"></div></div>
<div class="inspect-foot"><button id="toVideo" class="anchor">↑ Back to replay</button>
<details class="tech-notes"><summary>Technical notes &amp; sensor guide</summary><p>Audio-Switch simulation rollout (Goal Revision · Fixture Rollback). Following the benchmark protocol, Task v1 uses a fixed 107-action source prefix to establish the interruption state, so all 9 SHINE agent calls occur online after the spoken revision (Task v2). All post-switch goal, drawer-closure, and ordering checks pass. Long LLM reasoning pauses are time-compressed for replay while physical robot motions play at natural speed (50 ms per physics step, dual 1080 × 1080 cameras).</p><p>Point Grounding reads the current main RGB frame and Reference Binder inserts ⟨y, x⟩ coordinates in the 224 × 224 policy grid (grasp point for the wine bottle, placement point for the cabinet top). The Depth view shows the initial scene, while Stage Verification checks live handle depth samples shown in Overview.</p></details></div></section></div>`;
const media=$('clockMedia'), pair=$('pair'), small=$('request');
$('time').max=end;$('time').step=.001;$('time').value=0;
q('.num span').textContent=' / 01:19';
$('speeds').innerHTML=[1,2,4,8].map(n=>`<button data-rate="${n}">${n}×</button>`).join('');
$('marks').innerHTML=calls.map(c=>`<i style="left:${100*c.end/end}%"></i>`).join('');
const colors=['var(--source)','var(--voice)','var(--action)','var(--check)'];
$('phases').innerHTML=phases.map(([t,label,name,,kind],i)=>`<i role="button" tabindex="0" data-time="${t}" title="${name}" aria-label="${name}" style="--phase:${colors[kind]};flex:${Math.max((phases[i+1]?.[0]??end)-t,10)}">${pad(i+1)}</i>`).join('');
$('phasekey').innerHTML=['Source task','Task & planning','VLA execution','Verification & recovery'].map((n,i)=>`<span><i style="background:${colors[i]}"></i>${n}</span>`).join('');
$('stream').innerHTML=log.map(([t,r,line])=>`<button class="msg" data-time="${t}"><time>${t.toFixed(1)} s</time><b style="color:${['VLA (π0.5)','Binder'].includes(r)?colors[2]:['Verification','Recovery'].includes(r)?colors[3]:['Source','Scene Memory'].includes(r)?colors[0]:colors[1]}">${r}</b><span>${esc(line)}</span></button>`).join('');
$('calls').innerHTML=calls.map((c,i)=>`<button data-call="${i}" style="--role:${colors[['wording','planning','recovery','verifier'].indexOf(c.role)]}"><i>${pad(i+1)}</i><span>${roles[c.role]}</span><small>${fmt(c.end)}</small></button>`).join('');
let view=0, panel=0, memIdx=2, captions=true, marks=true, raf, lastRow=-1, lastDetail='', lastPhase=-1, lastReq=-2, lastStep=-1;
const sheets=new Map(), depth=new Image(), requests=new Image();
// Local files have opaque origins in Chrome. Open the MP4 separately without leaving the replay.
const download=$('downloadHD');
if(location.protocol==='file:'){
 download.removeAttribute('download');
 download.target='_blank';
 download.rel='noopener';
 download.title='Open the 2160 × 1080 video in a new tab';
 download.querySelector('path').setAttribute('d','M14 4h6v6M20 4 9 15M10 5H4v15h15v-6');
}
let fallback=false;
function loadFilm(){
 if(media.hasAttribute('src'))return;
 media.preload='metadata';
 media.src=download.href;
}
media.onerror=()=>{
 if(fallback)return;
 const t=media.currentTime, resume=!media.paused;
 fallback=true;
 media.src='replay/t3.m4a';
 media.currentTime=t;
 paint();
 if(resume)play();
};
function sheet(n){
 const key=n>>5;
 if(!sheets.has(key)){
   const img=new Image();sheets.set(key,img);
   img.onload=()=>paint();
   img.src='harness/sim/'+key+'.jpg';
   if(sheets.size>5)sheets.delete(sheets.keys().next().value);
 }
 return sheets.get(key);
}
function draw(canvas,step,cam){
 const n=Math.max(0,Math.floor(step/2)-1),im=cam===3?depth:sheet(n);
 const w=cam?256:512;
 if(canvas.width!==w)canvas.width=w;
 if(!im.naturalWidth)return;
 const x=cam===3?0:(n%4)*512+(cam===2?256:0),y=cam===3?0:((n%32)>>2)*256;
 canvas.getContext('2d').drawImage(im,x,y,w,256,0,0,w,256);
}
function paint(){
 if(host.hidden)return;
 // The browser decodes the full-size pair directly. Keep the canvas for depth and legacy playback.
 pair.hidden=!fallback&&view!==3;
 media.hidden=!pair.hidden;
 if(!pair.hidden)draw(pair,Math.max(0,lastStep),view);
 const p=chunks[lastReq];
 if(p&&!requests.src)requests.src='replay/t3-requests.jpg';
 if(p&&requests.naturalWidth){
  small.getContext('2d').drawImage(requests,(lastReq%6)*512,Math.floor(lastReq/6)*256,512,256,0,0,512,256);
 }else draw(small,p?p.physics:Math.max(0,lastStep),0);
}
requests.onload=depth.onload=paint;
function camera(i){
 view=i;select('[data-view]',i);q('.screen').dataset.cam=i;
 if(i===3&&!depth.src)depth.src='harness/sim/start.webp';
 $('viewname').textContent=['Main','Main','Wrist','Initial depth · 0.7–1.6 m'][i];
 $('wrist').hidden=i!==0;paint();render();
}

function statePanel(t,i,idx){
 const rev=D.events.findLast(e=>e.time<=t)?.version||0, p=chunks[idx];
 const ready=t>=calls[0].end,closed=t>=calls[6].end,held=t>=calls[8].start,done=rev===4;
 if(memIdx===1&&rev<2)memIdx=2;
 const closing=rev>=3&&!closed;
 const key=[rev,i,idx,memIdx,closing,ready,closed,held,done,t>=tAtTarget,t>=tRevised].join();
 if(key===$('task').dataset.key)return;
 $('task').dataset.key=key;
 const badges=['READY','Task v1','PAUSED','Task v2','DONE'];
 const cls=['idle','','paused','v2','v2'];
 const tasks=['Waiting for speech','Open the middle drawer.','Arm paused on interruption.','Close the drawer, then move the bottle.','Bottle placed on top of cabinet.'];
 const notes=['Ready for spoken command','Initial task · opening middle drawer','Holding position while user revises goal','Revised task supersedes v1 · close drawer first','All contract checks verified'];
 $('version').textContent=badges[rev];
 $('version').className=cls[rev];
 $('taskline').innerHTML=`<b>${tasks[rev]}</b><p>${notes[rev]}</p>`;
 $('callno').textContent=p?`#${pad(idx+1)} / 60`:rev===1?'SOURCE':'WAITING';
 const subText=p?p.prompt.split('\n')[1].replace('Current subgoal: ',''):rev===1?'Opening the middle drawer (source task)':ready?'Planning next subgoal…':rev===3?'Normalizing revised task…':'Awaiting revised subgoal.';
 $('instruction').textContent=subText;
 $('instruction').classList.toggle('idle',!p);
 $('vf').innerHTML=p?`<span class="pill">${p.yx?kpName(p.ref.keypoint)+' ⟨'+p.yx.join(', ')+'⟩':'Text-only subgoal'}</span><span>π0.5 · Frame ${p.frame}</span>`:rev===1?'<span class="pill">Source policy</span><span>Dual 224 × 224 views</span>':'<span>Main + wrist · 224 × 224</span>';
 $('memtabs').innerHTML=[
  [0,'t₀','Start',false,closing],
  [1,'t_rev','Switch',rev<2,false],
  [2,'t','Current',false,false]
 ].map(([id,sym,lbl,dis,ref])=>`<button data-mem="${id}" class="${memIdx===id?'on':''} ${ref?'ref':''}" ${dis?'disabled':''}><b>${sym}</b> ${lbl}</button>`).join('');
 $('revision').textContent=memIdx===0?'t₀ · 0.0 s':memIdx===1?`t_rev · ${tSwitch.toFixed(1)} s`:(done?'COMPLETE':held?'BOTTLE HELD':closed?'DRAWER CLOSED':rev>=2?'PAUSED':'LIVE');
 if(memIdx===0){
  $('memory').innerHTML=`<div class="mem-row ${closing?'ok':''}"><i class="mem-dot"></i><strong>Drawer</strong><span>Closed (initial state)</span>${closing?'<span class="ref-tag">ACTIVE REF</span>':''}</div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Bottle</strong><span>On table</span></div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Cabinet</strong><span>Clear top surface</span></div>`;
 }else if(memIdx===1){
  $('memory').innerHTML=`<div class="mem-row active"><i class="mem-dot"></i><strong>Drawer</strong><span>Partially open · paused</span></div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Bottle</strong><span>Untouched on table</span></div>
  <div class="mem-row"><i class="mem-dot"></i><strong>Cabinet</strong><span>Revised destination</span></div>`;
 }else{
  const drawerState=closed?['ok','Closed · verified']:rev>=3?['active','Closing back to t₀']:rev===2?['active','Paused mid-open']:rev===1?['active','Opening…']:['','Closed at start'];
  const bottleState=done?['ok','Placed on cabinet']:t>=tAtTarget?['active','Verifying release']:held?['active','Held · lifted']:['','On table'];
  const cabState=done?['ok','Holds wine bottle']:held?['active','Placement target']:rev>=3?['','Revised target']:['','Clear top surface'];
  $('memory').innerHTML=`<div class="mem-row ${drawerState[0]}"><i class="mem-dot"></i><strong>Drawer</strong><span>${drawerState[1]}</span>${closing?'<span class="ref-tag">← t₀</span>':''}</div>
  <div class="mem-row ${bottleState[0]}"><i class="mem-dot"></i><strong>Bottle</strong><span>${bottleState[1]}</span>${held&&!done?'<code>⟨98, 125⟩</code>':''}</div>
  <div class="mem-row ${cabState[0]}"><i class="mem-dot"></i><strong>Cabinet</strong><span>${cabState[1]}</span>${(held||done)?'<code>⟨95, 182⟩</code>':''}</div>`;
 }
 const goals=[[tRevised,'Accept the revised task'],[calls[6].end,'Confirm drawer closure'],[calls[8].start,'Confirm grasp and lift'],[tComplete,'Check order, release and stability']];
 const passed=goals.filter(([a])=>t>=a).length;
 $('score').textContent=passed+' / 4';
 $('contractFill').style.width=(passed*25)+'%';
 $('checks').innerHTML=goals.map(([a,name])=>`<button data-time="${a}" class="check ${t>=a?'ok':''}"><i>${t>=a?'✓':''}</i><span>${name}</span><em>↗</em></button>`).join('');
}
const grip=r=>Math.abs(r[8]-r[9])*1000;
const fixed=(arr,n)=>arr.map(x=>x.toFixed(n)).join('  ');
const plot=$('plot'),g=plot.getContext('2d'), curve=new Path2D();
T.rows.forEach((r,j)=>curve[j?'lineTo':'moveTo']((D.clock[r[0]-1]?.[0]||0)/end*955+2,132-grip(r)*1.5));
function sensors(t,step){
 const row=T.rows[step];
 const clock=T.clock[step-1];
 if(step!==+($('sample').dataset.step??-1)){
  $('stepBack').disabled=step===0;
  $('stepNext').disabled=step===D.clock.length;
  $('commands').textContent=T.commands[step]?'Action (7D)   [ '+fixed(T.commands[step],4)+' ]':'No action vector in this sample.';
  $('clocks').innerHTML=`<span>Session <b id="sessionTime"></b></span><span>Simulation <b>${fmt(clock?.[0]??.5)}</b></span><span>Physics <b>${step} / 1856</b></span><span>Control <b>${clock?.[1]||0}</b></span><strong>${step===114?'Paused':clock?.[2]||'Preview'}</strong>`;
 }
 $('sessionTime').textContent=fmt(t);
 const x=2+955*t/end;
 g.clearRect(0,0,960,140);g.lineWidth=2;g.strokeStyle='#9586ba48';
 for(let j=0;j<3;j++){g.beginPath();g.moveTo(0,12+j*60);g.lineTo(960,12+j*60);g.stroke()}
 g.lineWidth=4;g.strokeStyle='#8475b984';g.stroke(curve);g.save();g.beginPath();g.rect(0,0,x,140);g.clip();g.strokeStyle='#0bae9a';g.stroke(curve);g.restore();
 g.fillStyle='#9363ed';g.fillRect(x-2,0,4,140);
 if($('sample').dataset.step===String(row?.[0]))return;
 $('sample').dataset.step=String(row?.[0]);
 if(!row){
  $('sample').textContent='Before the first sample';$('pose').textContent='Waiting for telemetry';$('values').textContent='';$('width').textContent='—';return;
 }
 $('sample').textContent=`Physical step ${row[0]} · ${row[0]===step?'recorded':'last sample'}`;
 const mm=grip(row), h=Math.max(0,Math.min(1,mm/82))*36+1, xL=(65-h-9).toFixed(1), xR=(65+h).toFixed(1), iL=(65-h).toFixed(1), iR=(65+h).toFixed(1);
 $('width').textContent=mm.toFixed(1)+' mm';
 $('pose').innerHTML=`<svg viewBox="0 0 130 82" role="img" aria-label="Gripper opening ${mm.toFixed(1)} mm">
 <rect x="59" y="2" width="12" height="14" rx="3" fill="currentColor"/><rect x="12" y="13" width="106" height="15" rx="5" fill="currentColor"/><rect x="19" y="18.5" width="92" height="4" rx="2" fill="var(--card)" opacity=".45"/>
 <rect x="${xL}" y="25" width="9" height="33" rx="3.5" fill="currentColor"/><rect x="${xR}" y="25" width="9" height="33" rx="3.5" fill="currentColor"/>
 <path d="M${iL} 54v19M${iR} 54v19M${iL} 68H${iR}" fill="none" stroke="var(--action)" stroke-width="2.2" stroke-linecap="round"/></svg><small>Finger positions · mm</small><b>${fixed(row.slice(8).map(n=>n*1000),1)}</b>`;
 $('values').innerHTML=`<small>End effector · XYZ (m)</small><b>${fixed(row.slice(1,4),4)}</b><small>Quaternion · XYZW</small><b>${fixed(row.slice(4,8),4)}</b>`;
}
// Text and image slots are preserved in wire order.
function payload(i){
 const [json,...labels]=T.user[i].split('\n');
 return code(JSON.parse(json))+(labels.length?code(labels.join('\n')):'');
}
const kv=(name,v)=>`<div class="kv"><span>${name}</span><b>${esc(v)}</b></div>`;
const kvHTML=(name,html)=>`<div class="kv"><span>${name}</span><div>${html}</div></div>`;
const opNames={close_middle:'Close middle drawer',close_drawer:'Close middle drawer',close_middle_drawer:'Close middle drawer',grasp_bottle:'Grasp wine bottle',grasp_wine_bottle:'Grasp wine bottle',bottle_cabinet:'Place bottle on cabinet',place_bottle_cabinet:'Place bottle on cabinet'};
const prettyOp=s=>opNames[s]||s.replaceAll('_',' ').replace(/^\w/,c=>c.toUpperCase());
const prettyHeld=s=>!s||s==='none'?'Nothing':s.replaceAll('_',' ').replace(/^\w/,c=>c.toUpperCase());
const prettySubgoal=s=>esc(s).replace(/\{[^}]*K1\}/g,'<span class="coord-chip">Grasp point ⟨98, 125⟩</span>').replace(/\{[^}]*K3\}/g,'<span class="coord-chip">Placement point ⟨95, 182⟩</span>').replace(/\{[^}]+\}/g,'<span class="coord-chip">Target point</span>');
function evidence(c,i,pending){
 const input=c.input,frames=input.recent_frames||input.sensor_frames;
 let body='';
 if(frames){
  const verification=c.role==='verifier';
  const list=verification?[input.stage_start,...frames]:frames;
  body=`<div class="evidence">${list.map((f,j)=>{
   const state=f.robot_proprioception||f.sensor, handle=f.depth_WORLD_xyz_m?.['middle_handle.K1'];
   const depth=c.guard?.depth_estimates?.find(d=>d.frame===f.frame),ray=(c.guard?.auxiliary_ray_estimates??c.guard?.estimates)?.find(d=>d.frame===f.frame);
   const gap=depth||ray;
   const geometry=!pending&&gap?`<small>${depth?'Depth':'Ray'} gap · ${(1000*gap.gap_m).toFixed(2)} mm</small>`:'';
   return `<div><img src="harness/sim/c${i}-${j}.jpg" alt="Main and wrist at frame ${f.frame}"><b>${verification&&!j?'Start · ':''}Frame ${f.frame}</b><span>${(state.width*1000).toFixed(1)} mm</span><small>${verification?(handle?'Depth valid':'No depth'):'RGB + state'}</small>${geometry}</div>`
  }).join('')}</div>`;
 }
 if(c.role==='wording')body+=kv('Spoken request',input.original_user_message);
 if(c.role==='planning')body+=kvHTML('Observed state',`<span class="badge info">Holding: ${esc(prettyHeld(input.physical_state.held_object))}</span> <span class="badge ok">${input.completed_events.length} stage${input.completed_events.length===1?'':'s'} completed</span>`);
 if(pending)return body+kvHTML('Status','<span class="badge warn">Awaiting response…</span>');
 if(c.role==='wording')body+=kv('Normalized task',c.output.execution_task);
 else if(c.role==='planning'){
  const steps=c.output.remaining_plan.map(p=>`<span class="plan-step">${esc(prettyOp(p.operation))}</span>`).join('<span class="plan-arrow">→</span>');
  body+=kvHTML('Remaining plan',`<div class="plan-flow">${steps}</div>`)+kvHTML('Next subgoal',`<b>${prettySubgoal(c.output.current_subgoal_template)}</b>`);
 }else if(c.role==='verifier'){
  const ok=i===6;
  body+=kvHTML('Stage decision',`<span class="badge ${ok?'ok':'warn'}">${ok?'Closure confirmed':i===4?'Needs clearer view':'Blocked · request recovery'}</span>`)+kv('Geometry check',c.guard.reason.replaceAll('_',' ')+' · tolerance '+(c.guard.closed_tolerance_m*1000).toFixed(0)+' mm');
 }else{
  body+=kv('Recovery action',c.output.recovery_request)+kv('Gripper opening',(input.measured_gripper_width_m*1000).toFixed(1)+' mm');
 }
 const rawOut=pending?'Awaiting response…':JSON.stringify({accepted:c.accepted,output:JSON.parse(T.output[i]),guard:c.guard},null,2);
 body+=`<details class="raw-drawer"><summary>Inspect raw agent I/O (JSON)</summary>${payload(i)}${code(rawOut)}</details>`;
 return body;
}
function inspect(t,idx){
 const i=calls.findLastIndex(c=>c.start<=t),c=calls[i],pending=c&&t<c.end;
 const key=[i,pending,panel,panel===1?idx:0,panel===2?t>=tComplete:0].join();
 if(lastDetail===key)return;
 lastDetail=key;
 select('#calls [data-call]',i);select('[data-panel]',panel);
 $('toCall').textContent=c?`Inspect ${roles[c.role]} · Call ${pad(i+1)} / 09 ↓`:'Explore all nine agent calls ↓';
 const title=c?`${roles[c.role]} Agent · ${pad(i+1)} / 09`:'Before the first agent call';
 const nav=c?`<div class="dec-nav"><span>${fmt(c.start)} → ${pending?'in progress':fmt(c.end)}</span><button data-call="${i-1}" ${i<=0?'disabled':''} aria-label="Previous call">‹</button><button data-call="${i+1}" ${i>=calls.length-1?'disabled':''} aria-label="Next call">›</button></div>`:'<span>Select any call above</span>';
 $('decision').innerHTML=`<div class="dec-head"><strong>${title}</strong>${nav}</div><p>${!c?'Task v1 runs the benchmark source prefix to reach the switch state; all 9 SHINE agent calls begin once the spoken revision (Task v2) is accepted.':pending?'Request sent. The decision appears at the recorded return time.':summaries[i]}</p>`;
 const p=chunks[idx];
 let html='';
 if(panel===1){
   html=`<div class="pager"><button data-request="${idx-1}" ${idx<=0?'disabled':''}>‹ Previous</button><strong>π0.5 · #${pad(idx+1)} / 60</strong><button data-request="${idx+1}" ${idx>=59?'disabled':''}>Next ›</button></div>`;
   if(p){
     const plan=calls.findLast(a=>a.role==='planning'&&a.end<=p.t);
     const subLine=p.prompt.split('\n')[1]?.replace('Current subgoal: ','')||p.prompt;
     html+=kvHTML('Reference Binder',p.yx?`<span class="coord-chip">${esc(kpName(p.ref.keypoint))} ⟨${p.yx.join(', ')}⟩</span> <span>Point Grounding</span>`:'<span class="badge info">Text-only · no point needed</span>')+kv('Active subgoal',subLine)+kv('Request timing',`${fmt(p.t)} · Frame ${p.frame} · step ${p.physics}`);
     if(T.actions?.[idx])html+=`<details class="raw-drawer"><summary>Inspect VLA input &amp; action chunk</summary>${code(p.prompt)}${code(T.actions[idx])}</details>`;
   }else html+='<p>Select <b>Next ›</b> to jump to the first policy request.</p>';
 }else if(panel===2){
  const chkNames={target_in_authorized_policy_steps:'Wine bottle placed during revised task',native_target_terminal_40_ticks:'Bottle remained on cabinet (40 terminal ticks)',released_supported_stable_terminal_40_ticks:'Gripper released & bottle stably supported',close_event:'Middle drawer closed within tolerance',order_close_target:'Drawer closed strictly before bottle placement'};
  html=t>=tComplete?D.checks.map(r=>kvHTML(chkNames[r.name]||r.name.replaceAll('_',' '),`<span class="badge ok">✓ ${esc(r.status)}</span>${r.first_step?' <span style="color:var(--dim);font-size:12px">step '+r.first_step+'</span>':''}`)).join(''):`<p>Terminal contract checks are pending. <button data-time="${tComplete.toFixed(3)}">Jump to verdict ↗</button></p>`;
  if(c?.guard&&!pending)html+=`<details class="raw-drawer"><summary>Inspect geometry verification details (JSON)</summary>${code(c.guard)}</details>`;
 }else if(!c)html=`<button data-call="0" class="first-call">Jump to Call 01 (Wording) at ${fmt(calls[0].end)} →</button>`;
 else html=evidence(c,i,pending);
 $('detail').innerHTML=html;$('detail').scrollTop=0;
}


function centerEvent(){
 const a=$('stream').children[lastRow];
 if(a)$('stream').scrollTop=a.offsetTop-($('stream').clientHeight-a.clientHeight)/2;
}
new ResizeObserver(centerEvent).observe($('stream'));
function render(){
 if(host.hidden)return;
 const t=media.currentTime,step=D.clock.findLastIndex(a=>a[0]<=t)+1;
 const phase=phases.findLastIndex(r=>r[0]<=t),idx=chunks.findLastIndex(p=>p.t<=t),p=chunks[idx];
 if(lastPhase!==phase){
   lastPhase=phase;
   const [,kind,name,desc,pKind]=phases[phase];
   $('hud').style.setProperty('--hud-dot',['#a49bc9','#c5a8ff','#4ee6d4','#ffb870'][pKind]);
   $('hud').innerHTML=`<small>${pad(phase+1)} / 12 · ${kind}</small><strong>${name}</strong>`;
   all('#phases i').forEach((b,j)=>b.classList.toggle('active',phase===j));
 }
 $('hud').hidden=!marks||view===3;
 $('ground').hidden=!(marks&&p?.yx&&t-p.t<=1.1&&view<2);
 if(!$('ground').hidden){
   $('ground').style.left=(view?21.875+(p.yx[1]+.5)/224*56.25:(p.yx[1]+.5)/224*50)+'%';
   $('ground').style.top=(p.yx[0]+.5)/224*100+'%';
   $('ground').firstChild.textContent=(p.ref.keypoint==='K1'?'Grasp':'Place')+' · ⟨'+p.yx.join(', ')+'⟩';
 }
 const row=log.findLastIndex(x=>x[0]<=t);
 if(row!==lastRow){
  lastRow=row;
  all('.msg').forEach((b,i)=>{b.classList.toggle('now',i===row);b.classList.toggle('past',i<row)});
  centerEvent();
 }
 if(step!==lastStep||idx!==lastReq){lastStep=step;lastReq=idx;paint()}
 statePanel(t,phase,idx);
 sensors(t,step);inspect(t,idx);
 $('clock').textContent=stamp(t);$('time').value=t;$('elapsed').style.width=(100*t/end)+'%';
 const lines=subtitles.filter(([a,b])=>a<=t&&t<b);
 const sub=lines.map(([, ,role,text])=>`<div><b>${role}</b>${text}</div>`).join('');
 $('cc').hidden=!captions||!sub;
 if($('cc').innerHTML!==sub)$('cc').innerHTML=sub;
}
function state(){
 $('play').innerHTML=media.paused?icon('bigplay'):'<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="4"><path d="M7 4v16M17 4v16"/></svg>';
 $('bigplay').hidden=!media.paused||(media.currentTime>0&&!media.ended);
 $('sound').innerHTML=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3z${media.muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14'}"/></svg>`;
 $('sound').setAttribute('aria-label',media.muted?'Unmute':'Mute');
 $('captions').classList.toggle('off',!captions);$('captions').setAttribute('aria-pressed',captions);
 $('markswitch').classList.toggle('on',marks);$('markswitch').setAttribute('aria-pressed',marks);
 $('rate').textContent=media.playbackRate+'×';
 all('[data-rate]').forEach(b=>b.classList.toggle('on',+b.dataset.rate===media.playbackRate));
}
function seek(t,pause=false){
 if(pause)media.pause();
 media.currentTime=Math.max(0,Math.min(end,t));
 render();state();
}
function play(){
 if(media.ended||media.currentTime>=end)seek(0);
 media.play().catch(state);
}
function tick(){render();if(!media.paused)raf=requestAnimationFrame(tick)}
media.onplay=()=>{
 document.querySelectorAll('video:not([data-aux])').forEach(v=>v.pause());
 realRoot.getElementById('film').pause();
 state();cancelAnimationFrame(raf);tick();
};
media.onpause=media.onended=()=>{cancelAnimationFrame(raf);render();state()};
media.onseeked=media.ontimeupdate=render;
document.addEventListener('visibilitychange',()=>{if(document.hidden)media.pause()});
document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO'&&!e.target.hasAttribute('data-aux'))media.pause()},true);
$('time').oninput=e=>seek(+e.target.value);
$('play').onclick=$('bigplay').onclick=pair.onclick=media.onclick=()=>media.paused?play():media.pause();
$('replay').onclick=()=>{seek(0);play()};
$('prior').onclick=()=>seek(phases[Math.max(0,lastPhase-1)][0]);
$('after').onclick=()=>seek(phases[Math.min(11,lastPhase+1)][0]);
$('sound').onclick=()=>{media.muted=!media.muted;state()};
$('captions').onclick=()=>{captions=!captions;state();render()};
$('markswitch').onclick=()=>{marks=!marks;state();render()};
$('rate').onclick=()=>{media.playbackRate=media.playbackRate>=8?1:media.playbackRate*2;state()};
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():q('.left').requestFullscreen?.();
$('stepBack').onclick=()=>seek((D.clock[lastStep-2]?.[0]||0)+.0001,true);
$('stepNext').onclick=()=>seek(D.clock[lastStep][0]+.0001,true);
$('plot').onclick=e=>seek(end*(e.clientX-e.target.getBoundingClientRect().left)/e.target.clientWidth,true);
$('phases').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click()}};
root.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-time]');if(!b)return;
 const d=b.dataset;
 if(d.rate!=null){media.playbackRate=+d.rate;state()}
 if(d.time!=null){seek(+d.time+.0001,true);if(b.classList.contains('jump'))play()}
 if(d.view!=null)camera(+d.view);
 if(d.panel!=null){panel=+d.panel;render()}
 if(d.mem!=null){memIdx=+d.mem;render()}
 if(d.call!=null&&calls[+d.call])seek(calls[+d.call].end+.0001,true);
 if(d.request!=null)seek(chunks[+d.request].t+.0001,true);
});
function focusSection(section,target){
 media.pause();
 section.scrollIntoView({block:'start'});
 target.focus({preventScroll:true});
}
$('toCall').onclick=()=>focusSection(q('.inspect'),q('#calls .on')||q('#calls button'));
$('toVideo').onclick=()=>focusSection(q('.execution'),$('play'));
const modes=[...document.querySelectorAll('[data-demo]')];
function show(mode,scroll){
 modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.demo===mode));
 host.hidden=mode==='trace';real.hidden=mode==='simulation';
 if(host.hidden)media.pause();
 if(real.hidden)realRoot.getElementById('film').pause();
 if(!host.hidden){loadFilm();lastRow=-1;render();paint();state()}
 if(scroll)document.querySelector('#rollout').scrollIntoView({block:'start',behavior:'instant'});
}
modes.forEach(b=>b.onclick=()=>{
 const mode=b.dataset.demo;
 history.replaceState(null,'','#'+mode);
 show(mode,false);
});
function fromURL(initial=false){
 const mode=location.hash.slice(1);
 const matched=modes.some(b=>b.dataset.demo===mode);
 if(matched)show(mode,mode==='simulation');
 else if(initial)show('trace',false);
}
addEventListener('hashchange',()=>fromURL(false));
camera(0);state();fromURL(true);
$('time').onpointermove=e=>{
 const r=e.currentTarget.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
 $('hover').hidden=false;$('hover').style.left=Math.max(7,Math.min(93,x*100))+'%';$('hover').textContent=stamp(x*end);
};
$('time').onpointerleave=()=>$('hover').hidden=true;
const at=Number(new URLSearchParams(location.search).get('simAt'));
if(Number.isFinite(at)&&at>0){loadFilm();seek(at)}
root.querySelectorAll('link').forEach(el=>el.onload=()=>{lastRow=-1;render()});
})();
