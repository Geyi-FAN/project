(() => {
  const $ = s => document.querySelector(s);
  const clock = t => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2,'0')).join(':');
  const roles = {s:'SHINE',u:'User',g:'Subgoal',r:'Scene'};
  const cases = {
    apple:['Apple into bowl','Spoken command'],
    A1:['Cup onto tray','Spoken execution'],
    A2:['Stop and continue','Pause and resume'],
    A6:['Cup after orange','Deferred execution'],
    A7:['“Don’t stop”','Non-command handling'],
    A8:['“What are you holding?”','Concurrent QA'],
    E1:['Bowl instead of orange','Object restoration'],
    E2:['Bowl instead of plate','In-hand retargeting'],
    VS1:['Leave the orange','Direct retargeting'],
    VS2:['Keep holding the orange','In-hand retargeting'],
    VS3:['Keep the bowl on the plate','State preservation'],
    VS4:['Return the orange first','Object restoration'],
    VS5:['Close the drawer first','Fixture rollback'],
    VS6:['Cup first, then orange','Ordered composition']
  };
  // Keep captions available on file:// without network requests for text tracks.
  function captions(v,id,mode='showing'){
    const track = v.addTextTrack('captions','English','en');
    const lines = recordings[id].ev.filter(([,who])=>who==='u'||who==='s');
    lines.forEach(([t,who,x],i)=>{
      const end=Math.min(lines[i+1]?.[0] ?? recordings[id].dur, t+Math.max(2.5,x.length/14));
      if(end>t)track.addCue(new VTTCue(t,end,roles[who]+' · '+x));
    });
    track.mode=mode;
  }
  document.addEventListener('play',e=>{
    if(e.target.tagName==='VIDEO' && !e.target.hasAttribute('data-aux'))document.querySelectorAll('video:not([data-aux])').forEach(v=>{if(v!==e.target)v.pause()});
  },true);
  function jump(v,t,run=true){
    v.currentTime=t;
    if(run)v.play().catch(()=>{v.controls=true});
  }
  function buttons(root,labels,pick){
    root.replaceChildren();
    labels.forEach((label,i)=>{
      const b=document.createElement('button');
      b.innerHTML=label;
      b.onclick=()=>{
        if(b.getAttribute('aria-pressed')==='true')return;
        [...root.children].forEach(x=>x.setAttribute('aria-pressed',x===b));
        pick(i);
      };
      root.append(b);
    });
    root.firstChild.click();
  }
  function gallery(root,groups){
    root.innerHTML=`<div class="tabs groups"></div><div class="pl"><div>
      <div class="screen"></div><div class="toolbar"><div class="clipname"></div><button class="skip" hidden></button><div class="views"></div></div>
      <div class="choices"></div></div>
      <div class="transcript"><div class="tHead"><b>Transcript</b><span>Click to seek</span></div><div class="lines"></div></div></div>`;
    const find=s=>root.querySelector(s);
    const list=find('.choices');
    find('.groups').after(list);
    let video;
    const screen=find('.screen'),lines=find('.lines');
    function load(id){
      const [name,topic]=cases[id];
      const {ev}=recordings[id];
      const key=id.startsWith('VS')?id.slice(1)+' · ':id.startsWith('E')?id+' · ':'';
      find('.clipname').textContent=key+topic;
      find('.tHead b').textContent=name;
      const skip=find('.skip');
      const isSwitch=/^(VS|E)/.test(id);
      const cue=ev.filter(e=>e[1]==='u')[id==='A8'?2:1];
      skip.hidden=!cue;
      if(cue){
        const label=isSwitch?'Switch':({A8:'Question',A7:'Remark',A2:'Pause',A6:'Queue'})[id];
        skip.textContent='▶  '+label+' · '+clock(cue[0]);
        skip.setAttribute('aria-label','Jump to '+label.toLowerCase()+' at '+clock(cue[0]));
        skip.onclick=()=>jump(video,Math.max(0,cue[0]-.55));
      }
      let current=-1;
      function highlight(){
        const now=video.currentTime;
        let index=ev.findLastIndex(([t])=>now>=t);
        if(ev[index]?.[1]==='g' && ev[index-1]?.[1]==='s' && ev[index][0]-ev[index-1][0]<.1 && now<ev[index][0]+2.5)index--;
        if(index===current)return;
        current=index;
        [...lines.children].forEach((b,i)=>b.setAttribute('aria-current',i===index));
        const active=lines.children[index];
        lines.scrollTop=active?active.offsetTop-(lines.clientHeight-active.offsetHeight)/2:0;
      }
      lines.replaceChildren();
      lines.scrollTop=0;
      ev.forEach(([t,who,x])=>{
        const b=document.createElement('button');
        b.className='line '+who;
        b.innerHTML=`<time>${clock(t)}</time><span><b>${roles[who]}</b></span>`;
        b.lastChild.append(x);
        b.onclick=()=>jump(video,Math.max(0,t-.18));
        lines.append(b);
      });
      function view(i,keep){
        const old=video;
        const time=keep?old.currentTime:0, resume=keep&&!old.paused;
        const file='videos/'+id+(id==='apple'?'':['-sony','','-wrist'][i]);
        old?.pause();
        const v=document.createElement('video');
        v.controls=true;v.playsInline=true;v.preload='none';
        v.poster=file+'.jpg';v.src=file+'.mp4';
        v.setAttribute('aria-label',name+' · '+['Sony','Scene','Wrist'][i]);
        if(old){v.volume=old.volume;v.muted=old.muted;v.playbackRate=old.playbackRate}
        captions(v,id,old?.textTracks[0]?.mode ?? 'disabled');
        v.ontimeupdate=v.onseeked=()=>{if(v===video)highlight()};
        video=v;
        screen.replaceChildren(v);
        if(time || resume)jump(v,time,resume);
      }
      let switching=false;
      const views=find('.views');
      if(id==='apple'){views.replaceChildren();view(0,false)}
      else buttons(views,['Sony','Scene','Wrist'],i=>{view(i,switching);switching=true});
    }
    buttons(find('.groups'),Object.keys(groups),i=>{
      const ids=Object.values(groups)[i];
      const choices=find('.choices');
      choices.hidden=ids.length===1;
      buttons(choices,ids.map(k=>`<img loading="lazy" src="videos/${k}${k==='apple'?'':'-sony'}.jpg" alt=""><span>${cases[k][0]}<small>${clock(Math.round(recordings[k].dur))}</small></span>`),j=>load(ids[j]));
    });
  }
  const featured=createFeaturedGallery($('#featured'),{navStyle:'labels'});
  if ($('#rr-stage')) setupRobotGallery({cases, clock, roles, collections:featured.collections});
  else gallery($('#rcases'),{'Talk-to-Answer':['A8','A7'],'Talk-to-Act':['A1','apple','A6','A2'],'Talk-to-Switch':['VS1','VS2','VS3','VS4','VS5','VS6','E1','E2']});
  const sections=[...document.querySelectorAll('nav .links a[href^="#"]')];
  function activeSection(){
    const current=sections.findLast(a=>$(a.hash).getBoundingClientRect().top<150);
    sections.forEach(a=>a.classList.toggle('active',a===current));
  }
  window.addEventListener('scroll',activeSection,{passive:true});
  window.addEventListener('resize',activeSection,{passive:true});
  activeSection();
  const zoom=document.createElement('dialog');
  zoom.innerHTML='<button aria-label="Close figure">×</button><img alt="">';
  zoom.onclick=()=>zoom.close();
  document.body.append(zoom);
  const rsi=$('#rsiCase');
  if(rsi) buttons($('#rsiModes'),['Rollout','Handoff','Contact'],i=>{
    rsi.querySelector('video')?.pause();
    if(i===0){
      rsi.innerHTML=`<video aria-label="Bowl restoration and drawer placement" playsinline controls muted preload="none" src="videos/collector.mp4" poster="videos/collector.jpg"></video><div class="milestones"></div><p class="cap">Fig. C1 · A new instruction arrives while the bowl is in transit. The collector restores it, moves to the handoff pose and lets the frozen VLA place it in the top drawer.</p>`;
      const v=rsi.querySelector('video'), marks=[[64,'Switch'],[131,'Restored'],[169,'Handoff'],[331,'Placed']];
      marks.forEach(([step,title],i)=>{
        const b=document.createElement('button');
        b.textContent=step+' · '+title;
        b.onclick=()=>jump(v,step/20);
        v.ontimeupdate=()=>{const index=marks.findLastIndex(([k])=>k<=v.currentTime*20);[...rsi.querySelectorAll('button')].forEach((el,n)=>el.setAttribute('aria-current',n===index))};
        rsi.querySelector('.milestones').append(b)
      });
    } else {
      const [img,b,a,caption]=i===1?['handoff',178,33,'Fig. C2 · Both runs place the bowl on the stove. Removing the unnecessary detour reduces travel from 77.3 to 26.1 cm. The later bridge to the wine bottle remains.']:['contact',113,63,'Fig. C3 · Both runs reach the cabinet. A direct handoff avoids releasing and regrasping the bowl. Counts exclude the final stability check.'];
      rsi.innerHTML=`<figure class="figbox"><img src="fig/${img}.webp" alt="${caption}"></figure><div class="ba"><div class="bf"><small>Earlier collector</small><b>${b}</b> actions</div><div><small>After RSI</small><b>${a}</b> actions</div></div><p class="cap">${caption}</p>`;
    }
  });
  function prepareFigures(){
    document.querySelectorAll('.figbox:not([tabindex])').forEach(f=>{
      f.tabIndex=0;f.setAttribute('role','button');f.setAttribute('aria-label','Enlarge figure');
      f.onclick=()=>{
        const img=f.querySelector('img');
        zoom.querySelector('img').src=img.src;zoom.querySelector('img').alt=img.alt;zoom.showModal();
      };
      f.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f.click()}};
    });
  }
  prepareFigures();
  for(const panel of [rsi,$('#bmPanel')].filter(Boolean))new MutationObserver(prepareFigures).observe(panel,{childList:true});
})();

