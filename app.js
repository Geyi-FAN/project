'use strict';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],v=$('film'),rgbd=$('tracks'),c={frames:[],ts:[],ids:[]};
let en=false,L=(a,b)=>en?b:a,pad=n=>String(n).padStart(2,'0'),stamp=(t,detail=false)=>'00:'+pad(Math.floor(Math.max(0,detail?Math.round(t*10)/10:t)))+(detail?'.'+Math.round(t*10)%10:'');
const icons={play:'M6 4L20 12L6 20Z',pause:'M7 5v14 M17 5v14',forward:'M3 6l8 6-8 6zM13 6l8 6-8 6z',audio:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',again:'M3 10a9 9 0 1 1 2 8M3 4v6h6',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',back:'M20 12H4m7-7-7 7 7 7',up:'M12 21V3m-7 7 7-7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',check:'M5 12l4 4 10-10',cut:'M6 6l12 12M18 6 6 18'};
const icon=n=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="'+(['play','forward'].includes(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(n=='pause'?4:1.8)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[n]+'"/></svg>';
$('sun').innerHTML=Array.from({length:14},(_,i)=>'<path transform="rotate('+i*360/14+' 20 20)" d="M20 2v10" stroke="#fa5e2c" stroke-width="3.6"/>').join('');
all('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));
all('[data-en]').forEach(b=>b.dataset.zh=b.textContent);
let tab='plan',role=0,object='orange',view=0,cc=true,prev='',lastSensor=-1,preview=true,hovering=false;
const at=(a,t)=>a.findLastIndex(x=>x.t<=t),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),time=()=>v.currentTime||0;
const titles=()=>L(['抓取橙子','将橙子放上盘子','将橙子放回原位','抓取蓝碗','将蓝碗放上盘子','任务结束'],['Grasp the orange','Place orange on plate','Return the orange','Grasp the bowl','Place bowl on plate','Task complete']);
const voice=D.voice.filter(e=>e.type=='subtitle'),capt=[
 [1.84,4.36,0,'Put the orange on the plate.'],[4.73,6.96,1,voice[1].text],[22.34,25.74,0,'No, put the bowl on the plate instead.'],[26.10,30.14,1,voice[3].text],[51.69,53.62,1,voice[4].text]];
