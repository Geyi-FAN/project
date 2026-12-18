// Original inline SVG marks. The selected scene and navigation remain native buttons.
function enhanceDemoTabs(bar,style='ink'){
  const marks=[
    '<g class="jaw"><path d="M16 2v5M10 7h12v5H10z"/><path class="finger1" d="M11 12 5 17v7l3 2"/><path class="finger2" d="m21 12 6 5v7l-3 2"/></g><g class="block" stroke="var(--accent)"><path d="m16 17 6 3v7l-6 3-6-3v-7z" fill="var(--accent)" fill-opacity=".16"/><path d="m10 20 6 3 6-3m-6 3v7"/></g>',
    '<g class="arrows"><path stroke="var(--accent)" d="M3 24h3c8 0 10-16 18-16h5m-5-5 5 5-5 5"/><path d="M3 8h3q4 0 7 4m6 8q3 4 6 4h4m-5-5 5 5-5 5"/></g>',
    '<path stroke="var(--accent)" d="M25 12q5 1 5 8 0 4-3 6l1 4-6-3q-7 1-10-4"/><path d="M2 13C2 1 25 1 25 13q0 9-12 9H9l-6 4 1-7q-2-2-2-6Z"/><g fill="currentColor" stroke="none"><circle cx="8.5" cy="13.5" r="1.55"/><circle cx="13.5" cy="13.5" r="1.55"/><circle cx="18.5" cy="13.5" r="1.55"/></g>'
  ];
  bar.classList.add('demo-tabs');
  bar.dataset.theme=style;
  const buttons=Array.from(bar.querySelectorAll('button'));
  buttons.forEach((b,i)=>{
    const title=b.textContent;
    b.innerHTML='<svg class="mark" viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+marks[i]+'</svg><span>'+title+'</span><i aria-hidden="true"></i><b aria-hidden="true"></b>';
    b.onpointermove=e=>{
      const r=b.getBoundingClientRect();
      b.style.setProperty('--x',(e.clientX-r.left)+'px');
      b.style.setProperty('--y',(e.clientY-r.top)+'px');
    };
    b.addEventListener('click',()=>{
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      b.querySelector('.mark').animate([{scale:1},{scale:.8,offset:.24},{scale:1.16,offset:.65},{scale:1}],{duration:460,easing:'ease-out'});
      const p=b.querySelector('b');
      p.animate([{opacity:.92,transform:'scale(.1)'},{opacity:0,transform:'scale(2.5)'}],{duration:620,easing:'ease-out'});
    });
    b.addEventListener('keydown',e=>{
      const d={ArrowRight:1,ArrowLeft:-1,Home:-i,End:2-i}[e.key];
      if(d===undefined)return;
      e.preventDefault();const next=buttons[(i+d+3)%3];next.focus();next.click();
    });
  });
}