// The header only tracks pointer motion while visible and motion is enabled.
(() => {
  const header=document.querySelector('header');
  const title=header.querySelector('h1');
  const sky=document.createElement('div');
  sky.className='sky';sky.setAttribute('aria-hidden','true');
  sky.innerHTML='<div class="glow"></div>';
  header.prepend(sky);
  const glow=sky.firstChild;
  const points=[[3,24,17],[12,6,9],[42,11,13],[5,66,9],[96,55,17],[92,12,13],[52,65,8],[98,26,9]];
  const stars=points.map(([x,y,size],i)=>{
    const star=document.createElement('i');
    star.style.cssText=`left:${x}%;top:${y}%;width:${size}px;height:${size}px;--delay:-${i*.73}s`;
    sky.append(star);return star;
  });
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const shine=()=>{if(!reduce.matches)title.classList.add('shining')};
  title.addEventListener('animationend',()=>title.classList.remove('shining'));
  title.addEventListener('pointerenter',shine);
  document.querySelector('.logo').addEventListener('click',shine);
  shine();
  let frame=0;
  header.addEventListener('pointermove',e=>{
    if(reduce.matches||e.pointerType!=='mouse'||frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const r=sky.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      glow.style.opacity=y<r.height?'1':'0';
      glow.style.transform=`translate(${x}px,${y}px)`;
      stars.forEach((s,i)=>{
        const dx=x-r.width*points[i][0]/100,dy=y-r.height*points[i][1]/100;
        const near=Math.max(0,1-Math.hypot(dx,dy)/180);
        s.style.transform=`translate(${dx*near*.23}px,${dy*near*.23}px) scale(${1+near*.65}) rotate(${near*65}deg)`;
      });
    });
  });
  header.addEventListener('pointerleave',()=>{cancelAnimationFrame(frame);frame=0;glow.style.opacity=0;stars.forEach(s=>s.style.transform='')});
})();

(() => {
  const menu=document.querySelector('.menu');
  const close=()=>menu.setAttribute('aria-expanded','false');
  menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',e=>{if(!menu.contains(e.target))close()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){close();menu.focus()}
  });
  // Animate the SHINE mark using the recorded soundtrack, without microphone access.
  const v=document.querySelector('#overview');
  const bars=[...document.querySelectorAll('.signal i')];
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  let timer;
  function stop(){
    clearInterval(timer);
    bars.forEach(b=>b.style.transform='');
  }
  function start(){
    stop();
    if(v.paused||reduce.matches)return;
    timer=setInterval(()=>{
      const n=Math.floor(v.currentTime*10);
      bars.forEach((b,i)=>{
        const a=Math.max(0,Number(shineFilmData.level[n+i-2]||0)-4)*1.8;
        b.style.transform='scaleY('+(.16+a/10*(1-.13*Math.abs(i-2)))+')';
      });
    },100);
  }
  v.addEventListener('playing',start);
  v.addEventListener('pause',stop);
  v.addEventListener('waiting',stop);
  reduce.addEventListener('change',start);
})();