const spokenAt=t=>capt.findIndex(a=>t>=a[0]&&t<a[1]);
function plan(t,idx,speech){
 const sn=capt.findLastIndex(e=>t>=e[0]),r=sn>=0?capt[sn]:null;
 let title=r?r[2]?'SHINE':L('用户','USER'):L('试次开始','EPISODE START'),line=r?r[3]:L('在搬运途中改变目标','A change of goal in motion'),note=sn===2?L('字幕按受理意图显示 · ASR 原文为 ball','Corrected subtitle · ASR heard “ball”'):sn<0?L('语音切换 · 人工推进 1 次','Voice switch · 1 manual advance'):'';
 $('talk').innerHTML='<div class="mono">'+title+' &nbsp; / &nbsp; '+stamp(r?r[0]:0,true)+'</div><p class="'+(line.length>43?'long':'')+'">'+line+'</p>'+(note?'<small>'+note+'</small>':'');
 $('stepidx').textContent=idx===5?L('结束','DONE'):pad(idx+1)+' / 05';
 $('steps').innerHTML=D.steps.slice(0,5).map((s,i)=>{
  const cls=i===idx?'active':idx>i?i==1?'cut':'done':'',why=[L('语音受理','Voice accepted'),idx>1?L('改口打断','Interrupted'):L('夹爪闭合','Gripper closes'),L('语音修订','Voice revision'),L('人工按 n 推进','Manual advance · n'),L('夹爪闭合','Gripper closes')][i];
  return '<button class="step '+cls+'" data-t="'+s.t+'"><i>'+(cls=='done'?'✓':cls=='cut'?'×':pad(i+1))+'</i><div><strong>'+titles()[i]+'</strong><small>'+why+'</small></div><time>'+stamp(s.t,true)+'</time></button>'}).join('');
}
function roles(t,idx){
 const rev=t>=25.9816,asked=t>=22.34,turn=rev?1:0;
 const stage=idx===-1?L('等待任务受理','Waiting for acceptance'):D.steps[idx].prompt||L('结束','Complete');
 const source=[L('在线语音和任务管理','Online · voice & task manager'),L('在线固定模板','Online · fixed template'),L('离线复核','Offline review'),L('事件复盘','Event reconstruction')];
 const info=[
 [L('理解改口','Interpret the request'),rev?'“'+voice[2].text.split(' (')[0]+'”':asked?L('接收语音中','Listening…'):idx<0?'—':'“'+voice[0].text+'”',rev?'revise_task → t5 · bowl_plate':asked?L('正在听取新指令','Listening for a revision'):idx>=0?'start_task → t2 · orange_plate':L('等待第一条指令','Waiting for speech'),rev?L('修订时，转写为 ball。语音系统将其修正为 bowl，修订接口返回 HTTP 200。','The recognizer heard “ball”. The voice system mapped it to “bowl”. The revision returned HTTP 200.'):L('语音由 Qwen3.8-Omni-Flash-Realtime 处理，任务管理器接收归一化任务。','Qwen3.8-Omni-Flash-Realtime processed speech. The task manager received a normalized task.')],
 [L('更新子目标','Update subgoals'),rev?'t5 · Put the bowl on the plate.':idx<0?'—':'t2 · Put the orange on the plate.',stage,rev?L('修订时夹爪仍闭合。模板先插入放回橙子的步骤，再执行抓碗、放碗。','The gripper was closed at the revision. The template prepended a return step before grasping and placing the bowl.'):L('按记录的 E1 模板展示。切换前先抓取橙子，再向盘子搬运。','The recorded E1 template starts with grasping the orange and carrying it to the plate.')],
 [L('核对动作与顺序','Check actions in order'),L('夹爪事件、末端高度、同步画面','Gripper events, end-effector height and synchronized images'),t<16.266?L('等待闭合事件','Awaiting closure'):t<25.98?L('橙子抓取闭合已受理','Orange grasp command accepted'):t<32.2?L('改口时夹爪闭合，橙子仍在空中','Orange held at the revision'):t<44.33?L('橙子释放指令早于抓碗','Orange release precedes bowl grasp'):t<51.465?L('抓碗闭合已受理','Bowl grasp command accepted'):L('先放回橙子，后释放蓝碗','Orange returned before bowl release'),L('闭合或张开事件只反映指令受理。物体是否归位，需结合画面检查。','Commands alone do not establish placement. Check the camera evidence.')],
 [L('任务修订与恢复','Revision and recovery'),rev?'tick 318 · held = true · t2 → t5':L('等待修订','No revision yet'),rev?L('旧子目标失效，进入归位步骤','Previous subgoal invalidated. Return begins.'):L('未触发故障恢复','No fault recovery'),L('本次没有独立 Recovery 模型调用。归位由 E1 模板负责。35.79 秒，现场按 n 推进至抓碗。','No independent Recovery call. E1 handled restoration. At 35.79 s, the operator pressed n to advance.')]
 ][role];
 const note=roleNotes(t,idx);
 if(note[role]){info[2]=note[role][0];info[3]=note[role][1]}
 $('roleRow').innerHTML=['Wording','Planning','Verification','Recovery'].map((x,i)=>'<button class="'+(role==i?'on':'')+'" data-role="'+i+'">'+x+'</button>').join('');
 $('roleText').innerHTML='<span class="tag">'+source[role]+'</span><h3>'+info[0]+'</h3><dl><dt>'+L('输入','Input')+'</dt><dd>'+info[1]+'</dd><dt>'+L('输出','Output')+'</dt><dd>'+info[2]+'</dd></dl><p class="evidence">'+info[3]+'</p><p class="sub">'+L('按论文角色整理真机记录。本试次未在线运行四个独立 Agent。','Four roles organize this replay. Four independent agents did not run online.')+'</p>';
}
function policy(t,i){
 let k=Math.max(2,i),a=D.req[k],file='policy/'+String(a.id).padStart(5,'0'),check=k<3;
 $('policyText').innerHTML='<div class="topline"><b class="mono">π0.5 &nbsp;/&nbsp; E1</b><select aria-label="Policy request" id="request">'+D.req.slice(3).map(r=>'<option value="'+r.t+'" '+(a.id==r.id?'selected':'')+'>#'+pad(r.block)+' · '+stamp(r.t,true)+'</option>').join('')+(check?'<option selected disabled>'+L('只读预检','Read-only check')+'</option>':'')+'</select></div><div class="pair">'+['main','wrist'].map(x=>'<div><img width="224" alt="'+x+'" style="aspect-ratio:1" src="'+file+'_'+x+'.jpg">'+x.toUpperCase()+' · '+a.fid[x]+'</div>').join('')+'</div><span class="mono">PROMPT / 224 × 224</span><h3>'+a.prompt+'</h3><p>'+(check?L('启动前的只读检查，未下发动作。','Preflight only. No action sent.'):L('输入','Input')+' #'+a.id+' &nbsp;·&nbsp; tick '+a.tick+' &nbsp;·&nbsp; '+(t>=a.ready?'RTT '+a.rtt+' ms':L('等待返回','Pending')))+'</p><p class="sub">'+L('最近一次实际请求的原图和指令。共 38 次动作推理、3 次只读预检。','Images and prompt from the latest request. 38 action predictions and 3 preflight checks.')+'</p>';
 $('request').onchange=e=>seek(+e.target.value+.003);
}
function memory(){
 const ids=[1,8,14,23],labels=L(['初始位置','语音打断','放回之后','试次结束'],['Initial scene','Interrupted','Returned','Final scene']);
 $('memgrid').innerHTML=ids.map((id,i)=>{
  let k=D.keys[id-1],a=k.ob[object];
  return '<button class="memcell" data-t="'+Math.max(0,k.t)+'"><span class="picture"><img src="frames/'+id+'.png" alt="'+labels[i]+'"><i class="ring" style="--obj:'+(object=='orange'?'#ff652b':'#29b3de')+';left:'+a.px[0]/6.4+'%;top:'+a.px[1]/3.6+'%"></i></span><span class="memlabel"><b>'+labels[i]+'</b><time>K'+pad(id)+'</time></span><code>'+a.xyz.map(x=>x.toFixed(3)).join(' &nbsp;')+'</code></button>'}).join('');
 $('meminfo').textContent=object=='orange'?L('橙子从托盘上的 (362, 256) 移到空中的 (389, 176)，释放后回到 (364, 256)。','The orange moved from (362, 256) to (389, 176) while lifted, then returned to (364, 256) after release.'):L('蓝碗在打断时仍在盘外 (483, 225)，最后出现在紫盘上 (408, 223)。','The bowl remained outside the plate at (483, 225) during the interruption and ended on the plate at (408, 223).');
 all('[data-obj]').forEach(b=>b.classList.toggle('on',b.dataset.obj==object));
}
function evidence(){
 const logs=[
 [1.834,L('初始指令','Initial request'),capt[0][3],L('用户语音 · 受理为 t2','User speech · accepted as t2')],
 [4.6504,L('开始执行','Execution begins'),'Grasp the orange.',L('启动 E1 子目标序列，tick 0','E1 sequence begins at tick 0')],
 [16.266,L('抓取橙子','Orange grasp'),'Place the orange on the plate.',L('夹爪闭合指令已受理，开始向盘子搬运。','Closure accepted. Transport toward the plate begins.')],
 [22.334,L('语音改口','Spoken revision'),capt[2][3],L('字幕展示修正结果。原始 ASR 为 “No, put the ball on the plate instead.”','Corrected caption. Raw ASR was “No, put the ball on the plate instead.”')],
 [25.9816,L('切换受理','Revision accepted'),'Return the orange to its original position.',L('tick 318 · 夹爪闭合 · revise → t5。语音结束到网关收到响应约 255 ms。','Tick 318 · gripper closed · revise → t5. About 255 ms from speech end to bridge response.')],
 [26.00001,L('清空旧动作','Invalidate old actions'),L('动作块 #17 已下发 4 / 16 步，清空剩余 12 步。','Block #17 sent 4 of 16 rows. The remaining 12 were cleared.'),L('315–318 步已下发，319–321 未下发策略动作。无待丢弃预测。','Ticks 315–318 sent. No policy commands on 319–321. No pending prediction to drop.')],
 [26.00194,L('新推理','New request'),L('请求 #21 · 对应动作块 #18','Request #21 · action block #18'),L('语音结束后约 271 ms 请求模型。','Model requested about 271 ms after speech end.')],
 [26.0958,L('机器人回复','Spoken reply'),capt[3][3],L('浏览器开始播放的记录距语音结束 365 ms。','Browser playback logged 365 ms after speech end.')],
 [26.20056,L('新动作','First new action'),L('第 322 步 · 动作块 #18 的第 1 行','Tick 322 · first row of block #18'),L('约 470 ms · 采用发送成功的 tick 日志时刻。','About 470 ms · timestamp of the sent tick record.')],
 [26.3874,L('转向复核','Return detected'),L('第 325 步 · 沿归位方向累计 1.38 mm','Tick 325 · 1.38 mm toward the return point'),L('约 657 ms · 由 15 Hz 末端状态离线估计。','About 657 ms · estimated offline from 15 Hz arm samples.')],
 [32.1998,L('松开橙子','Orange release'),L('夹爪收到张开指令','Open command accepted'),L('tick 412 · 后续画面可见橙子留在白托盘上。','Tick 412 · later frames show the orange on the tray.')],
 [35.7865,L('人工推进','Manual advance'),'Grasp the bowl.',L('Return 不匹配 Place 的自动推进条件。放开后 3.587 s，操作员按 n。','Return does not match the Place auto-advance rule. The operator pressed n after 3.587 s.')],
 [44.3338,L('抓取蓝碗','Bowl grasp'),'Place the bowl on the plate.',L('tick 594 · 夹爪闭合指令已受理。','Tick 594 · closure accepted.')],
 [51.4641,L('释放蓝碗','Bowl release'),L('蓝碗落在紫盘上，橙子留在白托盘。','Bowl on the purple plate, orange on the white tray.'),L('tick 701 · 张开指令已受理。机器人记录在 tick 702 结束。','Tick 701 · open command accepted. Recording ends at tick 702.')],
 [51.6948,L('结束播报','Completion'),capt[4][3],L('浏览器播放记录 · Sony 现场原声','Browser playback · Sony location sound')]];
 $('logs').innerHTML=logs.map(([t,n,x,s],i)=>'<button class="log '+([3,4].includes(i)?'hot':'')+'" data-t="'+t+'"><time>'+stamp(t,true)+'</time><strong>'+n+'</strong><span>'+x+'<small>'+s+'</small></span>'+icon('arrow')+'</button>').join('');
 $('notes').innerHTML=L([
 '本次 E1 使用固定子目标模板和在线语音任务管理，执行模式为同步、每块最多 16 拍。切换由语音触发，橙子归位后由操作员推进一次。没有独立的四模型协作或故障恢复调用。',
 'Sony C0015 的 14.04–70.04 秒连续裁剪为 1080p / 25 fps。用两段语音与连续麦克风匹配，Sony 相对麦克风起点偏移约 9.554 秒。以视频为时间轴，帧同步为近似值。初始快照在剪辑前采集，点击时定位到片头。',
 '双路 RGB 各录制 1,341 帧，连续深度 670 帧。剪辑范围内用 387 帧深度生成点云。共保存 23 个关键帧、23 份离线记忆，录制器另记有 1 次关键帧丢弃，原因未确定。',
 '本次 41 对策略输入中有 3 对只读预检。38 次动作推理 RTT 中位数 104.9 ms，P95 为 113.7 ms。切换使旧子目标失效，未记录被丢弃的推理返回。末端高度使用机器人基座坐标，物体位置使用主相机坐标。'
 ],[
 'E1 ran a fixed subgoal template and live voice task management in synchronous mode, up to 16 steps per block. Speech triggered the revision. The operator advanced once after restoration. No independent four-model loop or fault-recovery call ran.',
 'Sony C0015 was cropped and trimmed continuously from 14.04 to 70.04 s at 1080p / 25 fps. Two speech segments matched the microphone track at an offset of about 9.554 s. Synchronization is approximate. The first snapshot predates the edit and links to its start.',
 'Each RGB camera recorded 1,341 frames. There were 670 depth frames, with 387 used in the edited cloud sequence. 23 keyframes and 23 offline snapshots were retained. One additional keyframe drop was counted for an undetermined reason.',
 'Of 41 image pairs, three were preflight checks. Across 38 action predictions, median RTT was 104.9 ms and P95 was 113.7 ms. The previous subgoal was invalidated. No returned prediction was marked discarded. Robot height and object positions use different coordinate frames.'
 ]).map(s=>'<p>'+s+'</p>').join('');
}

