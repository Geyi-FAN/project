(()=>{
'use strict';
const $=s=>document.getElementById('e-'+s), D=window.e1Recorded, root=document.getElementById('rollout');
const v=$('video'),aux=$('rgbd'),cv=$('canvas'),ctx=cv.getContext('2d',{alpha:false});
const chapters=[
 [0,'Listen for the goal','Speech','The orange starts on the tray. The blue bowl sits beside the plate.'],
 [4.6504,'Grasp the orange','Task manager','The first task is accepted. The gripper reaches for the orange.'],
 [16.266,'Carry it to the plate','VLA executor','The gripper closes. The arm lifts the orange toward the plate.'],
 [22.334,'Hear the revision','Speech','The user changes the target while the gripper still holds the orange.'],
 [25.9816,'Return the orange','Task manager','The new task replaces the first. The arm turns back toward the tray.'],
 [32.1998,'Release on the tray','Physical scene','The gripper receives an open command. The orange stays on the tray.'],
 [35.7865,'Grasp the bowl','Subgoal planning','The operator advances the template once, starting the bowl grasp.'],
 [44.3338,'Place the bowl','VLA executor','The gripper closes on the blue bowl and carries it to the purple plate.'],
 [51.4641,'Check the result','Stage verification','A final release leaves the bowl on the plate and the orange on the tray.']
];
const dialogue=[[1.84,4.36,'User',D.voice[0]],[4.73,6.96,'SHINE',D.voice[1]],[22.34,25.74,'User','No, put the bowl on the plate instead.'],[26.1,30.14,'SHINE',D.voice[3]],[51.69,53.62,'SHINE',D.voice[4]]];
const modules=['Task manager','Scene memory','Subgoals','VLA input','Robot state','Verification'];
const glyphs={
 play:'M6 3L21 12 6 21Z',pause:'M6 4H10V20H6ZM14 4H18V20H14Z',prev:'M6 5v14M19 5 9 12l10 7z',next:'M18 5v14M5 5l10 7-10 7z',
 mute:'M3 9h4l6-5v16l-6-5H3zM17 9l5 6m0-6-5 6',sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 pins:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M2 12h5m10 0h5M12 2v5m0 10v5M12 11v2',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 task:'M8 4H4v17h16V4h-4M8 2h8v5H8zM8 13l3 3 5-6',
 memory:'M4 5c0-4 16-4 16 0s-16 4-16 0v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0',
 plan:'M3 4h6v6H3zM15 14h6v6h-6zM6 10v7h6m-3-3 3 3-3 3M12 7h6v4',
 vla:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 arm:'M3 21h12M6 21l2-9m4 9-2-9M9 12a4 4 0 1 0-.01 0M12 5l7-2 2 4-8 3M19 7v5m-3 5-1-3 4-2 3 2-1 3',
 verify:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 12l3 3 5-6'};
const icons=['task','memory','plan','vla','arm','verify'];
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="${['play','pause'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg>`;
const pad=i=>String(i).padStart(2,'0'),clock=t=>'00:'+pad(Math.floor(t)),sec=t=>t.toFixed(2)+' s';
const last=(a,t)=>a.findLast(x=>x.t<=t+.00001);
const active=(id,i)=>[...$(id).children].forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
const bind=(id,fn)=>[...$(id).children].forEach((b,k)=>b.onclick=()=>fn(k));
const button=(txt,attr='')=>`<button type="button" ${attr}>${txt}</button>`;
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const opt=new URLSearchParams(location.search);
let layout='A',m=0,camera=0,stage=-1,prevKey='',detail=0,manual=false,cc=true,marks=true,raf=0,cloudLoading=false;
const go=t=>{v.currentTime=clamp(t,0,56);sync(true);render(true);state()};
const play=()=>v.play().catch(()=>{v.controls=true});
const toggle=()=>v.paused?play():v.pause();
const row=(a,b)=>`<div class="e-row"><span>${a}</span><b>${b}</b></div>`;
const tag=x=>`<small>${x}</small>`;
const imagePair=p=>`<div class="e-pair">${['main','wrist'].map(x=>`<div><img src="replay/policy/${String(p.id).padStart(5,'0')}_${x}.jpg" alt="${x} camera input">${tag(x)}</div>`).join('')}</div>`;
const bullet=(ts,label,txt,t)=>button(`<i>${t>=ts?'✓':'·'}</i><span>${tag(label)}${txt}</span>`,`data-seek="${ts}" class="e-item ${ts<=t?'done':''}"`);
function readout(i,t,full=false){
 const p=last(D.req,t),tick=D.ticks.findLast(x=>x[0]<=t),grip=last(D.grip,t),k=last(D.keys,t);
 const accepted=t>=4.6504,changed=t>=25.9816,done=t>=51.6158;
 switch(i){
 case 0:
  return tag(done?'Complete · v2':changed?'Active · v2':accepted?'Active · v1':'Listening')+
  `<h4>${changed?'Put the bowl on the plate.':accepted?'Put the orange on the plate.':'Awaiting the first request'}</h4>`+
  `<p>${done?'The bowl is on the plate.':changed?'The orange must go back first.':t>=22.334?'The user is revising the goal.':'The robot is following the original request.'}</p>`+
  row('Pending task','None')+(changed?row('Previous task','v1 · superseded'):'')+
  (t>=26.00001?row('Block 17','4 sent · 12 cleared'):'')+
  (full?dialogue.map(([ts,,who,txt])=>bullet(ts,who+' · '+sec(ts),txt,t)).join('')+`<p>ASR transcribed “ball”. The accepted target was “bowl”.</p>`:'');
 case 1:
  return tag('Offline · scene pixels')+`<h4>Where is the orange?</h4>`+
   [[D.keys[0],'Start'],[changed?D.keys.find(x=>x.i===8):null,'Switch'],[k,'Latest']].map(([frame,n])=>row(n,frame?'K'+pad(frame.i)+' · ('+(frame.ob.orange?.px.join(', ')||'—')+')':'—')).join('')+
   `<p>Coordinates are x, y in the 640 × 360 scene view.</p>`+
   (full?D.keys.map(r=>bullet(Math.max(0,r.t),'K'+pad(r.i)+' · '+(r.t<0?'Before clip':sec(r.t)),r.reason||r.by.slice(5).replaceAll('_',' '),t)).join(''):'');
 case 2:
  return tag('Fixed template')+D.steps.slice(0,5).map((r,j)=>bullet(r.t,sec(r.t)+(j===1&&changed?' · Interrupted':j===3?' · Manual advance':''),r.prompt,t)).join('');
 case 3:
  if(!p&&!full)return tag('Policy input')+`<h4>Waiting for the first request</h4>`+button('Go to first input →','data-seek="4.8601" class="e-inline"');
  return (p?tag(`Request ${pad(p.block)} / 38 · ${sec(p.t)}`)+`<h4>${p.prompt}</h4>`+imagePair(p)+row('Observation tick',p.tick)+row('Round trip',t>=p.ready?p.rtt+' ms':'Waiting'):'')+
   (full?D.req.map(r=>bullet(r.t,`#${pad(r.block)} · ${sec(r.t)} · tick ${r.tick}`,r.prompt,t)).join(''):'');
 case 4:
  return tag('Robot state')+`<h4>${tick?tick[6]+' mm':'—'} <em>opening</em></h4>`+row('Command',grip?grip.close?'Close':'Open':'—')+row('Tick',tick?.[1]??'—')+row('Tool height',tick?Math.round(tick[4]*1000)+' mm':'—')+(full?row('Tool xyz (m)',tick?tick.slice(2,5).map(x=>x.toFixed(3)).join(', '):'—')+D.grip.map(r=>bullet(r.t,sec(r.t),r.close?'Close gripper':'Open gripper',t)).join(''):'')+`<p>Command and measured opening can differ.</p>`;
 case 5:
  return tag('Offline review')+[[25.982,'Revision while holding the orange'],[32.7,'Orange returned to the tray'],[35.7865,'Operator advanced to the bowl'],[51.6192,'Bowl on plate, orange on tray']].map(([ts,txt])=>bullet(ts,sec(ts),txt,t)).join('')+(full?'<p>E1 used a fixed template without a separate Recovery Agent, Reference Binder or live point grounding. The scene records were reconstructed offline.</p>':'');
 }
}
function scrollToChapter(){
 const list=$('story'),el=list.children[stage];
 if(!el||layout==='C')return;
 const horizontal=layout==='B'||list.scrollWidth>list.clientWidth+2;
 const prop=horizontal?'left':'top',a=list.getBoundingClientRect(),b=el.getBoundingClientRect(),size=horizontal?'width':'height';
 const stride=b.width+10;
 const delta=horizontal?Math.round((b.left-a.left-(a.width-b.width)/2)/stride)*stride:b.top-a.top-(a.height-b.height)/2;
 list.scrollBy({[prop]:delta,behavior:v.paused||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}
function story(){
 $('story').innerHTML=chapters.map(([ts,title,module,desc],i)=>button(
  `${layout==='B'?`<img src="replay/thumbs/${i}.jpg" alt="">`:''}<span class="e-counter">${pad(i+1)}</span><span class="e-name">${title}<span>${desc}</span></span><time>${ts.toFixed(1)} s</time>`,
  `aria-label="${title} at ${sec(ts)}"`)).join('');
 bind('story',i=>go(chapters[i][0]));
}
function render(force=false){
 const t=v.currentTime,j=chapters.findLastIndex(r=>r[0]<=t+.00001),changed=j!==stage;
 const [ts,title,module,desc]=chapters[j];
 const p=last(D.req,t),tick=D.ticks.findLast(x=>x[0]<=t),key=last(D.keys,t);
 if(changed||force){
  stage=j;active('story',j);
  if(changed){manual=false;$('readout').scrollTop=0;}
  if(!manual)m=[0,2,3,0,0,4,2,3,5][j];
  active('modules',m);
  if(layout==='A')$('headline').innerHTML=`<b>Execution timeline</b><span>${pad(j+1)} / 09</span>`;
  else if(layout==='B')$('headline').innerHTML=tag(`${pad(j+1)} / 09 · ${module}`)+`<h4>${title}</h4><p>${desc}</p>`;
  else $('headline').innerHTML=`<b>${modules[m]}</b><span>${pad(j+1)} / 09</span>`;
  scrollToChapter();
 }
 const cache=[layout,stage,m,p?.id,t>=p?.ready,key.i,layout==='A'||m===4?tick?.[6]:null,t>=26.00001,t>=32.7,t>=51.6192].join('/');
 if(cache!==prevKey||force){
  prevKey=cache;
  const current=last(D.steps,t)?.prompt;
  const target=t<4.6504?'Listening':t<25.9816?'Orange → plate':t<51.6158?'Bowl → plate':'Task complete';
  const info=[['Task manager',target],['Current subgoal',current||(t<4.6504?'Awaiting instruction':'Complete')],['Gripper',tick?(last(D.grip,t)?last(D.grip,t).close?'Close · ':'Open · ':'')+tick[6].toFixed(1)+' mm':'No command']];
  if(layout==='C')$('brief').innerHTML=`<div>${tag(module+' · '+sec(ts))}<b>${title}</b></div><span>${desc}</span>`;
  if(layout==='A'&&(!$('brief').querySelector('button')||changed||force))$('brief').innerHTML=info.map(([a,b],i)=>button(`${tag(a)}<b>${b}</b>`,`data-info="${[0,2,4][i]}"`)).join('');
  if(layout==='A')$('brief').querySelector('button:last-child b').textContent=info[2][1];
  if(layout==='B')$('readout').innerHTML=tag(t>=25.9816?'Revised task · v2':t>=4.65?'Source task · v1':'Initial request')+`<blockquote>“${t>=25.9816?'Put the bowl on the plate.':'Put the orange on the plate.'}”</blockquote>`;
  if(layout==='C')$('readout').innerHTML=readout(m,t);
 }
 $('time').value=t;
 $('timer').textContent=clock(t)+' / 00:56';
 $('time').style.setProperty('--pct',t/56*100+'%');
 const sub=cc&&dialogue.find(x=>x[0]<=t&&t<x[1]);
 $('sub').hidden=!sub;if(sub)$('sub').textContent=sub[2]+' · '+sub[3];
 const xy=window.e1Path[Math.min(1399,Math.round(t*25))],n=j<6?0:2;
 $('point').hidden=!marks||camera!==0||!xy||xy[n]==null;
 if(!$('point').hidden){
  $('point').style.left=xy[n]/9.6+'%';$('point').style.top=xy[n+1]/5.4+'%';
  $('point').dataset.label=j===4?'Return':j===8?'On plate':j<6?'Orange':'Bowl';
 }
 if(camera===4)draw3d();
 if(camera>0)note();
}

function design(i){
 layout='ABC'[i];root.dataset.design=layout;active('layout',i);
 if(layout==='A')$('aside').append($('story'));else $('stage').append($('story'));
 story();manual=false;render(true);
}
function details(i){
 v.pause();detail=i;active('tabs',i);
 $('data').innerHTML=readout(i,v.currentTime,true);$('data').scrollTop=0;
 if(!$('more').open)$('more').showModal();
}
for(const id of ['tabs','modules']){
 $(id).innerHTML=modules.map((name,i)=>button(icon(icons[i])+name)).join('');
}
bind('tabs',details);bind('modules',i=>{
 manual=true;m=i;render(true);$('readout').scrollTop=0;
});
$('inspect').onclick=()=>details(layout==='C'?m:3);
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.seek!=null){
  go(+b.dataset.seek);
  if($('more').open){
   const top=$('data').scrollTop;details(detail);$('data').scrollTop=[0,1,3,4].includes(detail)?0:top;
   for(const x of $('data').querySelectorAll('button'))if(x.dataset.seek===b.dataset.seek)x.setAttribute('aria-current','true');
  }
 }
 if(b.dataset.info!=null)details(+b.dataset.info);
});
document.querySelectorAll('.e-open').forEach(b=>b.onclick=()=>{v.pause();$('full').showModal()});
for(const d of [$('full'),$('more')]){
 d.querySelector('[aria-label^="Close"]').onclick=()=>d.close();
 d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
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
cv.onpointerdown=e=>{if(camera!==4)return;cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]};
cv.onpointermove=e=>{if(camera===4&&drag){yaw=drag[2]+(e.clientX-drag[0])*.008;pitch=clamp(drag[3]+(e.clientY-drag[1])*.008,-1.3,1.3);draw3d(true)}};
cv.onlostpointercapture=()=>drag=null;
function note(){
 const msg=camera===4?(window.CLOUD?'Drag to rotate':cloudFailure?'Point cloud unavailable':'Loading 3D…'):aux.readyState<2?'Loading…':camera===3?'Depth · 0.3–1.3 m':'';
 const str=[msg,v.currentTime>51.6?'Last sensor frame':''].filter(Boolean).join(' · ');
 $('viewnote').hidden=!str;if(str!==$('viewnote').textContent)$('viewnote').textContent=str;
}
function drawSensor(){
 if(camera>0&&camera<4&&aux.readyState>=2&&!aux.seeking)ctx.drawImage(aux,0,360*(camera-1),640,360,0,0,640,360);
}
function sync(force=false){
 if(!camera||camera===4){aux.pause();return}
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
aux.onseeked=()=>{if(camera>0&&camera<4){sync(v.paused);note()}};
aux.onloadeddata=()=>{sync(true);note()};
bind('views',i=>{
 camera=i;active('views',i);cv.hidden=!i;cv.classList.toggle('e-drag',i===4);
 $('pins').disabled=i!==0;$('viewnote').hidden=!i;
 if(i===4){
  if(!window.CLOUD&&!cloudLoading){
   cloudLoading=true;const s=document.createElement('script');s.src='replay/clouds.js';
   s.onload=()=>{if(camera===4){note();draw3d(true)}};
   s.onerror=()=>{cloudFailure=true;note()};document.head.append(s);
  }
  draw3d(true)
 }
 sync(true);render(true);
});
active('views',0);
function state(){
 const k=v.paused?'play':'pause';$('play').innerHTML=icon(k);
 $('play').setAttribute('aria-label',v.paused?'Play':'Pause');
 $('center').hidden=!v.paused||camera!==0||v.currentTime>0&&!v.ended;
 $('audio').innerHTML=icon(v.muted?'mute':'sound');
 $('audio').setAttribute('aria-label',v.muted?'Unmute':'Mute');
}
function loop(){render();sync();if(!v.paused)raf=requestAnimationFrame(loop)}
v.onplay=()=>{cancelAnimationFrame(raf);state();loop()};
v.onpause=()=>{cancelAnimationFrame(raf);state();sync(true);render()};
v.onended=state;v.onvolumechange=state;v.onloadeddata=()=>render(true);
v.onseeked=()=>{state();sync(true);render(true)};
v.ontimeupdate=()=>render();v.onwaiting=()=>aux.pause();
v.onclick=$('center').onclick=$('play').onclick=toggle;
cv.onclick=()=>{if(camera!==4)toggle()};
$('time').oninput=e=>go(+e.target.value);
$('speed').onchange=e=>{v.playbackRate=+e.target.value;sync()};
$('audio').onclick=()=>{v.muted=!v.muted;state()};
$('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',cc=!cc);render()};
$('pins').onclick=()=>{$('pins').setAttribute('aria-pressed',marks=!marks);render()};
$('prev').onclick=()=>go(chapters[Math.max(0,stage-1)][0]);
$('next').onclick=()=>go(chapters[Math.min(8,stage+1)][0]);
$('revision').onclick=()=>{go(22.1);play()};
$('expand').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen();
 else if($('player').requestFullscreen)$('player').requestFullscreen().catch(()=>v.webkitEnterFullscreen?.());
 else v.webkitEnterFullscreen?.()
};
$('markers').innerHTML=chapters.slice(1).map(([ts,title])=>`<i title="${title}" style="left:${ts/56*100}%"></i>`).join('');
for(const name of ['prev','next','expand','pins'])$(name).innerHTML=icon(name);
$('center').innerHTML=icon('play');
bind('layout',design);design(Math.max(0,'ABC'.indexOf(opt.get('layout')||'A')));state();
if(opt.has('at')&&Number.isFinite(+opt.get('at')))go(+opt.get('at'));
window.addEventListener('resize',()=>requestAnimationFrame(scrollToChapter));
document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()});

})();
