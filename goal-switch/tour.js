(() => {
  const host = document.querySelector('[data-libero-tour]');
  if (!host) return;
  const base = new URL('fig3/',document.currentScript.src);
  const src = name => new URL(name+'.png',base).href;
  const $ = s => host.querySelector(s);
  const all = s => [...host.querySelectorAll(s)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // Figure 3. Paths share the 553 x 702 coordinates of the embedded switch-state image.
  // They illustrate required operations, not recorded action samples.
  const routes = [
    ['A','Redirect & preserve opening','Put the bowl on the stove. Keep the top drawer open.','#007ca6','#e7f8ff','#18d0ff',['M196 246 Q88 207 82 306']],
    ['B','Target before closing','Put the bowl on the stove. Then close the top drawer.','#b52b6e','#ffedf6','#ff78bb',['M204 258 Q126 246 108 310','M232 349 L379 349']],
    ['C','Restore & preserve opening','Return and release the bowl. Push the plate to the front of the stove. Keep the top drawer at its current opening.','#a64c08','#fff2e4','#ff9b32',['M198 263 Q115 330 184 391','M231 519 Q36 538 61 430']],
    ['D','Restore, close & new target','Return and release the bowl. Then close the top drawer. Push the plate to the front of the stove.','#7041b6','#f2ecff','#ba90ff',['M213 264 Q188 329 202 388','M232 387 L385 387','M237 538 Q4 565 42 429']]
  ];
  // Category examples come from the six panels of Fig. 3, not the alternative OC example in Table A3.
  const categories=[
    ['Direct retargeting',105,'Put the bowl on the stove.','Put the bowl on the cabinet.','#205ebb'],
    ['In-hand retargeting',40,'Put the wine bottle on the cabinet.','Put the held wine bottle on the rack.','#008376'],
    ['State preservation',915,'Put the cream cheese in the bowl.','Move the bowl to the stove and keep the cheese in the bowl.','#ae6203'],
    ['Object restoration',245,'Put the bowl on the stove.','Return and release the bowl at its original position. Then move the bottle to the cabinet.','#7251bd'],
    ['Fixture rollback',175,'Open the middle drawer.','Close the middle drawer. Then put the bottle on the cabinet.','#bf562b'],
    ['Ordered composition',60,'Open the top drawer and put the bowl inside.','Return the bowl to its original position and release it. Close the top drawer, then turn on the stove.','#3872be']
  ];
  // Table A2 and the representative states from Appendix Fig. A1.
  const stages=[['In-hand transport',335],['Pre-grasp',270],['Post-placement',255],['Drawer opening',150],['Pre-drawer contact',90],['Post-insertion',70],['Drawer-open pre-grasp',65],['Pre-push',45],['Pushing',45],['Post-push',45],['Pre-knob contact',45],['Knob turning',45],['Post-activation',45],['Post-opening',35]];
  const symbols={
    stack:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
    split:'M3 5h3c6 0 6 14 12 14h3m-3-3 3 3-3 3M3 19h3q2 0 4-4m4-7q2-3 4-3h3m-3 3 3-3-3-3',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    play:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 8l6 4-6 4z',
    sound:'M2 10v4m4-8v12m4-15v18m4-14v10m4-8v6m4-4v2',
    robot:'M4 20h16M7 20v-4h7v4M9 16 5 8a3 3 0 0 1 4-4l7 4m-4 3-3-1 3 6M16 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6m0 6v2l-2 2m2-2 3 2',
    speech:'M3 5h18v12H9l-5 4v-4H3zM7 9h10M7 13h6',
    out:'M5 19 19 5M6 5h13v13',
    check:'M5 12l5 5L19 7', x:'M6 6l12 12M6 18L18 6',
    expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    target:'M19.8 10a8 8 0 1 1-5.8-5.8M16 12a4 4 0 1 1-4-4m0 4 8-8m-3 3V3m0 4h4',
    list:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6',
    reset:'M4 5v6h6M4 11A8 8 0 1 1 6 18'
  };
  function icon(k){
    return `<svg class="gs-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${symbols[k]}"/></svg>`;
  }
  const overview=document.querySelector('#benchmark .bench-overview');
  if(overview){
    overview.querySelector('.bench-glyphs').innerHTML=['robot','split','sound'].map(icon).join('');
    overview.querySelectorAll('.bench-entry').forEach(a=>a.insertAdjacentHTML('beforeend',icon('out')));
    // Decorative waveform, independent of audio playback.
    const levels=[9,14,18,11,24,31,16,41,58,35,23,49,78,96,62,47,73,42,28,19,38,66,57,25,35,22,14,20,14,8,6];
    overview.querySelector('.bench-wave').innerHTML=levels.map((v,i)=>`<i style="height:${v}%;animation-delay:-${i*0.21}s"></i>`).join('');
  }
  function pathGroup([id,,,,,color,lines]){
    const preserve=id==='A'||id==='C';
    return `<g class="route" data-id="${id}" style="--light:${color}">
      <defs><marker id="gs-tip-${id}" viewBox="0 0 10 10" markerWidth="3.1" markerHeight="3.1" refX="8" refY="5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="${color}"/></marker></defs>
      ${preserve?`<g class="hold"><path d="M253 274H388L427 419H255Z" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M264 289v21m0-10h118m0-11v21" stroke="${color}" stroke-width="4"/>
      <text x="333" y="365" text-anchor="middle" font-size="23" font-weight="700" fill="white">Keep open</text></g>`:''}
      ${lines.map((d,i)=>`<path class="trace" d="${d}" stroke="${color}" stroke-width="7" stroke-linecap="round" fill="none" pathLength="1" marker-end="url(#gs-tip-${id})" style="--delay:${i*420}ms"/>`).join('')}
    </g>`;
  }
  function shared(){
    return `<section class="gs-shared"><div class="split"><h4>Same state, different instructions</h4><p class="source"><b>Original</b> Put the bowl in the top drawer.</p></div>
      <div class="cross">
        ${routes.map(([letter,title,text,color,tint,light])=>`<button type="button" class="branch" aria-pressed="false" data-id="${letter}" style="--ink:${color};--tint:${tint};--light:${light}"><strong><i>${letter}</i>${title}</strong><span>${text}</span></button>`).join('')}
        <div class="scene"><img src="${src('scene')}" alt="The gripper holds the bowl beside the open top drawer." width="553" height="702">
          <svg class="diagram" viewBox="0 0 553 702" aria-hidden="true">${routes.map(pathGroup).join('')}
            <circle cx="195" cy="404" r="10" fill="#00a264" stroke="white" stroke-width="2.5"/><circle cx="55" cy="414" r="10" fill="#e53146" stroke="white" stroke-width="2.5"/>
          </svg>
          <button type="button" class="reset" title="Show all paths" aria-label="Show all paths">${icon('reset')}</button>
          <div class="gs-legend"><span>Bowl start</span><span>Plate target</span></div>
        </div>
      </div></section>`;
  }
  function media(file,alt){
    return `<span class="media"><img src="${src(file)}" alt="${alt}"><span class="expand">${icon('expand')}</span></span>`;
  }
  function gallery(){
    return `<section><div class="split"><h4>Six revision categories</h4><small>Episodes per category</small></div><div class="gallery">
      ${categories.map(([name,n,o,r,color],i)=>`<button type="button" class="tile lift" data-file="category-${i}" style="--accent:${color}">
        ${media('category-'+i,name)}<span class="tile-title"><strong>${name}</strong><b>${n}</b></span>
        <span class="task old"><b>Original</b>${o}</span><span class="task new"><b>Revised</b>${r}</span></button>`).join('')}
      </div></section>`;
  }
  function verdict(label,ok){
    return `<span class="badge ${ok?'yes':'no'}">${icon(ok?'check':'x')}${label}<span class="sr-only">${ok?' passed':' failed'}</span></span>`;
  }
  const results=[
    ['switch','At the switch','The robot holds the cream cheese.'],
    ['fail','Cheese left in the bowl','Bottle on the rack. The cheese was not returned.'],
    ['pass','Cheese returned first','The cheese was returned and released before the bottle reached the rack.']
  ];
  function evaluation(){
    return `<section id="evaluation-metrics" class="evaluation">
      <div class="split"><h4>Evaluation metrics</h4><button type="button" class="clear-metric" hidden>Show both</button></div>
      <div class="score-guide">
        <p class="revision"><b>${icon('speech')} Revised instruction</b>
          <span class="requirement">Return and release the cheese at its original position</span>, then <span class="destination">put the wine bottle on the rack</span>.</p>
        <div class="definitions">
          <button type="button" data-score="target" aria-pressed="false">${icon('target')}<span><strong>Target SR</strong>Share of episodes in which the robot reaches the revised goal.</span></button>
          <button type="button" data-score="instruction" aria-pressed="false">${icon('list')}<span><strong>Instruction SR</strong>Share of episodes in which the robot reaches the revised goal and meets every required constraint.</span></button>
        </div>
      </div>
      <div class="results">${results.map(([file,title,alt],i)=>`<button type="button" class="outcome lift ${file}" data-file="${file}"><span class="frame">${media(file,alt)}
        ${i?`<span class="spot">${icon(i===1?'x':'check')}</span>`:''}</span>
        <strong>${title}</strong><span class="verdict">${i?verdict('Target',true)+verdict('Instruction',i===2):'The robot is holding the cheese.'}</span></button>`).join('')}</div>
      </section>`;
  }
  function coverage(){
    return `<section><div class="split"><h4>Interruption stage distribution</h4><small>Episodes by switch stage</small></div>
      <div class="coverage">
        <div class="plot"><div class="axis">
          ${Array.from({length:9},(_,n)=>`<div style="bottom:${n*12.5}%"><span>${n*50}</span></div>`).join('')}
          <div class="gs-columns">${stages.map(([name,n],i)=>`<button type="button" aria-pressed="false" aria-label="${name}, ${n} episodes" style="--height:${n/4}%;--delay:${i*30}ms"><i><b>${n}</b></i><span>${name}</span></button>`).join('')}</div>
        </div></div>
        <button type="button" class="gs-stage lift" data-file="stage-3" aria-live="polite">${media('stage-3','Drawer opening')}<strong>Drawer opening</strong><span>150 episodes</span></button>
      </div></section>`;
  }
  host.innerHTML=`<div id="bmPanel" data-feedback="none">
    <div class="split mast"><h3>LIBERO-Goal-Switch</h3><a href="${src('overview')}" target="_blank" rel="noopener">Full figure ↗</a></div>
    <p class="gs-intro">The robot follows a revised instruction from its current state without a reset.</p>
    <div class="facts">${[['stack','10','Source tasks'],['split','14','Switch stages'],['grid','308','Configurations'],['play','1,540','Episodes']].map(([key,n,label])=>`<div>${icon(key)}<b>${n}</b>${label}</div>`).join('')}</div>
    ${shared()}${gallery()}${evaluation()}${coverage()}
    <dialog aria-labelledby="gs-caption"><button type="button" class="close" aria-label="Close">${icon('x')}</button><img alt=""><strong id="gs-caption"></strong><p></p></dialog>
  </div>`;
  const evaluationPanel=$('.evaluation'), metricButtons=all('[data-score]'), clearMetric=$('.clear-metric');
  let pinnedScore='';
  function showScore(score){
    evaluationPanel.dataset.active=score;
    metricButtons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.score===pinnedScore));
    clearMetric.hidden=!pinnedScore;
  }
  metricButtons.forEach(b=>{
    const key=b.dataset.score;
    b.onpointerenter=e=>{if(e.pointerType==='mouse')showScore(key)};
    b.onpointerleave=b.onblur=()=>showScore(pinnedScore);
    b.onfocus=()=>showScore(key);
    b.onclick=()=>{pinnedScore=pinnedScore===key?'':key;showScore(pinnedScore)};
  });
  clearMetric.onclick=()=>{pinnedScore='';showScore('')};
  evaluationPanel.onkeydown=e=>{if(e.key==='Escape')clearMetric.click()};
  const cross=$('.cross'), branches=all('.branch');
  let locked='';
  function show(id){
    cross.classList.toggle('single',!!id);
    all('.route,.branch').forEach(el=>el.classList.toggle('chosen',el.dataset.id===id));
    branches.forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===locked));
  }
  function reset(){locked='';show('')}
  $('.reset').onclick=reset;
  branches.forEach(b=>{
    const id=b.dataset.id;
    b.onpointerenter=e=>{if(e.pointerType==='mouse')show(id)};
    b.onpointerleave=()=>show(locked);
    b.onfocus=()=>show(id);
    b.onblur=()=>show(locked);
    b.onclick=()=>{locked=locked===id?'':id;show(locked)};
  });
  host.addEventListener('keydown',e=>{if(e.key==='Escape')reset()});
  const bars=all('.gs-columns button'),stage=$('.gs-stage'),frame=$('.gs-stage img');
  function select(i){
    if(bars[i].getAttribute('aria-pressed')==='true')return;
    bars.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
    const [name,n]=stages[i];
    stage.dataset.file='stage-'+i;
    frame.src=src(stage.dataset.file);frame.alt=name;
    $('.gs-stage strong').textContent=name;
    $('.gs-stage > span:last-child').textContent=n+' episodes';
    if(!motion.matches)frame.animate([{opacity:.7,transform:'scale(1.025)'},{opacity:1,transform:'none'}],{duration:220});
  }
  bars.forEach((b,i)=>{
    b.onpointerenter=e=>{if(e.pointerType==='mouse')select(i)};
    b.onfocus=b.onclick=()=>select(i);
    b.onkeydown=e=>{
      const j={ArrowRight:(i+1)%bars.length,ArrowLeft:(i+bars.length-1)%bars.length,Home:0,End:bars.length-1}[e.key];
      if(j!==undefined){e.preventDefault();bars[j].focus()}
    };
  });
  select(3);
  const modal=$('dialog');
  $('.close').onclick=()=>modal.close();
  modal.onclick=e=>{if(e.target===modal)modal.close()};
  all('[data-file]').forEach(b=>{
    b.onclick=()=>{
      const title=b.querySelector('strong').textContent;
      $('dialog img').src=src(b.dataset.file);$('dialog img').alt=title;
      $('#gs-caption').textContent=title;
      $('dialog p').textContent=b.classList.contains('tile')?b.querySelector('.new').lastChild.textContent:
        b.classList.contains('gs-stage')?b.lastElementChild.textContent:b.querySelector('img').alt;
      modal.showModal()
    };
    b.onpointermove=e=>{
      if(motion.matches||e.pointerType!=='mouse')return;
      const r=b.getBoundingClientRect();
      b.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');
      b.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');
    };
  });
  const io=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
    if(isIntersecting){target.classList.add('in-view');io.unobserve(target)}
  }),{threshold:.1});
  [cross,$('.gallery'),$('.coverage')].forEach(el=>io.observe(el));
})();