const canvases=['rgb','wrist','depth','cloud'].map($),ctx=canvases.map(k=>k.getContext('2d',{alpha:false})),big=$('large').getContext('2d',{alpha:false});
let yaw=-.15,pitch=.08,zoom=1,lastCloud=-1,cloudBytes,drag=null,moved=false;
const cloudImage=ctx[3].createImageData(640,360),pixels=new Uint32Array(cloudImage.data.buffer),zbuf=new Float32Array(pixels.length);
function startCloud(){Object.assign(c,window.CLOUD);sensor(time(),true)}
function drawCloud(k){
 if(k<0||!c.frames.length)return;
 if(lastCloud!=k){const raw=atob(c.frames[k]);cloudBytes=new Uint8Array(raw.length);for(let j=0;j<raw.length;j++)cloudBytes[j]=raw.charCodeAt(j);lastCloud=k}
 let a=Math.cos(yaw),b=Math.sin(yaw),d=Math.cos(pitch),e=Math.sin(pitch);
 pixels.fill(0xff201810);zbuf.fill(99);
 let u=cloudBytes,n=0;
 for(let j=0;j<72;j++)for(let i=0;i<128;i++){
  const m=(j*128+i)*5,z=(u[m]+256*u[m+1])*.001;if(!z||z>1.78)continue;
  const x=(5*i+2-320.029)*z/455.717,y=(5*j+2-185.018)*z/455.640,dz=z-1.14,x0=a*x+b*dz,z0=a*dz-b*x,y0=d*y-e*z0,Z=d*z0+e*y+1.14;
  if(Z<.1)continue;
  const X=Math.round(320+440*zoom*x0/Z),Y=Math.round(180+440*zoom*y0/Z),sz=clamp(Math.round(2.55*zoom/Z),1,4);
  if(X<sz||Y<sz||X>=640-sz||Y>=360-sz)continue;
  const color=(255<<24)|(u[m+4]<<16)|(u[m+3]<<8)|u[m+2];
  for(let yy=-sz;yy<=sz;yy++)for(let xx=-sz;xx<=sz;xx++){const p=(Y+yy)*640+X+xx;if(Z<zbuf[p]){pixels[p]=color;zbuf[p]=Z}}n++;
 }
 ctx[3].putImageData(cloudImage,0,0);
 if(view==4)largeDraw();
}
function largeDraw(){if(view)big.drawImage(canvases[view-1],0,0,1280,720)}
function sensor(t,force=false){
 if(rgbd.readyState>=2&&!rgbd.seeking&&(force||rgbd.currentTime!==lastSensor)){
  for(let i=0;i<3;i++)ctx[i].drawImage(rgbd,0,i*360,640,360,0,0,640,360);
  lastSensor=rgbd.currentTime;if(view&&view!=4)largeDraw();
 }
 if(!c.ts.length){$('sensorstamp').textContent='RGB-D';return}
 let k=c.ts.findIndex(x=>x>=t);if(k<0)k=c.ts.length-1;
 if(k>0&&t-c.ts[k-1]<c.ts[k]-t)k--;
 if(lastCloud!==k||force)drawCloud(k);
 $('sensorstamp').textContent=t>51.6?L('末帧保持','LAST FRAME'):'DEPTH #'+c.ids[k]+'  /  '+stamp(c.ts[k],true);
}
function sync(force=false){
 const t=time(),end=t>=51.6,target=Math.min(51.6,t);
 if(end||v.paused||v.seeking){rgbd.pause()}
 if((force||Math.abs(rgbd.currentTime-target)>.11)&&!rgbd.seeking)rgbd.currentTime=target;
 rgbd.playbackRate=v.playbackRate;
 if(!v.paused&&!v.seeking&&!end&&rgbd.paused)rgbd.play().catch(()=>{});
}
function setView(i){
 view=i;$('large').hidden=!i;$('restore').hidden=!i;$('large').classList.toggle('cloud',i==4);
 $('viewname').textContent=[preview?L('SONY α6400 · 封面','SONY α6400 · COVER'):'SONY α6400','MAIN · RGB','WRIST · RGB','DEPTH · 0.3–1.3 m','3D · RGB-D'][i]+(i&&time()>51.6?' / HOLD':'');
 all('[data-view]').forEach(b=>b.classList.toggle('on',+b.dataset.view==i));
 largeDraw();buttons();if(window.drawRollout){marks(time(),prevStage());camState()}
}
for(let el of [$('large'),$('cloud')]){
 const valid=()=>el===$('cloud')||view==4;
 el.onpointerdown=e=>{if(!valid()||!c.ts.length)return;el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];moved=false};
 el.onpointermove=e=>{if(!drag||!valid())return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.abs(dx)+Math.abs(dy)>3)moved=true;yaw=drag[2]+dx*.006;pitch=clamp(drag[3]-dy*.006,-1.25,1.25);drawCloud(Math.max(0,lastCloud))};
 el.onpointerup=el.onpointercancel=()=>{drag=null;setTimeout(()=>{moved=false},100)};
 el.onwheel=e=>{if(!valid()||view!=4)return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,3);drawCloud(lastCloud)};
}
function chart(){
 const x=t=>t*1100/56,y=z=>154-430*(z-.15);
 let h=[.2,.3,.4].map(z=>'<path stroke="#dce2da" stroke-dasharray="4 4" d="M0 '+y(z)+'h1100"/><text fill="#697972" font-size="12" y="'+(y(z)-4)+'">'+z+' m</text>').join('');
 for(let i of [0,2])h+='<rect x="'+x(D.grip[i].t)+'" width="'+(x(D.grip[i+1].t)-x(D.grip[i].t))+'" height="165" fill="#298873" opacity=".09"/>';
 h+='<path d="M'+D.ticks.map(a=>x(a[0])+','+y(a[4])).join(' L')+'" fill="none" stroke="#205f51" stroke-linejoin="round" stroke-width="2.6"/>';
 for(let t of [25.9816,35.7865])h+='<path d="M'+x(t)+' 0v165" stroke="#f46b32" stroke-dasharray="4 3"/>';
 h+=D.req.slice(3).map(a=>'<circle cx="'+x(a.t)+'" cy="161" r="2.5" fill="#5276b9"/>').join('');
 $('graph').innerHTML=h;
 $('legend').innerHTML=L(['末端 Z 高度（基座系）','浅绿区 · 夹爪闭合指令期间','蓝点 · 策略请求','虚线 · 改口受理 / 手动推进'],['End-effector Z in base frame','Shading · close command interval','Dots · policy requests','Dashed · revision / manual advance']).map(x=>'<span>'+x+'</span>').join('');
 $('reads').innerHTML=L(['控制步','末端 Z','夹爪指令','动作块','推理 RTT'],['Tick','End-effector Z','Gripper cmd','Block','Inference RTT']).map((s,i)=>'<div><span>'+s+'</span><b id="stat'+i+'">—</b></div>').join('');
}
function update(force=false){
 let t=time(),idx=at(D.steps,t),i=at(D.req,t),j=D.ticks.findLastIndex(r=>r[0]<=t),s=spokenAt(t),a=D.req[i],r=D.ticks[j],g=D.grip[at(D.grip,t)];
 const key=[en,tab,idx,s,capt.findLastIndex(a=>a[0]<=t),role,i,t>=22.34,t>=a?.ready,t>=26,t>=19.266,t>=47.334,t>51.6,t>=32.20].join('|');
 if($('memdetail').open)inspect(t);
 if(key!==prev||force){
  prev=key;
  if(tab=='plan')plan(t,idx,s);else if(tab=='roles')roles(t,idx);else if(!$('request')||document.activeElement!==$('request')||force)policy(t,i);
  $('cc').hidden=s<0||!cc;
  if(s>=0)$('cc').innerHTML='<b>'+(capt[s][2]?'SHINE':L('用户','USER'))+'</b>'+capt[s][3];
  $('minitext').textContent=titles()[idx]||'Talk2Switch';
  setView(view);
 }
 const nums=[r?r[1]+' / 702':'—',r?r[4].toFixed(3)+' m':'—',g?(g.close?L('闭合','Close'):L('张开','Open')):'—',a?.block?'#'+pad(a.block)+' / 38':'—',a?.rtt&&a.ready<=t?a.rtt+' ms':'—'];
 nums.forEach((z,k)=>$('stat'+k).textContent=z);
 $('time').value=$('miniseek').value=t;$('clock').textContent=$('minitime').textContent=stamp(t);
 $('elapsed').style.width=$('cursor').style.left=(100*t/56)+'%';sensor(t,force);if(window.drawRollout)window.drawRollout(t);updateProof(t);
}
function buttons(){
 let p=v.paused||v.ended;
 $('play').innerHTML=$('miniplay').innerHTML=icon(p?'play':'pause');
 $('bigplay').hidden=!p||!preview||!!view;
 $('sound').innerHTML=icon(v.muted?'mute':'audio');$('captions').classList.toggle('off',!cc);
}
function seek(t){preview=false;v.currentTime=clamp(t,0,56);sync(true);update(true);buttons()}
function toggle(){if(v.paused){if(v.ended)seek(0);preview=false;v.play().catch(e=>{if(e.name!='AbortError')console.error(e)})}else v.pause()}
function loop(){if(!v.paused&&!v.ended){sync();update();requestAnimationFrame(loop)}}
v.onplay=()=>{setView(view);buttons();sync(true);loop()};v.onpause=()=>{rgbd.pause();buttons();update(true)};v.onended=()=>{buttons();update(true)};
v.onseeked=()=>{sync(true);update(true)};v.onwaiting=()=>rgbd.pause();
rgbd.onloadeddata=rgbd.onseeked=()=>{if(Math.abs(Math.min(time(),51.6)-rgbd.currentTime)>.12)sync(true);sensor(time(),true)};
$('screen').onclick=e=>{if(!moved&&!e.target.closest('#restore,#viewdock'))toggle()};
$('restore').onclick=()=>setView(0);$('play').onclick=$('miniplay').onclick=toggle;$('replay').onclick=()=>seek(0);
$('time').oninput=$('miniseek').oninput=e=>{pinned=null;seek(+e.target.value)};
$('time').onpointermove=e=>{const b=e.target.getBoundingClientRect(),x=clamp((e.clientX-b.left)/b.width,0,1);$('hover').hidden=false;$('hover').textContent=stamp(x*56,true);$('hover').style.left=clamp(100*x,5,95)+'%'};
$('time').onpointerleave=()=>$('hover').hidden=true;
$('marks').innerHTML=D.steps.map((a,i)=>'<i class="'+(i==2?'hot':'')+'" style="left:'+100*a.t/56+'%"></i>').join('');
$('sound').onclick=()=>{v.muted=!v.muted;buttons()};
$('captions').onclick=()=>{cc=!cc;update(true)};
$('rate').onclick=()=>{let vals=[.5,.75,1,1.25,1.5,2];v.playbackRate=vals[(vals.indexOf(v.playbackRate)+1)%vals.length];$('rate').textContent=v.playbackRate+'×';sync()};
const left=document.querySelector('.left');
$('full').onclick=async()=>{if(document.fullscreenElement)return document.exitFullscreen();if(left.classList.contains('expanded'))return left.classList.remove('expanded');try{await left.requestFullscreen()}catch{left.classList.add('expanded')}};
function changeTab(n){tab=n;all('.pane').forEach(p=>p.hidden=p.id!=tab);all('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab==tab));update(true)}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 let d=b.dataset;
 if(d.t!==undefined){pinned=null;seek(Number(d.t));if(b.closest('#logs,#memgrid,.seekproof')||b.classList.contains('jump')){$('top').scrollIntoView();if(b.classList.contains('jump')&&v.paused)toggle()}}
 if(d.view&&!moved){setView(+d.view==view?0:+d.view);$('screen').scrollIntoView({block:'center'})}
 if(d.tab)changeTab(d.tab);
 if(d.role!==undefined){role=+d.role;update(true)}
 if(d.obj){object=d.obj;memory()}
});

