'use strict';
const proof=window.PROOF;
let followRule=true,activeRule=0,prevProof='',prevBuild=null;
const pRound=n=>Number(n.toFixed(2));
function ruleAt(t){return t<16.266?0:t<25.9816?1:t<35.7865?2:t<44.3338?3:4}
function roleNotes(t,idx){
 const rev=t>=25.9816,after=t>=proof.clip.invalidate;
 const orange=t>=19.266,bowl=t>=47.334;
 const verdict=t<16.266?L('等待闭合确认','Awaiting closure'):!orange?L('观察闭合后的 3 秒窗口','Observing the 3 s lift window'):!rev?L('2.36 mm < 10 mm · 未达标','2.36 mm < 10 mm · below threshold'):t<32.2?L('K08 · 抬升 162.2 mm，仍持橙子','K08 · +162.2 mm, orange held'):t<35.7865?L('第 412 步 · 已受理释放','Tick 412 · open accepted'):t<44.33?L('K14 · 原位相差 2 px','K14 · 2 px from start'):!bowl?L('观察闭合后的 3 秒窗口','Observing the 3 s lift window'):t<51.6192?L('30.81 mm ≥ 10 mm · 已达标','30.81 mm ≥ 10 mm · passed'):L('K23 · 蓝碗在盘上，橙子在托盘','K23 · bowl on plate, orange on tray');
 return [rev?['<b class="heard">ball</b> → <b class="fixed">bowl</b> &nbsp; <span class="trust">'+L('匹配置信度高','High match')+'</span>',L('任务匹配置信度由日志记录为 high，未记录数值概率。','The intent match is logged as high. No numeric probability was reported.')]:null,
 rev?[D.steps[Math.max(0,idx)].prompt||L('结束','Complete'),L('撤销橙子移位，保留项为空，新增蓝碗上盘。K01 (362, 256) 仅用于离线解释原位。','Undo the orange displacement. Retain no prior effects. Add bowl on plate. K01 (362, 256) is an offline reference.')]:null,
 [verdict,L('核对规则、时间窗口和前后帧见上方 Verification。结果由日志离线复算。','See the paired frames and thresholds above. This is an offline check.'),t<16.266?L('K01 → K04 · 橙子','K01 → K04 · Orange'):!rev?L('K04 → K08 · 3 秒抬升','K04 → K08 · 3 s lift'):t<35.7865?L('K08 → K14 · 放回','K08 → K14 · Return'):t<44.3338?L('K01 → K14 · 原位比较','K01 → K14 · Return error'):L('K16 → K23 · 蓝碗','K16 → K23 · Bowl')],
 after?[L('撤销 #17 剩余 12 步，未丢弃推理返回。','12 unused rows cleared. Zero prediction returns discarded.'),L('没有单独 Recovery 调用。Return 不匹配 Place 的自动推进条件，操作员按 n。','No Recovery call. Return did not match the Place auto-advance condition. The operator pressed n.')]:null];
}
function frame(id,caption,object){
 const rec=D.keys[id-1],o=rec.ob[object];
 return '<button class="exframe seekproof" data-t="'+Math.max(0,rec.t)+'"><span class="picture"><img src="frames/'+id+'.png" alt="K'+pad(id)+'">'+(o?'<i class="ring" style="--obj:'+(object==='orange'?'#ff8e34':'#22c6ef')+';left:'+o.px[0]/6.4+'%;top:'+o.px[1]/3.6+'%"></i>':'')+'</span><span class="exlabel"><b>K'+pad(id)+'</b> '+caption+'</span></button>'
}
function proofRules(){
 const a=proof.lift[0],b=proof.lift[1];
 return [
 [1,4,'orange',L('接近并闭合','Approach & close'),L('检查原任务是否启动','Did the source task start?'),L('第 173 步 · 闭合指令受理','Tick 173 · close accepted'),L('从初始场景到抓取。夹爪指令从张开变为闭合，末端 Z 为 179.68 mm。指令受理本身无法确认已抓牢。','From the initial scene to the first close command. Tool Z was 179.68 mm. An accepted command alone cannot prove a secure grasp.'),L('起点','Start'),L('闭合','Close')],
 [4,8,'orange',L('抬升橙子','Orange lift'),L('闭合后 3 秒内，末端 Z 最大增量 ≥ 10 mm','Peak Z gain ≥ 10 mm within 3 s of closing'),a.peak_3s_mm+' mm · '+L('未达阈值','Below threshold'),L('179.68 → 182.04 mm。首次达到 10 mm 在第 230 步（+3.787 s）。稍后的 K08 显示橙子已离桌，打断时末端较闭合时高 162.2 mm。','179.68 → 182.04 mm. The first 10 mm crossing was at tick 230 (+3.787 s). K08 later shows the orange lifted. Tool Z was up 162.2 mm at interruption.'),L('闭合','Close'),L('改口 · 窗口后','Revision · later')],
 [8,14,'orange',L('松开并归位','Restore & release'),L('松爪在抓碗前，物体回到托盘','Release before bowl grasp and return to tray'),L('第 412 步张开 → 第 465 步人工推进','Open at 412 → manual advance at 465'),L('K08 仍夹持橙子。第 412 步张开指令受理，K14 中橙子留在白托盘。相对 K01 的可见表面点相差 2 px、约 6.26 mm。','The orange was held in K08. The open command was accepted at tick 412. K14 shows the orange on the tray, 2 px and about 6.26 mm from the K01 surface point.'),L('打断','Revision'),L('已放回','Returned')],
 [15,16,'bowl',L('开始抓碗','Reach for bowl'),L('比较橙子释放与抓碗的先后','Compare the two gripper events'),L('412 < 594 · 相隔 12.13 s','412 < 594 · 12.13 s apart'),L('按 n 后切换到“Grasp the bowl.”。从第 465 步到第 594 步，夹爪移至蓝碗并收到闭合指令。','The operator pressed n at tick 465. The gripper reached the bowl and received a close command at tick 594.'),L('开始抓碗','Reach'),L('闭合','Close')],
 [16,23,'bowl',L('抬升与放置','Lift & place'),L('3 秒抬升 ≥ 10 mm，终态由画面复核','3 s lift ≥ 10 mm, then inspect final scene'),b.peak_3s_mm+' mm · '+L('达到阈值','Threshold met'),L('169.28 → 200.09 mm。+1.254 s 首次过线。第 701 步张开，K23 和 Sony 末段可见蓝碗在紫盘、橙子在托盘。没有在线稳定性判定。','169.28 → 200.09 mm. First crossing at +1.254 s. Open at tick 701. K23 and the Sony tail show the bowl on the plate and the orange on the tray. No online stability test.'),L('抓碗','Grasp'),L('终态','Final')]
 ];
}
function buildProof(){
 prevProof='';prevBuild=en;
 const p=proof,ms=p.ms,clip=p.clip;
 const labels=L(['语音结束','网关收到受理响应','首个新动作记录','检测到回移'],['Speech end','Acceptance received','First new action logged','Return motion detected']);
 const notes=L(['网关 VAD 事件','revise · HTTP 200','动作块 #18 · 第 322 步','第 325 步 · 离线估计'],['Gateway VAD event','revise · HTTP 200','Block #18 · tick 322','Tick 325 · offline estimate']);
 const names=['end','received','sent','turn'];
 const steps=names.map((x,i)=>'<button class="seekproof instant" data-t="'+clip[x]+'"><span>'+labels[i]+'</span><strong>'+(i>1?'≈ ':'')+Math.round(ms[x])+' <small>ms</small></strong><small>'+notes[i]+'</small></button>').join('');
 const bars=names.map((x,i)=>'<i style="left:'+(100*ms[x]/ms.turn)+'%"></i>').join('');
 const cells=Array.from({length:16},(_,j)=>'<i class="'+(j<4?'sent':'cancelled')+'">'+(j<4?j+1:'×')+'</i>').join('');
 $('switchproof').innerHTML=`
 <div class="sectionTitle"><h2>${L('改口后，哪些动作被取消？','What changed at the interruption?')}</h2><span class="tag">v1 · t2 → v2 · t5</span><span class="spacer"></span><button class="focusjump seekproof" data-t="25.7">${L('定位到语音结束','Go to speech end')} ↗</button></div>
 <div class="cutproof box"><div><div class="brow">V1 &nbsp; / &nbsp; #17 &nbsp;·&nbsp; INPUT #20</div><h3>${L('旧动作块只下发了 4 步','Only four commands were sent')}</h3><div class="cells">${cells}</div><div class="explain">${L('已下发 4 步（315–318）','4 sent · ticks 315–318')} <b>${L('剩余 12 步清空','12 remaining rows cleared')}</b></div></div>
 <div><div class="brow">V2 &nbsp; / &nbsp; #18 &nbsp;·&nbsp; INPUT #21</div><h3>Return the orange to its original position.</h3>
 <p>${L('26.000 s 清空旧动作。319–321 步保持，322 步下发新动作。修订时没有待丢弃的推理，整轮丢弃返回数为 0。','At 26.000 s the old block was cleared. Ticks 319–321 held position. Tick 322 sent the first new row. No prediction was pending discard, and no returned prediction was discarded.')}</p></div></div>
 <div class="latency box"><div class="topline"><h3>${L('从说完到机械臂回移','From speech end to return motion')}</h3><span class="mono">E1 · n = 1</span></div>
 <div class="rail"><b id="barfill"></b>${bars}</div><div class="stops">${steps}</div>
 <p>${L('首个新请求约在语音结束后 271 ms 发出。动作时间取发送成功后的 tick 日志，回移时间取机械臂状态。涉及控制机的数值均为跨机估计，本次缺少时钟偏差记录。','The new inference request came at about 271 ms. Action timing uses the post-send tick log. Motion uses arm samples. All three are cross-host estimates without a recorded clock offset.')}</p>
 <details><summary>${L('查看转向规则与计时口径','Motion criterion and timing sources')}</summary><p>${L('受理取网关 speech_end 至 revise 的 HTTP 200，255.14 ms。第 322 步日志为 469.70 ms，记录发生在发送后。物理回移以第 322 步为起点，将末端位移投影到抓橙子的第 173 步位置方向。首次超过 1 mm 且随后两帧持续增大，为第 325 步，1.38 mm（656.53 ms）。0.5 / 2 mm 阈值对应 589 / 724 ms。15 Hz 采样约每 67 ms 一次，无法精确确定运动起始瞬间。','Acceptance uses the gateway speech_end to HTTP 200 interval (255.14 ms). The post-send tick 322 log reads 469.70 ms. From tick 322, project tool displacement toward the grasp position at tick 173. The first crossing of 1 mm with two further increases was tick 325 at 1.38 mm (656.53 ms). Thresholds of 0.5 and 2 mm give 589 and 724 ms. Sampling at 15 Hz limits onset precision.')}</p><p>${L('仅受理和首个新动作参照 Table B4 的区间定义。本次为固定模板，无在线规划模型响应时间。回移指标为额外离线复核。','Acceptance and first new action follow the interval definitions in Table B4. Fixed templates yield no online planner-response time. The motion estimate is an additional offline check.')}</p></details></div>
 <div class="twoproof"><div class="box" id="correction"><div class="brow">WORDING · ${L('在线匹配','ONLINE MATCH')}</div><h3>${L('从近音词恢复任务','Resolving a sound-alike')}</h3><p class="said">“No, put the <del>ball</del> <ins>bowl</ins> on the plate instead.”</p><p><span class="trust">${L('匹配置信度高','High match confidence')}</span> &nbsp; revise_task → t5</p><p>${L('识别原文保留 ball，字幕采用纠正后的 bowl。high 是匹配等级，没有数值概率。','The raw transcript retains “ball”. Captions use “bowl”. High is a match label, not a probability.')}</p></div>
 <div class="box" id="effects"><div class="brow">PLANNING · ${L('离线解释','OFFLINE INTERPRETATION')}</div><h3>${L('修订如何改变任务','How the contract changed')}</h3>
 <div class="effects"><b>${L('撤销','Undo')}</b><span>${L('橙子移位，先放回并松开','Displaced orange → return and release first')}</span><em>01–02</em>
 <b>${L('保留','Keep')}</b><span>${L('无须保留旧任务的效果','No prior task effect required')}</span><em>—</em>
 <b>${L('新增','Add')}</b><span>${L('蓝碗上盘，复核顺序和终态','Bowl on plate → check order and final scene')}</span><em>03–04</em></div>
 <p>${L('编号对应上方修订约束。实际执行由 E1 模板生成。','Numbers refer to the revision checklist above. E1 ran a fixed template.')}</p></div></div>
 <div id="binding" class="box"><div class="brow">K01 → K08 → K14 &nbsp;/&nbsp; ${L('引用解析 · 离线','OFFLINE REFERENCE')}</div><h3>Return the orange to its <em>original position</em>.</h3>
 <div class="refgrid">${frame(1,L('初始 · (362, 256)','Start · (362, 256)'),'orange')}${frame(8,L('打断 · (389, 176)','Switch · (389, 176)'),'orange')}${frame(14,L('放回 · (364, 256)','Return · (364, 256)'),'orange')}
 <div class="measure"><span>K01 → K14</span><strong>2 px · ≈ ${p.return_drift[1]} mm</strong><span>K01 → K23</span><b>${p.final_drift[0]} px · ≈ ${p.final_drift[1]} mm</b></div></div>
 <p>${L('“原位”在这里回指 K01。主相机像素按 (x, y) 记录，毫米值是深度反投影后两个可见表面点的三维距离。K14 是放回后人工推进时，K23 是末帧。Sony 圆圈在另一机位单独标注。在线策略仅收到图像、状态与文字，未读取 K01 坐标。','“Original position” refers back to K01 in this offline explanation. Pixel pairs use scene (x, y). Distances compare visible surface points after depth backprojection. K14 is the manual advance after return, K23 the final frame. Sony markers are annotated separately. The policy received images, state and text without K01 coordinates.')}</p></div>`;
 $('proofdetail').innerHTML=`<div class="sectionTitle"><h2>${L('逐段动作复核','Stage verification')}</h2><span class="tag">OFFLINE · 15 Hz</span><span class="spacer"></span><button id="followcheck"></button></div>
 <div class="box"><div id="checktabs">${proofRules().map((r,i)=>'<button data-proof="'+i+'">'+pad(i+1)+' &nbsp; '+r[3]+'</button>').join('')}</div><div id="compare"></div>
 <p class="sub">${L('抬升以闭合指令受理前最近的末端 Z 为基准，取受理后 3 秒内 45 个机械臂状态的最大值。两张图用于前后复核，不一定落在 3 秒窗口内。','Lift compares the last tool Z sample before close acceptance with the maximum of 45 samples in the next 3 s. The paired frames provide visual context and can fall outside that interval.')}</p></div>
 <div class="box manualproof"><kbd>n</kbd><div><h3>${L('为什么放回后需要人工推进？','Why did the operator advance manually?')}</h3><p>${L('通用规则在 Grasp 阶段遇到闭合、Place 阶段遇到张开时推进。放回指令以 Return 开头，张开动作没有触发下一段。第 412 步松爪后 3.587 秒，操作员在第 465 步按 n 才进入抓碗。语音触发改口，按键只推进子目标。','The automatic rule pairs Grasp with closing and Place with opening. Return matches neither prefix. Opening at tick 412 did not advance the sequence. The operator pressed n at tick 465, 3.587 s later. Speech triggered the revision. The key advanced the subgoal.')}</p></div><button class="focusjump seekproof" data-t="31.8">${L('回看松爪','Review release')} ↗</button></div>`;
 $('followcheck').onclick=()=>{followRule=!followRule;updateProof(time(),true)};
 $('checktabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;activeRule=+b.dataset.proof;followRule=false;updateProof(time(),true)};
}
function updateProof(t,force=false){
 const p=proof,frac=Math.max(0,Math.min(1,(t-p.clip.end)/(p.clip.turn-p.clip.end)));
 $('barfill').style.width=100*frac+'%';
 if(followRule)activeRule=ruleAt(t);
 const key=[en,activeRule,followRule,t>=p.clip.invalidate,t>=p.clip.end,t>=p.clip.received,t>=p.clip.turn,t>=p.clip.sent].join('|');
 if(!force&&prevProof===key)return;prevProof=key;
 const tag=$('cutline');tag.hidden=t<p.clip.invalidate;tag.textContent=L('#17 已发 4 步 · 清空 12 步 ↘','#17 · 4 sent · 12 cleared ↘');
 document.querySelectorAll('.instant').forEach(b=>b.classList.toggle('passed',+b.dataset.t<=t));
 $('followcheck').textContent=followRule?L('● 跟随播放','● Following playback'):L('恢复跟随','Follow playback');
 const [a,b,n,title,rule,num,desc,l,r]=proofRules()[activeRule];
 document.querySelectorAll('[data-proof]').forEach((b,i)=>b.classList.toggle('selected',i===activeRule));
 $('compare').innerHTML=frame(a,l,n)+frame(b,r,n)+'<div class="exmeasure"><div class="brow">'+rule+'</div><h3 class="'+(activeRule==1?'warn':'')+'">'+num+'</h3><p>'+desc+'</p></div>';
}
