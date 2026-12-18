(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let last=-1000;
  document.addEventListener('click',e=>{
    const button=e.target.closest('button,a[href],summary,[role=button]');
    if(!button||reduced.matches||button.disabled||button.closest('dialog')||button.hasAttribute('data-no-fx'))return;
    const mode=button.closest('[data-feedback]')?.dataset.feedback||'glimmer';
    if(mode==='none'||performance.now()-last<85)return;
    last=performance.now();
    const box=button.getBoundingClientRect();
    const x=e.detail?e.clientX:box.left+box.width/2,y=e.detail?e.clientY:box.top+box.height/2;
    const colors=['#8d50ed','#27b8ae','#b497ff','#5f3fcf'];
    function particle(i,size,frames,ms,delay=0){
      const p=document.createElement('i');
      p.className='shine-fx '+mode;
      p.setAttribute('aria-hidden','true');
      p.style.cssText='left:'+x+'px;top:'+y+'px;--size:'+size+'px;--hue:'+colors[i%4];
      document.body.append(p);
      const a=p.animate(frames,{duration:ms,delay,easing:'cubic-bezier(.2,.65,.35,1)',fill:'both'});
      a.onfinish=a.oncancel=()=>p.remove();
    }
    if(mode==='ring'){
      for(let i=0;i<2;i++)particle(i,0,[{transform:'translate(-50%,-50%) scale(.25)',opacity:1},{transform:'translate(-50%,-50%) scale('+(i?2.4:3.25)+')',opacity:0}],545,i*80);
    }else if(mode==='sonic'){
      [9,16,28,17,32,22,11].forEach((h,i)=>{
        const base='translate(calc(-50% + '+(i-3)*6+'px),-50%) ';
        particle(i,h,[{transform:base+'scaleY(.1)',opacity:0},{transform:base+'scaleY(1)',opacity:1,offset:.35},{transform:base+'translateY(-14px) scaleY(.15)',opacity:0}],450,Math.abs(i-3)*37);
      });
    }else{
      for(let i=0;i<7;i++){
        const a=i*2*Math.PI/7-.5,r=i%2?29:40;
        const frame=(d,s,angle,opacity)=>({opacity,transform:'translate(-50%,-50%) translate('+Math.cos(a)*d+'px,'+Math.sin(a)*d+'px) scale('+s+') rotate('+angle+'deg)'});
        particle(i,[13,9,15,10,12,8,11][i],[frame(3,.2,0,.4),{...frame(r*.58,1,30,1),offset:.28},frame(r,0,95,0)],475+i*15);
      }
    }
  },true);
})();
