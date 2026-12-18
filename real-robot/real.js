// The switch comparisons use independently recorded camera excerpts.
// The single-camera cuts use the corresponding SHINE session audio.
function setupRobotGallery({cases, clock, roles, collections}) {
  const root=document.querySelector('#real-robot');
  const find=s=>root.querySelector(s);
  const ids=['VS1','VS2','VS3','VS4','VS5','VS6'];
  const groups=[
    ['Base tasks',['orange_bowl','orange_plate','cup_tray','cup_drawer','bowl_plate']],
    ['Switch',ids],
    ['Audio',['A1','A2','VS2','VS4','clarify','A6','A7','A8']]
  ];
  const audioLabels=['Spoken execution','Pause & resume','In-hand revision','Restoration revision',
    'Clarify & confirm','Deferred execution','Non-command speech','Concurrent QA'];
  const baseLabels=['Orange → Bowl','Orange → Plate','Cup → Tray','Cup → Drawer','Bowl → Plate'];
  const variations=[
    {},
    {VS2:[['VS2','Orange → Plate'],['E2','Orange → Bowl']],VS4:[['VS4','Cup → Tray'],['E1','Bowl → Plate']]},
    {VS2:[['VS2','In-hand revision'],['A9','Revision after pause']],clarify:[['clarify','Clarify the object'],['A5','Plate confirmation']],
     A8:[['A8','Concurrent QA'],['A10','ASR error']]}
  ];

  // Reuse the timed speech and action cues from the same takes in Featured demos.
  const clips={};
  for(const item of [...collections[0],...collections[2]]) {
    const ev=item.cues.map(([t,speaker,text])=>[t,speaker==='You'?'u':'s',text]);
    for (const [time,text] of item.points) {
      const speech=ev.find(([t])=>Math.abs(t-time)<.1);
      const t=speech?time+Math.max(3,speech[2].length/13):time;
      if(!ev.some(([at])=>at>time+.1 && at<=t))ev.push([t,'g',text]);
    }
    ev.sort((a,b)=>a[0]-b[0]);
    clips[item.id]={ev,dur:item.duration,title:item.title};
  }
  // The A5 panel log drops the first two words of the audible request.
  clips.A5.ev[0][2]='Put it on the plate.';
  clips.clarify={dur:14.2,title:'Clarify the object',ev:recordings.overview.ev
    .filter(([t])=>t>=50 && t<63).map(([t,who,line])=>[t-49.5,who,line])};
  for (const id of [...ids,'E1','E2']) {
    const source=recordings[id];
    // The new Sony cuts retain the release after the spoken track ends.
    const dur=source.dur+(id==='VS2'?14:3);
    const ev=source.ev.map(([t,who,text])=>[who==='r'?dur-2:t,who,text]);
    clips[id]={ev,dur,title:cases[id][0]};
  }
  // Durations in seconds, task descriptions and visible outcomes of these clips.
  const pairs={
    VS1:[36,25,'Leave the orange in place and put the cup on the tray.',false,'The cup stays off the tray.'],
    VS2:[21,27,'Keep holding the orange and put it on the plate.',true,'The orange reaches the plate.'],
    VS3:[50,38,'Put the orange in the bowl. Keep the bowl on the plate.',false,'The orange stays on the tray.'],
    VS4:[35,39,'Return the orange, then put the cup on the tray.',false,'The cup stays off the tray.'],
    VS5:[35,49,'Close the drawer, then put the cup on the tray.',false,'The drawer stays open.'],
    VS6:[31,53,'Put the cup on the tray first, then the orange on the plate.',false,'Neither placement is completed.'],
    E1:[28,38,'Return the orange, then put the bowl on the plate.',false,'The bowl stays off the plate.'],
    E2:[24,18,'Keep holding the orange and put it in the bowl.',false,'Stalls over the bowl without releasing.']
  };
  const drawings={
    play:'M7 4l13 8-13 8Z', pause:'M6 4h4v16H6zM14 4h4v16h-4z',
    restart:'M3 4v6h6M3.6 10a8.5 8.5 0 1 1 1.3 7',
    expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
    audio:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
    muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
    target:'M20.5 10a9 9 0 1 1-7-7M16.5 11a5 5 0 1 1-5-4M12 12l9-9m-4 0v4h4',
    instruction:'M8 5H5v16h14V5h-3M8 3h8v4H8zM8.5 14l2.4 2.5 5-5.5',
    yes:'M5 12l5 5 9-10', no:'M6 6l12 12M6 18 18 6', unknown:'M8 9a4 4 0 1 1 6 3.5Q12 13 12 15m0 3v.1',
    change:'M3 5v7a3 3 0 0 0 3 3h14m-5-5 5 5-5 5',
    pair:'M3 5h18v14H3zM12 5v14', camera:'M3 6h12v12H3zM15 10l6-3v10l-6-3'
  };
  function icon(key) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" class="rr-'+key+'-icon"><path d="'+drawings[key]+'"/></svg>';
  }
  function action(el, name, label) {
    el.innerHTML=icon(name);
    el.title=label;
    el.setAttribute('aria-label',label);
  }
  const stage=find('#rr-stage'), cinema=find('.rr-cinema'), seek=find('.rr-controls input');
  const play=find('.rr-play'), speed=find('.rr-speed'), audio=find('.rr-audio'), mode=find('.rr-mode');
  const take=find('.rr-take'), shortcut=find('.rr-shortcut');
  const script=find('.rr-script'), log=script.querySelector('div');
  const last=groups.map(([,items])=>items[0]);
  let dispose=()=>{}, pairRate=2, soloRate=1, silent=false;
  function choices(box,labels,index,onPick) {
    box.replaceChildren();
    labels.forEach((label,i)=>{
      const button=document.createElement('button');
      button.innerHTML=label;
      button.setAttribute('aria-pressed',i===index);
      button.onclick=()=>{
        if(button.getAttribute('aria-pressed')==='true')return;
        Array.from(box.children).forEach(b=>b.setAttribute('aria-pressed',b===button));
        onPick(i);
      };
      box.append(button);
    });
  }
  function group(index) {
    const list=groups[index][1], box=find('.rr-cases');
    const labels=[baseLabels,ids.map(id=>cases[id][1]),audioLabels][index];
    box.dataset.group=['base','switch','audio'][index];
    function choose(id) {
      last[index]=id;
      const takes=variations[index][id] || [];
      take.hidden=!takes.length;
      take.replaceChildren(...takes.map(([value,name])=>new Option(name,value)));
      take.onchange=()=>load(take.value,index,index===1);
      load(id,index,index===1);
    }
    choices(box,labels.map((name,i)=>index===2?'<small>A'+(i+1)+'</small>'+name:name),list.indexOf(last[index]),i=>choose(list[i]));
    choose(last[index]);
  }
  function score(label,status) {
    const style=status===null?'unknown':status?'yes':'no';
    const word=status===null?'unconfirmed':status?'success':'failure';
    return '<span class="rr-verdict '+style+'" aria-label="'+label+' '+word+'">'+icon(label.toLowerCase())+label+'<i>'+icon(style)+'</i></span>';
  }
  function load(id,index,paired) {
    dispose();
    const pair=pairs[id], {ev,dur,title:clipTitle}=clips[id], user=ev.filter(e=>e[1]==='u');
    const key=id.replace(/^VS/,'S');
    const jumpCue=id==='A9'?71.78:id==='A2'?58.09:(user[id==='A8'||id==='A7'?2:1]?.[0]??0);
    shortcut.hidden=paired || jumpCue<7;
    shortcut.textContent=({A8:'Question',A7:'Remark',A6:'Queue',A2:'Pause',A10:'Question'}[id]||'Switch')+' · '+clock(jumpCue);
    shortcut.onclick=()=>{jump(Math.max(0,jumpCue-1.5));run()};
    const streams=[];
    let active=true, main, opening=true, round=0, lastEvent=-1;
    stage.className=paired?'rr-split':'rr-solo';
    mode.before(take);
    stage.replaceChildren();
    script.hidden=paired;
    script.open=false;
    log.replaceChildren();
    mode.hidden=index!==1;
    audio.hidden=paired;
    mode.innerHTML=paired?icon('camera')+'SHINE demo':icon('pair')+'Compare';
    mode.title=paired?'Watch the full SHINE recording with audio':'Compare with Direct π0.5';
    mode.onclick=()=>load(id,index,!paired);
    speed.value=String(paired?pairRate:soloRate);
    function add(file,poster,name,markup) {
      const pane=document.createElement('div');
      pane.className='rr-pane';
      pane.innerHTML=markup;
      const v=document.createElement('video');
      v.src=file+'.mp4';
      v.poster=poster+'.jpg';
      v.preload='none';
      v.playsInline=true;
      v.muted=paired || silent;
      v.setAttribute('aria-label',name+' · '+clipTitle);
      pane.prepend(v);
      stage.append(pane);
      streams.push(v);
      return v;
    }
    if(paired) {
      ['direct','shine'].forEach((model,i)=>{
        const file='real-robot/media/'+key+'-'+model;
        const name=i?'SHINE-π0.5':'Direct π0.5';
        const outcome=i?true:pair[3];
        const title=i?'<img alt="" src="brand/shine-mark.svg">':'';
        const verdicts=score('Target',outcome)+score('Instruction',outcome);
        add(file,file,name,'<div class="rr-label"><b>'+title+name+'</b>'+verdicts+'</div><span class="rr-finish'+(outcome===null?' rr-unsure':'')+'">'+(i?'Revised task completed.':pair[4])+'</span>');
      });
      main=streams[pair[0]>pair[1]?0:1];
      const caption=document.createElement('div');
      caption.className='rr-contract';
      caption.innerHTML='<span>'+cases[id][1]+' · Original: '+user[0][2]+'</span><strong>'+icon('change')+pair[2]+'</strong>';
      stage.append(caption);
    } else {
      const file='real-robot/media/'+id;
      const label=index===0?'Base task':index===1?cases[id][1]:audioLabels[groups[2][1].indexOf(last[2])];
      main=add(file,file,'SHINE',
        '<div class="rr-label"><b><img src="brand/shine-mark.svg" alt="">SHINE</b><span class="rr-topic">'+label+'</span></div><div class="rr-subtitle"><b></b><span></span></div>');
      if(!take.hidden)find('.rr-topic').replaceWith(take);
      // QA and the short clarification exchange have no manipulation verdict.
      if(!['A8','A10','clarify'].includes(id)) {
        const badges=document.createElement('div');
        badges.className='rr-solo-score';
        badges.innerHTML=score('Target',true)+(pair || id==='A6' ? score('Instruction',true) : '');
        main.parentElement.append(badges);
      }
      ev.forEach(([t,who,text])=>{
        const b=document.createElement('button');
        b.innerHTML='<time>'+clock(t)+'</time><strong>'+roles[who]+'</strong><span></span>';
        b.lastChild.textContent=text;
        b.onclick=()=>{jump(Math.max(0,t-.3));run()};
        log.append(b);
      });
    }
    const duration=paired?Math.max(pair[0],pair[1]):dur;
    seek.max=duration; seek.value=0;
    streams.forEach(v=>{
      v.toggleAttribute('data-aux',v!==main);
      v.playbackRate=+speed.value;
    });
    const center=document.createElement('button');
    center.className='rr-center';
    stage.append(center);
    function showPaused() {
      const end=main.ended;
      action(play,end?'restart':'play',end?'Replay':'Play');
      action(center,end?'restart':'play',end?'Replay':'Play');
      center.hidden=false;
    }
    function paint() {
      if(!active)return;
      const t=opening?0:main.currentTime;
      const length=main.duration||duration;
      seek.max=length; seek.value=t;
      seek.style.setProperty('--pct',100*t/length+'%');
      find('.rr-controls time').textContent=clock(t)+' / '+clock(length);
      if(paired) {
        stage.classList.toggle('rr-compact',t>3);
        streams.forEach((v,i)=>v.parentElement.classList.toggle('rr-done',v.ended || t>=pair[i]-.05));
        return;
      }
      main.parentElement.classList.toggle('rr-done', t>=length-1.8);
      // Keep a spoken line visible if a near-simultaneous subgoal arrives.
      let n=opening?0:ev.findLastIndex(e=>e[0]<=t);
      if(n<0)n=0;
      if(ev[n][1]==='g' && ev[n-1]?.[1]==='s' && t<ev[n-1][0]+2.8)n--;
      // Skip stale dialogue while the arm is moving.
      const subtitle=find('.rr-subtitle');
      subtitle.hidden=!opening && t-ev[n][0]>Math.max(6,ev[n][2].length/12) && ev[n][1]!=='g' && ev[n][1]!=='r';
      if(n===lastEvent)return;
      lastEvent=n;
      find('.rr-subtitle b').textContent=['A9','A10'].includes(id) && ev[n][1]==='u'?'ASR':roles[ev[n][1]];
      find('.rr-subtitle span').textContent=ev[n][2];
      log.querySelector('[aria-current]')?.removeAttribute('aria-current');
      const line=log.children[n];
      line.setAttribute('aria-current','true');
      if(script.open)log.scrollTop=line.offsetTop-(log.clientHeight-line.offsetHeight)/2;
    }
    function jump(t) {
      opening=false;
      streams.forEach((v,i)=>{v.currentTime=Math.min(t,v.duration||(paired?pair[i]:dur))});
      paint();
    }
    function sync() {
      if(!active || !paired || opening)return;
      const other=streams.find(v=>v!==main);
      const t=main.currentTime;
      if(t>=other.duration){
        if(!other.ended && other.duration-other.currentTime>.06)other.currentTime=other.duration;
        other.pause();return;
      }
      if(Math.abs(t-other.currentTime)>.18)other.currentTime=t;
      if(!main.paused && !main.seeking && main.readyState>=3 && other.paused)other.play().catch(()=>{});
    }
    function run() {
      if(opening || main.ended)jump(0);
      const request=++round;
      streams.forEach((v,i)=>{
        v.playbackRate=+speed.value;
        if(paired && v!==main && main.currentTime>=pair[i])return;
        v.play().catch(error=>{
          if(active && request===round && error.name!=='AbortError'){v.controls=true;showPaused()}
        });
      });
    }
    function toggle() {
      if(main.paused)run();
      else streams.forEach(v=>v.pause());
    }
    stage.onclick=e=>{if(!e.target.closest('select'))toggle()};
    play.onclick=toggle;
    main.onplay=()=>{center.hidden=true;action(play,'pause','Pause')};
    main.onpause=()=>{
      if(!active)return;
      streams.forEach(v=>v.pause());
      showPaused();
    };
    main.onwaiting=()=>streams.forEach(v=>{if(v!==main)v.pause()});
    main.onplaying=main.onseeked=main.ontimeupdate=()=>{paint();sync()};
    main.onended=()=>{paint();showPaused()};
    seek.oninput=()=>{jump(+seek.value);sync();if(main.paused)showPaused()};
    speed.onchange=()=>{
      if(paired)pairRate=+speed.value;else soloRate=+speed.value;
      streams.forEach(v=>v.playbackRate=+speed.value);
    };
    function sound(){action(audio,silent?'muted':'audio',silent?'Unmute':'Mute')}
    audio.onclick=()=>{silent=!silent; main.muted=silent;sound()};
    const restart=find('.rr-restart');
    action(restart,'restart','Play from start');
    restart.onclick=()=>{jump(0);run()};
    script.ontoggle=()=>{if(script.open){lastEvent=-1;paint()}};
    showPaused();sound();paint();
    dispose=()=>{
      active=false;
      streams.forEach(v=>{v.pause();v.removeAttribute('src');v.load()});
    };
  }
  const expand=find('.rr-expand');
  action(expand,'expand','Full screen');
  expand.onclick=()=>{
    if(cinema.classList.contains('rr-wide'))cinema.classList.remove('rr-wide');
    else if(document.fullscreenElement)document.exitFullscreen();
    else if(cinema.requestFullscreen)cinema.requestFullscreen().catch(()=>cinema.classList.toggle('rr-wide'));
    else cinema.classList.toggle('rr-wide');
  };
  document.addEventListener('fullscreenchange',()=>action(expand,document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Exit full screen':'Full screen'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')cinema.classList.remove('rr-wide')});
  choices(find('.rr-groups'),groups.map(([label,items])=>label+' <small>'+items.length+'</small>'),1,group);
  group(1);

  // Table 5. Each row lists Direct and SHINE for instruction, then target SR.
  const results=[[60,75,70,80],[40,85,50,85],[35,70,40,80],[10,65,20,70],[0,35,0,40],[0,30,5,40]];
  const toggle=find('.rr-toggle');
  function metric(k) {
    Array.from(toggle.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
    const macro=j=>(results.reduce((s,r)=>s+r[k*2+j],0)/results.length).toFixed(1);
    find('.rr-summary').innerHTML='<span>Macro SR</span><div>Direct π0.5 <b>'+macro(0)+'%</b></div><div>SHINE-π0.5 <b>'+macro(1)+'%</b></div>';
    find('.rr-bars').innerHTML=results.map((row,i)=>{
      const a=row[k*2],b=row[k*2+1];
      return '<div><span>'+cases[ids[i]][1]+'</span><div class="rr-range" aria-hidden="true"><i style="left:'+a+'%;width:'+(b-a)+'%"></i></div><span aria-label="Direct '+a+' percent">'+a+'%</span><b aria-label="SHINE '+b+' percent">'+b+'%</b></div>';
    }).join('');
    find('.rr-def').textContent=k?'Target SR counts episodes that reach the revised goal, regardless of additional constraints.':'Instruction SR requires both the revised goal and every stated constraint, including action order.';
  }
  Array.from(toggle.children).forEach((b,i)=>b.onclick=()=>metric(i));
  metric(0);
  // Table I2. No separate manipulation score is reported for concurrent QA.
  const spoken=[['Spoken execution',5,4],['Pause and resume',5,4],['In-hand revision',5,4,4],['Restoration revision',5,3,3],['Clarify and confirm',4,3],['Deferred execution',3,2,2],['Non-command handling',4,4],['Concurrent QA',5]];
  find('.rr-results tbody').innerHTML=spoken.map(([label,a,b,c])=>
    '<tr><th scope="row">'+label+'</th>'+[a,b,c].map(n=>n==null?'<td>—</td>':'<td><span style="--success:'+n*20+'%">'+n+'/5</span></td>').join('')+'</tr>'
  ).join('');
}
