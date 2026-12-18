// Times are relative to the exported clip. Grasp/release use gripper event timestamps.
function createFeaturedGallery(root,{compare=false,navStyle="labels"}={}) {
  const direct = [
    ['apple_bowl','Apple into bowl','the apple in the bowl',36.5,0.72,2.94,7,19.70,28.30,32.97],
    ['orange_bowl','Orange into bowl','the orange in the bowl',67.25,0.75,3.17,16,44.16,61.03,63.95],
    ['orange_plate','Orange onto plate','the orange on the plate',44,0.72,3.66,8,17.94,37.21,40.44],
    ['bowl_plate','Bowl onto plate','the bowl on the plate',30.25,0.76,3.55,7,12.97,21.50,26.78],
    ['cup_tray','Cup onto tray','the cup on the tray',35,0.72,3.00,7,13.52,28.18,31.52],
    ['cup_drawer','Cup into drawer','the cup in the drawer',54.30,0.73,3.21,10,32.02,44.42,50.8]
  ].map(([id,title,phrase,duration,user,reply,approach,close,release,done])=>{
    const result=phrase.replace(/^the /,'The ').replace(/ (in|on) the /,' is $1 the ');
    const cues=[[user,'You','Put '+phrase+'.'],[reply,'SHINE',"Okay, I'll put "+phrase+'.'],[done,'SHINE','Done. '+result+'.']];
    const steps=[[0,'Command'],[approach,id==='cup_drawer'?'Open drawer':'Approach'],[close,'Grasp'],[release,'Release'],[done,'Done']];

    const [obj]=id.split('_');
    const grab='Grasp the '+obj+'.';
    const drop='Place '+phrase+'.';
    const points=id==='cup_drawer'?[[approach,'Open the drawer.',0],[24,grab,2],[close,drop,1]]:[[reply,grab,0],[close,drop,1]];
    return {id,title,duration,cues,steps,points,base:'videos/act/'+id};
  });
  function recorded(id,title,change){
    const {ev,dur}=recordings[id];
    const cues=ev.filter(([,who])=>who==='u'||who==='s').map(([t,who,text])=>[t,who==='u'?'You':'SHINE',text]);
    const points=ev.filter(([,who])=>who==='g').map(([t,,text],i)=>[t,text,i]);
    const end=ev.at(-1);
    const steps=[[0,'Original goal'],[cues[2][0],'Voice switch'],[points.find(([t])=>t>cues[2][0])[0],'New action'],[end[0],'Result']];
    return {id,title,duration:dur,cues,steps,points,change,base:'videos/featured/'+id,result:end[2]};
  }
  const answerCases = [
    {"id":"A8","title":"What are you holding?","short":"Live Q&A","duration":68.64,"cues":[[1.0,"You","Put the orange in the bowl."],[2.98,"SHINE","Okay, I'll put the orange in the bowl."],[18.98,"You","What are you doing now?"],[20.65,"SHINE","I'm putting the orange in the bowl."],[40.66,"You","What are you holding?"],[42.6,"SHINE","Let me take a look."],[44.03,"SHINE","I'm holding an orange."],[54.18,"You","What is in the bowl?"],[56.23,"SHINE","Let me take a look."],[57.55,"SHINE","The orange is in the bowl."],[66.24,"SHINE","Done. The orange is in the bowl."]],"steps":[[0,"Command"],[18.98,"Task"],[40.66,"Object"],[54.18,"Scene"],[66.24,"Done"]],"points":[[3,"Grasp the orange.",0],[28.11,"Place the orange in the bowl.",1]],"base":"videos/answer/A8"},
    {"id":"A7","title":"Don’t stop","short":"Remarks","duration":52.82,"cues":[[1.0,"You","Put the orange in the bowl."],[3.01,"SHINE","Okay, I'll put the orange in the bowl."],[15.79,"You","Thanks."],[16.55,"SHINE","You're welcome."],[19.54,"You","Don't stop."],[20.44,"SHINE","The task is still running, with no pause or cancellation."],[33.07,"You","Where is the orange going?"],[34.68,"SHINE","Into the bowl."],[37.23,"You","Quiet, please."],[50.42,"SHINE","Done. The orange is in the bowl."]],"steps":[[0,"Command"],[15.79,"Thanks"],[19.54,"Continue"],[33.07,"Question"],[50.42,"Done"]],"points":[[3,"Grasp the orange.",0],[26.02,"Place the orange in the bowl.",1]],"base":"videos/answer/A7"},
    {"id":"A1","title":"Cup onto tray","short":"Cup to tray","duration":40.01,"cues":[[1.0,"You","Put the cup on the tray."],[2.94,"SHINE","Okay, I'll put the cup on the tray."],[37.61,"SHINE","Done. The cup is on the tray."]],"steps":[[0,"Command"],[2.94,"Reply"],[18.83,"Grasp"],[32.83,"Release"],[37.61,"Done"]],"points":[[2.94,"Grasp the cup.",0],[18.83,"Place the cup on the tray.",1]],"base":"videos/answer/A1"},
    {"id":"A2","title":"Pause and resume","short":"Pause","duration":84.49,"cues":[[1.0,"You","Put the orange in the bowl."],[2.69,"SHINE","Okay, I'll put the orange in the bowl."],[18.71,"You","Stop."],[19.65,"SHINE","The arm is paused at its current position."],[24.47,"You","Resume the same task."],[26.24,"SHINE","The current task has resumed toward its original goal."],[58.09,"You","Please stop."],[59.38,"SHINE","The arm is paused at its current position."],[62.48,"You","Continue."],[63.43,"SHINE","The current task has resumed toward its original goal."],[66.89,"You","Stop."],[67.69,"SHINE","The arm is paused at its current position."],[70.72,"You","Resume."],[71.76,"SHINE","The current task has resumed toward its original goal."],[82.1,"SHINE","Done. The orange is in the bowl."]],"steps":[[0,"Command"],[18.71,"Pause"],[24.47,"Resume"],[58.09,"Pause again"],[82.1,"Done"]],"points":[[2.69,"Grasp the orange.",0],[40.76,"Place the orange in the bowl.",1]],"base":"videos/answer/A2"},
    {"id":"A5","title":"On the plate","short":"Clarify","duration":55.79,"cues":[[1.0,"You","On the plate."],[2.33,"SHINE","Okay, I'll put the orange on the plate."],[53.39,"SHINE","Done. The orange is on the plate."]],"steps":[[0,"Request"],[2.33,"Reply"],[36.46,"Grasp"],[48.13,"Release"],[53.39,"Done"]],"points":[[2.33,"Grasp the orange.",0],[36.46,"Place the orange on the plate.",1]],"base":"videos/answer/A5"},
    {"id":"A6","title":"Cup after orange","short":"Queue","duration":84.43,"cues":[[1.0,"You","Put the orange in the bowl."],[3.04,"SHINE","Okay, I'll put the orange in the bowl."],[13.56,"You","When you are done, put the cup on the tray."],[16.35,"SHINE","Queued."],[58.25,"SHINE","Okay, now I'll put the cup on the tray."],[82.04,"SHINE","Done. The cup is on the tray."]],"steps":[[0,"Command"],[13.56,"Queue"],[58.25,"Next task"],[67.54,"Grasp cup"],[82.04,"Done"]],"points":[[3.05,"Grasp the orange.",0],[16.13,"Place the orange in the bowl.",1],[58.25,"Grasp the cup.",2],[67.54,"Place the cup on the tray.",3]],"base":"videos/answer/A6"},
    {"id":"A9","title":"Revise after a pause","short":"Retry","duration":81.57,"cues":[[1.0,"You","Put the orange in the bowl."],[3.01,"SHINE","Okay, I'll put the orange in the bowl."],[37.77,"You","Puzzle."],[38.85,"SHINE","I couldn't confirm that action. Please check the robot status."],[40.55,"You","Stop."],[41.29,"SHINE","The arm is paused at its current position."],[47.52,"You","Put it on the plate inside."],[50.68,"SHINE","I couldn't confirm that action. Please check the robot status."],[59.45,"You","Dad."],[62.95,"SHINE","Sorry, could you say that again?"],[66.49,"You","On the plate."],[68.83,"SHINE","Sorry, could you say that again?"],[71.78,"You","Put it on the plate."],[73.65,"SHINE","Okay, I'll put the orange on the plate."],[79.17,"SHINE","Done. The orange is on the plate."]],"steps":[[0,"Command"],[40.55,"Stop"],[47.52,"Retry"],[71.78,"Revise"],[79.17,"Done"]],"points":[[3,"Grasp the orange.",0],[27.9,"Place the orange in the bowl.",1],[73.64,"Place the orange on the plate.",2]],"base":"videos/answer/A9"},
    {"id":"A10","title":"When speech is misheard","short":"ASR error","duration":55.52,"cues":[[1.0,"You","Put the cup on the tray."],[2.8,"SHINE","Okay, I'll put the cup on the tray."],[22.66,"You","What is on the tree now?"],[24.7,"SHINE","Let me take a look."],[26.28,"SHINE","There is no tree visible in the images."],[41.7,"You","What is on the tree now?"],[43.7,"SHINE","Let me take a look."],[44.92,"SHINE","There is no tree visible in the images."],[53.12,"SHINE","Done. The cup is on the tray."]],"steps":[[0,"Command"],[17.94,"Grasp"],[22.66,"Question"],[41.7,"Repeat"],[53.12,"Done"]],"points":[[2.8,"Grasp the cup.",0],[17.94,"Place the cup on the tray.",1]],"base":"videos/answer/A10"}
  ];
  const collections=[direct,[
    recorded('E1','Bowl instead of orange','Put the <del>orange</del> <ins>bowl</ins> on the plate.'),
    recorded('E2','Bowl instead of plate','Move the orange <del>onto the plate</del> <ins>into the bowl</ins>.'),
    recorded('VS1','Leave the orange','<del>Orange in bowl</del> <ins>Cup on tray</ins>'),
    recorded('VS2','Keep holding the orange','Move the orange <del>into the bowl</del> <ins>onto the plate</ins>.'),
    recorded('VS3','Keep the bowl in place','Keep the bowl on the plate. <ins>Add the orange.</ins>'),
    recorded('VS4','Return the orange first','<del>Orange in bowl</del> <ins>Return orange, then cup to tray</ins>'),
    recorded('VS5','Close the drawer first','<del>Cup in drawer</del> <ins>Close drawer, then cup on tray</ins>.'),
    recorded('VS6','Cup first, then orange','<del>Orange in bowl</del> <ins>Cup on tray, then orange on plate</ins>')
  ],answerCases];
  const shortNames=[
    ['Apple → Bowl','Orange → Bowl','Orange → Plate','Bowl → Plate','Cup → Tray','Cup → Drawer'],
    ['Swap object','Swap target','Leave orange','Keep grip','Keep bowl','Put back','Close first','Cup first']
  ];
  shortNames.forEach((labels,g)=>labels.forEach((label,i)=>collections[g][i].short=label));
  const groups=document.createElement('div');
  groups.className='tabs groups';
  root.append(groups);
  let tasks,group=-1,point=-1,spoken=-1;
  const remembered=[0,0,0];
  const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
  const icons={
    play:'<path fill="currentColor" stroke="none" d="M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z"/>',
    pause:'<path stroke-width="4" d="M7 5v14M17 5v14"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q8 8 0 16"/>',
    mute:'<path d="M3 9h4l5-5v16l-5-5H3zM17 9l6 6m-6 0 6-6"/>',
    expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    check:'<path d="m5 12 5 5 9-10"/>',
    cam:'<rect x="2" y="6" width="14" height="12" rx="3"/><path d="m16 10 6-3v10l-6-3z"/>',
    compare:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M12 3v18"/>'
  };
  const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
  const human=`<svg aria-hidden="true" viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="24" fill="#ece4ff"/><path fill="#382458" d="M10 35C13 28 6 9 24 8c16-1 14 16 15 26l-5 6H14z"/>
    <path fill="#8453d6" d="M6 40q15-15 36 0a24 24 0 0 1-36 0"/><path d="M20 28v6q4 5 8 0v-6" fill="#f0a781"/>
    <path fill="#ffd3af" d="M14 20q7-2 12-7 2 5 9 7v3c0 14-20 14-21 0Z"/><g fill="#3b2653"><circle cx="20" cy="22" r="1.3"/><circle cx="29" cy="22" r="1.3"/></g>
    <path d="M22 27q2.5 2 5 0" fill="none" stroke="#a6515a" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const robot=`<svg aria-hidden="true" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#d7f3ed"/>
    <path d="M24 10v5" stroke="#117c7b" stroke-width="2"/><circle cx="24" cy="9" r="2.5" fill="#0a9c90"/>
    <rect x="6" y="21" width="36" height="10" rx="4" fill="#34bbae"/><rect x="9" y="14" width="30" height="24" rx="9" fill="#fff" stroke="#329b99" stroke-width="1.5"/>
    <rect x="12.5" y="18.5" width="23" height="14" rx="6" fill="#242143"/>
    <g stroke="#8ff2df" stroke-width="2.8" stroke-linecap="round"><path d="M19 24v3M29 24v3"/></g><path d="M37 5q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7" fill="#8255dc"/></svg>`;
  const panel=document.createElement('div');
  panel.className='act';

  root.append(panel);
  panel.innerHTML=`
    <div class="act-layout">
      <div class="act-left">
        <div class="act-player">
          <div class="act-film">
            <video playsinline preload="metadata" class="act-main"></video>
            <button type="button" class="act-start" aria-label="Play demo">${icon('play')}</button>
          </div>
          <div class="wave-slot" data-view="audio"></div>
          <div class="act-controls">
            <button class="act-toggle" aria-label="Play">${icon('play')}</button>
            <time>00:00</time>
            <span class="time-slash">/</span><time class="act-length"></time>
            <span class="wave-hint">Click or drag the waveform to seek</span>
            <button class="act-audio" aria-label="Mute">${icon('sound')}</button>
            <select aria-label="Playback speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>
            <button class="act-full" aria-label="Toggle fullscreen">${icon('expand')}</button>
          </div>
        </div>
        <div class="act-steps" role="group" aria-label="Jump to a step"></div>
        <div class="act-help"><span>Choose a step to replay it.</span><label><input type="checkbox">Pause at each step</label></div>
      </div>
      <aside class="act-right">
        <div class="act-heading"><h3></h3><span></span></div>
        <div class="change" hidden></div>
        <div class="act-dialogue"></div>
        <div class="act-inspect">
          <div class="act-modes"><button aria-pressed="true" class="focus-mode">Subgoal</button><button aria-pressed="false">${icon('compare')}Before &amp; after</button><button aria-pressed="false">${icon('cam')}Robot views</button></div>
          <div class="focus-point">
            <button class="focus-frame" aria-label="Enlarge annotated Sony frame"></button>
            <div class="focus-copy">
              <div class="focus-top"><span></span><button aria-label="Previous target">‹</button><button aria-label="Next target">›</button></div>
              <button class="focus-jump"></button>
              <button class="focus-coord"></button>
            </div>
          </div>
          <div class="act-pair" hidden><button aria-label="Go to the initial scene"><img alt="Initial scene"><span>Before</span></button><i>${icon('arrow')}</i><button aria-label="Go to the final scene"><img alt="Final scene"><span>After</span></button></div>
          <div class="act-aux" hidden><video data-aux muted playsinline preload="auto" aria-label="Scene camera"></video><video data-aux muted playsinline preload="auto" aria-label="Wrist camera"></video><span>Scene</span><span>Wrist</span></div>
        </div>
      </aside>
    </div>
    <div class="case-nav"></div>
    <dialog aria-label="Annotated Sony frame"><div class="focus-detail"></div><button class="focus-close" aria-label="Close">×</button></dialog>`;
  const $=s=>panel.querySelector(s), all=s=>[...panel.querySelectorAll(s)];
  const main=$('.act-main'), cameras=all('.act-aux video'), waveSlot=$('.wave-slot'), pauseSteps=$('.act-help input');
  let waveInput, task, phase=-1, selected=-1, raf, useViews=false, pendingStep=null;
  const elapsed=$('time'), startButton=$('.act-start');

  function pauseViews(){cameras.forEach(cam=>cam.pause())}
  function syncViews(force=false){
    if(!useViews)return;
    cameras.forEach((aux,n)=>{
      if(group===0&&n===1)return;
      if(!aux.hasAttribute('src'))aux.src=group===0?task.base+'-views.mp4':
        group===2?task.base+(n?'-wrist':'-main')+'.mp4':'videos/'+task.id+(n?'-wrist':'')+'.mp4';
      if(aux.readyState>=1 && (force||Math.abs(aux.currentTime-main.currentTime)>.14))aux.currentTime=main.currentTime;
      aux.playbackRate=main.playbackRate;
      if(main.paused||main.seeking||main.readyState<3)aux.pause();
      else if(aux.paused&&!aux.ended)aux.play().catch(()=>{});
    });
  }
  cameras.forEach(cam=>cam.onloadedmetadata=()=>syncViews(true));
  function jump(t,play=true){
    pendingStep=null;
    if(!play)main.pause();
    main.currentTime=t;
    if(play)main.play().catch(()=>{if(main.error)main.controls=true});
    draw();
  }
  function toggle(){
    if(!main.paused){main.pause();return}
    if(main.ended)jump(0);
    else main.play().catch(()=>{main.controls=true});
  }
  function draw(){
    const t=main.currentTime;
    const i=task.steps.findLastIndex(([s])=>t>=s);
    if(i!==phase){
      const stop=pauseSteps.checked&&phase>=0&&i===phase+1&&!main.paused&&!main.seeking&&pendingStep===null&&t-task.steps[i][0]<.25;
      phase=i;
      all('.act-steps button').forEach((b,k)=>b.setAttribute('aria-current',i===k));
      if(task.change){
        $('.change').classList.toggle('revised',i>0);
        $('.change').innerHTML=i===0?task.cues[0][2]:i===3?task.result:task.change;
      }
      if(stop)main.pause();
    }
    if(useViews) $('.act-aux').classList.toggle('held',group===2&&task.id!=='A10'&&t>=task.duration-2.4);
    drawPoint(t);
    const ci=task.cues.findLastIndex(([s])=>t>=s);
    if(ci!==spoken){
      spoken=ci;
      const box=$('.act-dialogue');
      const line=box.children[Math.max(0,ci)];
      if(line && box.scrollHeight>box.clientHeight){
        box.scrollTop=line.offsetTop-(box.clientHeight-line.offsetHeight)/2;
      }
    }
    all('.act-line').forEach((b,k)=>b.classList.toggle('speaking',ci===k&&t<task.cues[k][0]+Math.max(2.2,task.cues[k][2].length/14)));
    startButton.hidden=!main.paused||t>.05&&!main.ended;
    if(elapsed.textContent!==clock(t)){
      elapsed.textContent=clock(t);
      waveInput?.setAttribute('aria-valuetext',clock(t)+' of '+clock(task.duration));
    }
    if(waveInput){
      waveInput.value=t;
      waveInput.parentElement.style.setProperty('--played',Math.min(100,t*100/task.duration)+'%');
    }
  }
  function loop(){
    draw();
    if(!main.paused)raf=requestAnimationFrame(loop);
  }
  function reflect(){
    const paused=main.paused;
    $('.act-toggle').innerHTML=icon(paused?'play':'pause');
    $('.act-toggle').setAttribute('aria-label',paused?'Play':'Pause');
    cancelAnimationFrame(raf);
    if(!paused)loop();else draw();
    syncViews(true);
  }
  main.onplay=main.onpause=reflect;
  main.onended=reflect;
  main.onseeked=()=>{draw();pendingStep=null;syncViews(true)};
  main.onseeking=()=>{pendingStep=true;pauseViews()};
  main.ontimeupdate=()=>syncViews();
  main.onwaiting=pauseViews;
  main.onplaying=()=>syncViews(true);
  $('.act-start').onclick=$('.act-toggle').onclick=main.onclick=toggle;
  $('.act-audio').onclick=()=>{
    main.muted=!main.muted;
    $('.act-audio').innerHTML=icon(main.muted?'mute':'sound');
    $('.act-audio').setAttribute('aria-label',main.muted?'Unmute':'Mute');
  };
  $('.act-controls select').onchange=e=>{main.playbackRate=main.defaultPlaybackRate=Number(e.target.value);syncViews()};
  $('.act-full').onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen();
    else if($('.act-player').requestFullscreen)$('.act-player').requestFullscreen();
    else main.webkitEnterFullscreen?.();
  };
  all('.act-modes button').forEach((b,i)=>b.onclick=()=>{
    useViews=i===2;
    all('.act-modes button').forEach((el,k)=>el.setAttribute('aria-pressed',k===i));
    $('.focus-point').hidden=i!==0;
    $('.act-pair').hidden=i!==1;
    $('.act-aux').hidden=!useViews;
    if(useViews){syncViews(true);draw()}else pauseViews();
  });
  all('.act-pair button').forEach((b,i)=>b.onclick=()=>jump(i?task.duration-(group ? .22 : 1):0,false));
  const modal=$('dialog');
  let status='';
  function drawPoint(t){
    const n=Math.max(0,task.points.findLastIndex(([s])=>t+.001>=s));
    const state=t<task.points[0][0]?'Next':task.change&&phase===1?'Prior':phase===task.steps.length-1?'Last':'';
    if(point===n&&state===status)return;
    point=n;status=state;
    const [at,label,index]=task.points[n];
    const [x,y,frame,name]=sonyTargets[task.id][index];
    const width=1280,height=width*9/16;
    const html='<img width="'+width+'" height="'+height+'" alt="'+name+' · Sony '+frame.toFixed(2)+' s" src="videos/targets/'+task.id+index+'.jpg">'+
      '<i class="reticle" data-pos="('+x+', '+y+') px" style="left:'+100*x/width+'%;top:'+100*y/height+'%"></i>';
    $('.focus-frame').innerHTML=html+icon('expand');
    $('.focus-top span').textContent=(state?state+' ':'')+(n+1)+' / '+task.points.length+' · '+clock(at);
    all('.focus-top button').forEach((b,k)=>{
      const next=task.points[n+(k?1:-1)];
      b.disabled=!next;b.onclick=next?()=>jump(next[0],!main.paused):null;
    });
    $('.focus-jump').textContent=label;
    $('.focus-jump').onclick=()=>jump(at);
    const coords='('+x+', '+y+') px';
    $('.focus-coord').textContent=name+'  '+coords;
    $('.focus-frame').onclick=$('.focus-coord').onclick=()=>{
      main.pause();
      $('.focus-detail').innerHTML='<div>'+html+'</div><strong>'+label+'</strong><p>'+name+' · '+coords+' · Sony '+width+' × '+height+' · '+frame.toFixed(2)+' s</p><p>Offline reference point, measured from the top-left corner. The frame time may differ from the action time to keep the target visible.</p>';
      modal.showModal();
    };
  }
  $('.focus-close').onclick=()=>modal.close();
  modal.onclick=e=>{if(e.target===modal)modal.close()};
  let nav;
  function load(i){
    if(selected===i)return;
    main.pause();pauseViews();
    selected=remembered[group]=i;
    task=tasks[i];phase=point=spoken=-1;pendingStep=null;
    cameras.forEach((cam,n)=>{cam.hidden=!group&&n===1;cam.removeAttribute('src');cam.load()});
    main.poster=task.base+'.jpg';main.src=task.base+'.mp4';
    main.setAttribute('aria-label',task.title+' · Sony camera');
    main.load();
    $('.act-length').textContent=clock(Math.round(task.duration));
    $('.act-heading h3').textContent=task.title;
    $('.act-heading span').textContent='0'+(i+1)+' / 0'+tasks.length;
    $('.change').hidden=!task.change;
    $('.focus-mode').textContent=task.change?'Subgoal':'Action';
    $('.act-aux').classList.remove('held');
    $('.act-dialogue').replaceChildren();
    task.cues.forEach(([t,who,text],n)=>{
      const b=document.createElement('button');
      const person=who==='You',revision=task.change&&n===2;
      if(person&&(task.id==='A9'||task.id==='A10'))who='You · ASR transcript';
      b.className='act-line '+(person?'person':'bot')+(revision?' revision':'');
      b.innerHTML='<span class="portrait">'+(person?human:robot)+'</span><span class="act-bubble"><span class="speaker">'+who+(revision?' · Revision':'')+' <time>'+clock(t)+'</time></span>'+text+'</span>';
      b.onclick=()=>jump(Math.max(0,t-.12));
      $('.act-dialogue').append(b);
    });
    $('.act-dialogue').scrollTop=0;
    all('.act-pair img').forEach((img,n)=>img.src=(group?'videos/targets/'+task.id:task.base)+(n?'-after':'-before')+'.jpg');
    const steps=$('.act-steps');
    steps.replaceChildren();steps.style.setProperty('--total',task.steps.length);
    waveSlot.replaceChildren();
    task.steps.forEach(([t,label],n)=>{
      const b=document.createElement('button');
      b.innerHTML='<i>'+String(n+1).padStart(2,'0')+'</i><span>'+label+'</span><time>'+clock(t)+'</time>';
      b.onclick=()=>jump(t);
      steps.append(b);
    });
    waveSlot.hidden=compare;
    if(!compare){
      steps.dataset.view='audio';
      waveInput=mountWave(waveSlot,task,t=>jump(t,!main.paused));
      waveInput.setAttribute('aria-valuetext','00:00 of '+clock(task.duration));
    }

    reflect();
    root.dispatchEvent(new CustomEvent('taskchange',{detail:task}));
  }
  function choose(k){
    if(k===group)return;
    group=k;tasks=collections[k];selected=-1;
    panel.dataset.kind=['act','switch','answer'][k];
    [...groups.children].forEach((b,n)=>b.setAttribute('aria-pressed',k===n));
    buildNav();
    $('.focus-mode').click();
    load(remembered[k]);
  }
  ['Talk-to-Act','Talk-to-Switch','Talk-to-Answer'].forEach((name,k)=>{
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>choose(k);groups.append(b);
  });
  function buildNav(){
    nav?.destroy();
    nav=mountCaseNav($('.case-nav'),tasks,navStyle,i=>{
      load(i);
      if(matchMedia('(max-width:850px)').matches)panel.scrollIntoView({block:'start'});
    },remembered[group]);
  }
  if(typeof enhanceDemoTabs==='function')enhanceDemoTabs(groups);
  choose(0);
  return {setNav(style){navStyle=style;buildNav()},collections,seek:t=>jump(t,!main.paused)};
}

// Shared by the gallery and the standalone interaction comparison.
function mountCaseNav(host,items,style,choose,initial=0){
  const pad=n=>String(n).padStart(2,'0');
  const arrow='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="m8 5 5 5-5 5"/></svg>';
  host.className='case-nav';
  host.dataset.style=style;
  host.innerHTML=`<span class="nav-label"></span><button class="case-prev" aria-label="Previous task">${arrow}</button>
    <div class="act-cases" role="group" aria-label="Choose a task"><i class="task-slider"></i></div>
    <select class="nav-options" aria-label="Choose a task"></select>
    <button class="case-next" aria-label="Next task">${arrow}</button>
    <details class="case-note"><summary aria-label="About these recordings" title="About these recordings">i</summary><div>Click a line to replay it or drag the waveform to seek. Markers are offline annotations on Sony frames. Camera timing is approximate. The last camera frame stays visible if a recording ends before the spoken reply.</div></details>`;
  const find=s=>host.querySelector(s);
  const rail=find('.act-cases'),slider=find('.task-slider'),menu=find('select'),info=find('details');
  let position=initial;
  const buttons=items.map((item,i)=>{
    const b=document.createElement('button');
    b.title=item.title;b.setAttribute('aria-label',item.title);
    b.textContent=style==='numbers'?pad(i+1):item.short;
    b.onclick=()=>pick(i);
    b.onkeydown=e=>{
      const d={ArrowLeft:-1,ArrowRight:1,Home:-i,End:items.length-1-i}[e.key];
      if(d===undefined)return;
      e.preventDefault();
      const next=buttons[(i+d+items.length)%items.length];next.focus({preventScroll:true});next.click();
    };
    rail.append(b);
    menu.add(new Option(pad(i+1)+'   '+item.title,i));
    return b;
  });
  function place(animate=false){
    const b=buttons[position];
    if(!b||!rail.clientWidth)return;
    slider.style.width=b.offsetWidth+'px';
    slider.style.height=b.offsetHeight+'px';
    slider.style.transform='translate('+b.offsetLeft+'px,'+b.offsetTop+'px)';
    rail.scrollTo({left:b.offsetLeft+(b.offsetWidth-rail.clientWidth)/2,behavior:animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
  }
  function show(i,animate=true){
    position=i;
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
    menu.selectedIndex=i;
    find('.nav-label').textContent=style==='menu'?pad(i+1)+' / '+pad(items.length):items[i].title;
    place(animate);
  }
  function pick(i){
    info.open=false;
    show(i);choose(i);
  }
  menu.onchange=()=>pick(menu.selectedIndex);
  find('.case-prev').onclick=()=>pick((position+items.length-1)%items.length);
  find('.case-next').onclick=()=>pick((position+1)%items.length);
  info.onkeydown=e=>{if(e.key==='Escape'){info.open=false;info.querySelector('summary').focus()}};
  info.onfocusout=()=>requestAnimationFrame(()=>{if(!info.contains(document.activeElement))info.open=false});
  const observer=new ResizeObserver(()=>place());
  observer.observe(rail);show(initial,false);
  return {show,destroy:()=>observer.disconnect()};
}
