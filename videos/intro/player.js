(() => {
  const root = document.getElementById('video');
  const find = s => root.querySelector(s);
  const movie = find('#overview'), cover = find('.cover');
  const index = find('.film-index'), list = find('.film-list'), tabs = find('#chapters');
  const wave = find('.film-wave'), bars = find('.film-bars'), slider = find('.film-wave input');
  const preview = find('.film-preview'), elapsed = find('.film-clock span');
  const {duration, chapters, level} = shineFilmData;
  const groups = [[0,'Motivation'],[3,'Talk2Switch'],[5,'SHINE'],[8,'RSI pipeline'],[10,'Results']];
  const clock = t => [Math.floor(t/60), Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
  const chapterAt = t => chapters.findLastIndex(([start]) => start <= t);
  slider.max = duration;

  function startAt(t) {
    movie.controls = true;
    cover.hidden = true;
    movie.currentTime = t;
    movie.play().catch(() => { movie.controls = true; });
  }
  function addChapter(host,t,label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = '<time></time><span></span>';
    button.firstChild.textContent = clock(t);
    button.lastChild.textContent = label;
    button.addEventListener('click', () => {
      if (index.open) {
        index.open = false;
        index.querySelector('summary').focus({preventScroll:true});
      }
      startAt(t);
    });
    host.append(button);
  }
  chapters.forEach(([t,label]) => addChapter(list,t,label));
  groups.forEach(([i,label]) => addChapter(tabs,chapters[i][0],label));
  document.addEventListener('pointerdown',e => { if (!index.contains(e.target)) index.open = false; });
  index.addEventListener('focusout',e => { if (e.relatedTarget && !index.contains(e.relatedTarget)) index.open = false; });
  index.addEventListener('keydown',e => {
    if (e.key === 'Escape') { index.open = false; index.querySelector('summary').focus(); }
  });
  index.addEventListener('toggle',()=>{
    if (index.open) {
      const active = list.querySelector('[aria-current=true]');
      list.scrollTop = active.offsetTop - list.clientHeight/2;
    }
  });

  // Draw a compact soundtrack envelope. Chapter breaks stay aligned at any width.
  function drawBars() {
    const width = bars.clientWidth;
    if (!width) return;
    const count = Math.floor(width/4), step = width/count;
    const starts = chapters.slice(1).map(([t])=>width*t/duration);
    let path = '';
    for (let i=0; i<count; i++) {
      const x=(i+.5)*step;
      if (starts.some(p=>Math.abs(p-x)<(width<600?3:5))) continue;
      const samples=level.slice(Math.floor(i*level.length/count), Math.floor((i+1)*level.length/count));
      const h=1.6 + [...samples].reduce((n,a)=>n+Number(a),0)/samples.length*1.55;
      path+='M'+x.toFixed(1)+' '+(16-h).toFixed(1)+'V'+(16+h).toFixed(1);
    }
    const svg='<svg viewBox="0 0 '+width+' 32" preserveAspectRatio="none"><path d="'+path+'" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    bars.innerHTML=svg+svg;
  }
  new ResizeObserver(drawBars).observe(bars);
  let current=-1, pointer=null;
  function render(t) {
    t=Math.min(duration, Math.max(0,t));
    const i=chapterAt(t);
    if (i!==current) {
      current=i;
      const group=groups.findLastIndex(([first])=>i>=first);
      [...tabs.children].forEach((b,n)=>b.setAttribute('aria-current',String(n===group)));
      [...list.children].forEach((b,n)=>b.setAttribute('aria-current',String(n===i)));
    }
    elapsed.textContent=clock(t);
    slider.value=t;
    slider.setAttribute('aria-valuetext',clock(t)+' · '+chapters[i][1]);
    wave.style.setProperty('--progress',100*t/duration+'%');
  }
  function showPreview(t) {
    const fraction=t/duration;
    // The local sprite has 11 rows of ten frames. No additional video is played.
    const cell=Math.min(109,Math.max(0,Math.round((t-.58)*110/duration)));
    preview.firstChild.style.backgroundPosition=(cell%10)*100/9+'% '+Math.floor(cell/10)*10+'%';
    preview.lastChild.textContent=clock(t)+' · '+chapters[chapterAt(t)][1];
    wave.style.setProperty('--pointer',100*fraction+'%');
    wave.classList.add('peek');
  }
  function hidePreview() { wave.classList.remove('peek'); }
  function position(e) {
    const rect=slider.getBoundingClientRect();
    return duration*Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
  }
  function seek(t) {
    t=Math.max(0, Math.min(t,duration-.04));
    render(t);
    if (!cover.hidden) startAt(t);
    else movie.currentTime=t;
  }
  // Match the timeline edge to edge, including on narrow touch screens.
  slider.onpointerdown=e=>{
    if (e.button!==0 || !e.isPrimary) return;
    e.preventDefault();
    slider.focus({preventScroll:true});
    pointer=e.pointerId;
    slider.setPointerCapture(pointer);
    const t=position(e);
    render(t);
    showPreview(t);
  };
  slider.onpointermove=e=>{
    if (!e.isPrimary || (pointer===null && e.pointerType==='touch')) return;
    const t=position(e);
    if (pointer===e.pointerId) render(t);
    showPreview(t);
  };
  slider.onpointerup=e=>{
    if (pointer!==e.pointerId) return;
    pointer=null;
    hidePreview();
    seek(position(e));
  };
  slider.onpointerleave=()=>{if (pointer===null) hidePreview();};
  slider.onlostpointercapture=slider.onpointercancel=slider.onblur=()=>{
    if (pointer!==null) {pointer=null; render(movie.currentTime);}
    hidePreview();
  };
  slider.oninput=()=>{if (pointer===null) seek(+slider.value);};
  slider.onkeydown=e=>{
    const moves={ArrowLeft:-5,ArrowRight:5,ArrowDown:-5,ArrowUp:5};
    if (Object.hasOwn(moves,e.key)) {
      e.preventDefault();
      seek(+slider.value+moves[e.key]);
    }
  };
  for (const event of ['timeupdate','seeked','loadedmetadata']) {
    movie.addEventListener(event,()=>{if(pointer===null) render(movie.currentTime);});
  }
  cover.onclick=()=>startAt(0);
  movie.addEventListener('play',()=>{cover.hidden=true;movie.controls=true;});
  movie.addEventListener('ended',()=>{
    movie.controls=false;
    movie.load();
    cover.hidden=false;
    render(0);
  });
  movie.controls=false;
  cover.hidden=false;
  render(0);
})();
