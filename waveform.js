// The same precomputed audio envelope works on file:// and in fullscreen.
function mountWave(host,clip,seek){
  const box=document.createElement('div');
  box.className='tl-wave';
  const levels=audioLevels[clip.id];
  const path=levels.map((v,i)=>{
    const h=Math.max(1,v*.134);
    return 'M'+(i*4+2)+' '+(16-h)+'v'+(2*h);
  }).join('');
  const svg='<svg aria-hidden="true" viewBox="0 0 '+levels.length*4+' 32" preserveAspectRatio="none"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="'+path+'"/></svg>';
  box.innerHTML=svg+svg+'<i aria-hidden="true"></i><span class="wave-tip" aria-hidden="true"></span>';
  for(const [t,name] of clip.steps.slice(1)){
    const mark=document.createElement('b');
    if(name==='Voice switch')mark.className='switch-cue';
    mark.style.left=100*t/clip.duration+'%';
    box.append(mark);
  }
  const range=document.createElement('input');
  range.type='range';range.min=0;range.max=clip.duration;range.step=.01;range.value=0;
  range.setAttribute('aria-label','Seek by audio waveform');
  const tip=box.querySelector('.wave-tip');
  let pointer=null;
  function position(e){
    const r=range.getBoundingClientRect();
    const fraction=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
    const t=clip.duration*fraction;
    const phase=clip.steps.findLast(([start])=>t>=start)?.[1]||'';
    const clock=[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
    tip.textContent=clock+' · '+phase;
    box.style.setProperty('--hover',100*fraction+'%');
    box.classList.add('previewing');
    if(e.pointerId===pointer){
      range.value=t;
      seek(+range.value);
    }
  }
  // Pointer capture keeps the position tied to the waveform even outside its bounds.
  range.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    range.focus({preventScroll:true});
    pointer=e.pointerId;
    range.setPointerCapture(pointer);
    box.classList.add('scrubbing');
    position(e);
  };
  range.onpointermove=e=>{
    if(pointer===e.pointerId||pointer===null&&e.pointerType==='mouse')position(e);
  };
  range.onpointerleave=()=>{if(pointer===null)box.classList.remove('previewing')};
  range.onlostpointercapture=range.onpointercancel=range.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    if(e.type==='pointerup')position(e);
    pointer=null;
    box.classList.remove('scrubbing','previewing');
  };
  range.oninput=()=>{if(pointer===null)seek(+range.value)};
  range.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const dir=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
    range.value=Number(range.value)+dir*(e.shiftKey?5:1);
    seek(+range.value);
  };
  box.append(range);
  host.prepend(box);
  return range;
}
