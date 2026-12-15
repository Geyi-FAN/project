'use strict';
const phaseTimes=[0,4.6504,16.266,22.334,25.9816,32.1998,35.7865,44.3338,51.4641,56],col=['#9690c0','#8a7af9','#35cfb6','#ff9951'],types=[0,0,0,1,2,3,2,2,3];
const prevStage=()=>clamp(phaseTimes.findLastIndex(a=>a<=time()),0,8);
let annotations=true,priorStage=-1,priorEvent=-1,priorIn=-1,priorCard='',priorLanguage=null,stepEvents=[],prevSound=null;
function phases(){
 return [
 [L('接收第一条指令','Listen for the goal'),L('初始场景里，橙子在托盘上，蓝碗在盘外。','Orange on the tray. Blue bowl beside the plate.')],
 [L('抓取橙子','Reach for the orange'),L('先执行原任务，向托盘上的橙子移动。','The arm reaches toward the tray for the first task.')],
 [L('向盘子搬运','Lift and carry'),L('夹爪闭合后，橙子被抬起。','The gripper closes and lifts the orange.')],
 [L('用户改口','A spoken interruption'),L('橙子仍在夹爪中，用户将目标改为蓝碗。','The orange is still held as the user asks for the bowl.')],
 [L('先放回橙子','Restore the orange'),L('中止原来的放置动作，返回白托盘。','The old placement stops. The arm returns to the tray.')],
 [L('释放并确认归位','Release and check'),L('橙子留在托盘，等待现场推进。','The orange stays on the tray. The operator advances next.')],
 [L('抓取蓝碗','Reach for the bowl'),L('操作员按 n，目标切换到蓝碗。','The operator pressed n to advance to the bowl.')],
 [L('将蓝碗放到盘子上','Move the bowl to the plate'),L('橙子留在原处，蓝碗移向紫盘。','The orange stays on the tray as the bowl moves.')],
 [L('检查放置顺序','Check the final scene'),L('先放回橙子，后将蓝碗放上盘子。','Orange returned first. The blue bowl is now on the plate.')]
 ];
}
const colors={'Task manager':'#ffffff',User:'#fdd19c',Memory:'#cec3ff',Planning:'#b8aaff',VLA:'#63e7d2',Verification:'#ffad6b',Wording:'#ffbd84',Operator:'#ffd884',SHINE:'#9de5ff','Gripper':'#74d1ff'};
function flow(){
 return [
 [0,'Memory',L('初始图像中橙子在白托盘上，蓝碗在盘外。','Initial snapshot · orange on the tray, bowl off the plate.')],
 [1.834,'User',capt[0][3]],[4.563,'Wording',L('识别为橙子放盘任务 t2。','Transcribed the first request as orange to plate.')],
 [4.6504,'Task manager',L('受理第一条任务，启用 v1。','Task t2 accepted · v1 begins.')],[4.727,'SHINE',capt[1][3]],
 [4.8601,'VLA','Grasp the orange.'],[16.266,'Gripper',L('抓取橙子的闭合指令已受理。','Orange grasp command accepted.')],[16.3354,'VLA','Place the orange on the plate.'],
 [22.334,'User',capt[2][3]],[25.949,'Wording',L('识别到 ball，结合场景纠正为 bowl。','ASR heard “ball”. The system resolved it to “bowl”.')],
 [25.9816,'Task manager',L('v2 取代 v1，橙子仍在夹爪中。','v2 replaces v1 with the orange still held.')],
 [25.982,'Memory',L('打断帧 K08，夹爪中为橙子，蓝碗未动。','K08 · orange held, bowl still beside the plate.')],
 [25.999,'Planning',L('模板顺序为放回橙子、抓碗、放碗。','Template · restore orange → grasp bowl → place bowl.')],
 [26.00001,'Task manager',L('撤销 #17 剩余 12 步，已下发 4/16。','#17 · 4/16 rows sent, 12 cleared.')],
 [26.00194,'VLA','Return the orange to its original position.'],[26.0958,'SHINE',capt[3][3]],
 [26.20056,'VLA',L('#18 第 1 行已下发 · 第 322 步','Block #18 · first row sent at tick 322.')],
 [26.3874,'Verification',L('离线检测到归位方向位移超过 1 mm。','Return motion exceeds 1 mm in offline review.')],
 [32.1998,'Gripper',L('橙子释放指令被受理。','Orange release command accepted.')],
 [32.6998,'Memory',L('主视角 K13 中橙子已回到托盘区域。','K13 · the orange is back in the tray region.')],
 [35.7865,'Operator',L('Return 不自动推进，操作员按 n 进入抓碗。','Return has no automatic advance. Operator pressed n.')],
 [35.8031,'VLA','Grasp the bowl.'],[44.3338,'Gripper',L('抓碗闭合指令被受理。','Bowl grasp command accepted.')],
 [44.4023,'VLA','Place the bowl on the plate.'],[51.4641,'Gripper',L('蓝碗释放指令被受理。','Bowl release command accepted.')],
 [51.6192,'Verification',L('离线核对 K23，蓝碗在盘上，橙子在白托盘上。','Offline check · K23 shows the bowl on the plate, orange on the tray.')],
 [51.6948,'SHINE',capt[4][3]]
 ];
}
function stageSetup(){
 priorStage=priorEvent=priorIn=-1;priorCard='';priorLanguage=en;stepEvents=flow();
 $('phases').innerHTML=phases().map((s,i)=>'<i title="'+s[0]+'" style="width:'+100*(phaseTimes[i+1]-phaseTimes[i])/56+'%;background:'+col[types[i]]+'">'+pad(i+1)+'</i>').join('')+'<b id="break" style="left:'+100*25.9816/56+'%"></b><b id="needle"></b>';
 $('phasekey').innerHTML=L(['原任务','语音修订','新子目标','动作核对'],['Source task','Voice revision','VLA subgoal','Verification']).map((x,i)=>'<span><i style="background:'+col[i]+'"></i>'+x+'</span>').join('')+'<span><i style="width:1px;border-left:2px dashed white"></i>'+L('修订受理','Revision accepted')+'</span>';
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
 point($('pinOrange'),ox,oy,i<2?L('橙子','Orange'):i<4?L('原目标','Original object'):i<5?L('放回','Return'):i<7?L('已放回','Returned'):null);
 point($('pinBowl'),bx,by,i==0?L('蓝碗','Bowl'):i>=3?(i<6?L('新目标','New goal'):i<8?L('蓝碗','Blue bowl'):L('已放上盘子','On plate')):null);
 let goal=i==4&&oy<375,plate=i==7&&bx>560;
 $('target').classList.toggle('right',goal);
 point($('target'),goal?512:498,goal?428:342,goal?L('K01 原位 · 离线','K01 start · offline'):plate?L('目标盘','Target plate'):null);
 $('direction').setAttribute('d',goal?'M'+(ox-20)+' '+(oy+20)+' Q414 346 472 418':plate?'M'+(bx-24)+' '+(by-5)+' Q510 228 492 303':'');
}
function renderAgents(t,i,rev,phase){
 let rr=rev?L('改口时橙子仍在夹爪中','Orange held at revision'):L('原始任务 t2','Initial task t2');
 let current=t<4.65?'—':D.steps[Math.max(0,at(D.steps,t))].prompt||L('结束','Complete');
 let cards=[
 ['Wording',L('在线语音','Online speech'),t<1.83?L('等待语音','Waiting for speech'):phase===3?L('接收改口语音','Receiving a revision'):rev?voice[2].text:voice[0].text,rev?L('修正 ball → bowl，受理 t5','Resolved ball → bowl · revise_task(t5)'):i<1?'—':'start_task(t2)'],
 ['Planning',L('固定模板','Fixed template'),i<1?'—':rr,current],
 ['Verification',L('离线复核','Offline check'),L('位置变化、夹爪事件与双路图像','Position, gripper events and images'),t>=51.6192?L('橙子先归位，蓝碗后上盘','Orange returned before bowl placement'):t>=35.7865?L('已记录放回后人工按 n','Operator advanced after restoration'):t>=32.2?L('已受理松爪，等待画面确认','Release sent. Checking the scene.'):rev?L('切换帧中可见橙子仍被夹持','Orange visible in the grasp at the switch'):L('等待改口','Awaiting revision')],
 ['Recovery',L('事件复盘','Trace review'),rev?L('旧子目标失效 · 无故障事件','Old subgoal invalidated · no fault event'):L('无故障事件','No recorded fault'),L('未调用独立恢复模型，归位由模板执行。','No recovery model call. E1 handles restoration.')]
 ];
 const bits=roleNotes(t,at(D.steps,t));
 if(rev){cards[0][2]=L('原始转写','Raw ASR')+' · <b class="heard">ball</b>';cards[0][3]=bits[0][0];cards[1][2]=L('撤销橙子移位 · 无需保留旧效果','Undo displacement · retain no effects');cards[1][3]=current+'<br><span class="refk">K01 (362, 256) · '+L('离线引用','offline reference')+'</span>'}
 cards[2][3]=bits[2][0];cards[2][2]=bits[2][2];
 if(t>=26.00001)cards[3][2]=L('动作块 #17 · 清空剩余 12 步','#17 · 12 unused rows cleared');
 $('actors').innerHTML=cards.map(([n,src,a,b],j)=>'<button class="actor '+(j===(i===0||i===3?0:i==5||i==8?2:1)?'hot':'')+'" data-actor="'+j+'"><div><b>'+n+'</b><small>'+src+'</small></div><label>IN</label><p>'+a+'</p><label>OUT</label><p>'+b+'</p></button>').join('');
}
function drawRollout(t){
 if(en!==priorLanguage)stageSetup();
 let i=prevStage(),s=phases()[i],rev=i>=4,a=D.req[Math.max(2,at(D.req,t))],e=stepEvents.findLastIndex(x=>x[0]<=t),m=mems[Math.max(0,at(mems,t))],k=D.keys[m.seq-1],idx=at(D.steps,t);
 $('needle').style.left=clamp(t/56*100,0,99.7)+'%';
 $('clock').textContent=stamp(t,true);
 marks(t,i);
 if(i!=priorStage){
  priorStage=i;all('#phases i').forEach((el,x)=>el.classList.toggle('active',x==i));
  $('hud').innerHTML='<div class="appear"><small>'+pad(i+1)+' / 09 &nbsp; '+['SOURCE','REVISE','EXECUTE','VERIFY'][types[i]]+'</small><strong>'+s[0]+'</strong><p>'+s[1]+'</p></div>';
  $('version').className=rev?'v2':'';$('version').textContent=i==0?L('待命','READY'):rev?'v2 · t5':'v1 · t2';
  $('task').classList.toggle('changed',i===4);
  $('taskline').innerHTML='<div class="appear"><b>'+(i==0?L('等待第一条指令','Waiting for speech'):rev?'Put the bowl on the plate.':'Put the orange on the plate.')+'</b><p>'+(i==8?L('已完成 · 橙子留在托盘上','Complete · orange remains on the tray'):rev?L('原任务已取消 · 先将橙子放回原位','v1 superseded · return the orange first'):i==3?L('正在接收修订，原任务仍有效','Revision in progress · v1 still active'):L('E1 · 无排队任务','E1 · no queued task'))+'</p></div>';
 }
 if(e!==priorEvent){
  priorEvent=e;all('.msg').forEach((el,n)=>{el.classList.toggle('past',n<e);el.classList.toggle('now',n==e)});
  let el=$('stream').children[e];
  if(el)$('stream').scrollTo({top:el.offsetTop-($('stream').clientHeight-el.offsetHeight)/2,behavior:v.paused?'instant':'smooth'});
 }
 let key=[i,m.seq,idx,t>=a.ready,a.id,t>=51.6192,t>=32.7,t>=1.834,t>=25.982,t>=26.00001,t>=19.266,t>=20,t>=46.6,t>=47.334].join('|');
 if(key===priorCard)return;priorCard=key;
 if(priorIn!=a.id){
  priorIn=a.id;
  $('callno').textContent=a.block?'#'+pad(a.block)+' / 38':'PRECHECK';
  $('inputline').innerHTML='<div class="vlaRow">'+['main','wrist'].map(x=>'<div class="thumb"><img alt="'+x+'" src="policy/'+String(a.id).padStart(5,'0')+'_'+x+'.jpg"><b>'+x.toUpperCase()+'</b></div>').join('')+'<code>'+a.prompt+'</code></div><p id="vf"></p>';
 }
 $('vf').textContent=a.block?(t>=51.62?L('末次输入','LAST INPUT')+' · ':'')+'224² × 2 · tick '+a.tick+' · '+(t>=a.ready?'RTT '+a.rtt+' ms':L('推理中','Pending')):L('只读预检 · 等待执行','Read-only preflight · waiting for execution');
 $('revision').textContent='K'+pad(k.i)+' / R'+pad(mems.indexOf(m)+1)+' · '+L('离线','OFFLINE');
 const a1=t<16.266?L('白托盘上','On tray'):t<20?L('闭合指令已受理','Close command'):t<32.1998?L('夹持中','In gripper'):t<32.7?L('释放中','Releasing'):L('已放回托盘','Back on tray');
 const a2=t<44.3337?L('盘外','Beside plate'):t<46.6?L('闭合指令已受理','Close command'):t<51.4641?L('夹持中','In gripper'):L('紫盘上','On plate');
 const co=n=>'<code> · ('+k.ob[n].px.join(', ')+')</code>';
 $('sceneline').innerHTML='<dl><dt>'+L('橙子','Orange')+'</dt><dd>'+a1+co('orange')+'</dd><dt>'+L('蓝碗','Bowl')+'</dt><dd>'+a2+co('bowl')+'</dd><dt>'+L('记忆','Records')+'</dt><dd>'+(rev?L('初始 · 打断 · 当前','Start · interruption · current'):L('初始 · 当前','Start · current'))+'</dd></dl><p>'+L('离线画面复核 · 坐标取自最近关键帧','Visual review · pixels from the latest keyframe')+'</p>';
 const tests=[[25.9816,L('持橙子时接受语音修订','Revision accepted while holding the orange')],[35.7865,L('先放回橙子并松爪','Return and release the orange first')],[51.4641,L('将蓝碗放到盘子上','Place the blue bowl on the plate')],[51.6192,L('确认顺序与最终状态','Verify order and final scene')]];
 $('score').textContent=tests.filter(x=>x[0]<=t).length+' / 4';
 $('checks').innerHTML=tests.map(([tt,txt])=>'<button data-t="'+tt+'" class="check '+(t>=tt?'ok':'')+'"><i>'+(t>=tt?icon('check'):'')+'</i>'+txt+'</button>').join('');
 renderAgents(t,i,rev,i);
}
window.drawRollout=drawRollout;
$('prior').onclick=()=>{let i=prevStage();seek(phaseTimes[time()-phaseTimes[i]>1.5?i:Math.max(0,i-1)])};
$('after').onclick=()=>seek(phaseTimes[Math.min(prevStage()+1,8)]+.002);
$('markswitch').onclick=()=>{annotations=!annotations;$('markswitch').classList.toggle('on',annotations);drawRollout(time())};
$('stream').onclick=e=>{const btn=e.target.closest('.msg');if(btn)seek(stepEvents[+btn.dataset.event][0]+.001)};
$('actors').onclick=e=>{const btn=e.target.closest('.actor');if(btn){role=+btn.dataset.actor;changeTab('roles');if(role===2){followRule=true;updateProof(time(),true)}$(['correction','binding','proofdetail','detail'][role]).scrollIntoView({block:'center'})}};
$('speeds').onclick=e=>{if(e.target.dataset.rate)v.playbackRate=+e.target.dataset.rate};
v.addEventListener('ratechange',()=>{all('#speeds button').forEach(b=>b.classList.toggle('on',+b.dataset.rate==v.playbackRate));sync()});
let scrubbing=false;
function scrub(e){const b=$('phases').getBoundingClientRect();seek((e.clientX-b.left)/b.width*56)}
$('phases').onpointerdown=e=>{$('phases').setPointerCapture(e.pointerId);scrubbing=true;scrub(e)};
$('phases').onpointermove=e=>{if(scrubbing)scrub(e)};
$('phases').onpointerup=$('phases').onpointercancel=()=>scrubbing=false;
$('restore').addEventListener('click',()=>drawRollout(time()));
$('viewdock').onclick=e=>{if(e.target.dataset.cam!==undefined){e.stopPropagation();setView(+e.target.dataset.cam);drawRollout(time())}};
function camState(){all('#viewdock button').forEach(b=>b.classList.toggle('on',+b.dataset.cam===view));$('viewdock').classList.toggle('secondary',!!view)}
en=true;init();drawRollout(time());camState();