document.querySelector('.graph').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();seek((e.clientX-r.left)*56/r.width)};
function init(){buildProof();document.documentElement.lang=en?'en':'zh-CN';all('[data-en]').forEach(b=>b.textContent=b.dataset[en?'en':'zh']);$('lang').textContent=en?'中文':'EN';chart();memory();evidence();changeTab(tab);buttons()}
$('lang').onclick=()=>{en=!en;init()};
addEventListener('keydown',e=>{if(e.target.matches('select,input,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.code=='Space'&&!e.target.closest('button')){e.preventDefault();toggle()}if(e.shiftKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();$(e.key=='ArrowLeft'?'prior':'after').click();return}if(e.key=='ArrowLeft'||e.key=='ArrowRight'){e.preventDefault();seek(time()+(e.key=='ArrowRight'?2:-2))}if(e.key=='Escape')left.classList.remove('expanded')});
new IntersectionObserver(entries=>{$('mini').hidden=entries[0].isIntersecting||entries[0].boundingClientRect.top>0}).observe(left);
const mems=D.mem, panel=$('memreview');
let pinned=null,memkey='';
function inspect(t,force=false){
 const i=pinned===null?Math.max(0,at(mems,t)):pinned,m=mems[i],k=D.keys[m.seq-1],sig=[i,en,pinned===null].join('/');
 if(memkey===sig&&!force)return;memkey=sig;
 const names={episode_start:L('场景初始','Episode start'),task_accept:L('任务受理','Task accepted'),subgoal_enter:L('进入子目标','Enter subgoal'),subgoal_exit:L('离开子目标','Leave subgoal'),gripper_close:L('闭合指令','Closure'),gripper_open:L('张开指令','Release'),interruption:L('语音打断','Interruption'),trial_end:L('试次结束','Trial end'),task_done:L('任务完成','Task complete')};
 const objects=['orange','bowl'].map(n=>k.ob[n]),namesObj=L(['橙子','蓝碗'],['Orange','Blue bowl']);
 const kind=x=>({'on tray':L('在托盘上','On tray'),'in gripper':L('夹持中','In gripper'),'on plate':L('在盘子上','On plate')}[x]||'—');
 const lab=(x)=>names[x]||x;
 const col=['#ff6223','#128ed2'];
 panel.innerHTML='<div class="meminspect"><div class="picture"><img src="frames/'+k.i+'.png" alt="Main RGB">'+objects.map((a,j)=>a?'<i class="ring" style="--obj:'+col[j]+';left:'+a.px[0]/6.4+'%;top:'+a.px[1]/3.6+'%"></i>':'').join('')+'</div><div class="memtext"><div class="topline"><b>R'+pad(i+1)+' / 23 &nbsp; · &nbsp; '+lab(m.reason)+'</b><span class="mono">K'+pad(k.i)+' · tick '+k.tick+'</span></div><div class="obrow sub"><span>'+L('物体','Object')+'</span><span>PX</span><span>XYZ · m</span><span>'+L('规则推断','Rule')+'</span></div>'+objects.map((a,j)=>'<div class="obrow"><b style="color:'+(j?'#0675a0':'#bc410b')+'">'+namesObj[j]+'</b><code>'+a.px.join(', ')+'</code><code>'+a.xyz.map(n=>n.toFixed(3)).join(' ')+'</code><span>'+kind(m.rel[j])+'</span></div>').join('')+'<div class="membtn"><button id="prevK" '+(!i?'disabled':'')+'>←</button><select aria-label="Memory revision" id="memsel">'+mems.map((q,j)=>'<option value="'+j+'" '+(i==j?'selected':'')+'>R'+pad(j+1)+' · '+lab(q.reason)+' / '+(q.t<0?L('片前','Pre-roll'):stamp(q.t,true))+'</option>').join('')+'</select><button id="nextK" '+(i==22?'disabled':'')+'>→</button><button id="follow" class="'+(pinned===null?'on':'')+'">'+(pinned===null?L('跟随播放','Following'):L('恢复跟随','Follow'))+'</button></div><p class="sub">'+L('R 为记忆版本，K 为采集序号。同一画面可能对应多个事件。关系来自离线规则，夹爪开合附近可能滞后。','R denotes memory revision, K capture order. Events may share a frame. Offline relations may lag around gripper transitions.')+'</p></div></div>';
 const choose=j=>{v.pause();pinned=clamp(j,0,22);seek(Math.max(0,mems[pinned].t));inspect(time(),true)};
 $('memsel').onchange=e=>choose(+e.target.value);$('nextK').onclick=()=>choose(i+1);$('prevK').onclick=()=>choose(i-1);$('follow').onclick=()=>{pinned=null;inspect(time(),true)};
}
v.addEventListener('play',()=>{pinned=null;inspect(time())});
$('memdetail').ontoggle=()=>inspect(time(),true);

init();
