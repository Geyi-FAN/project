(()=>{
  const root=document.querySelector('#audio-switch')
  const $=selector=>root.querySelector(selector)
  const pie=$('.pie'), dialog=$('dialog'), stage=$('.as-stage')
  const panels=[...root.querySelectorAll('.part')]
  const cards=[...root.querySelectorAll('.gallery .part')]
  // The original outer ring covers seven task types. Concurrent QA is separate.
  const sectors=new Map(Array.from(pie.querySelectorAll('polygon'), shape=>[shape.dataset.case,shape]))
  const linkedCards=new Map(cards.filter(card=>card.dataset.case).map(card=>[card.dataset.case,card]))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let current=0, group, active, swipe
  function highlight(panel){
    if(active===panel)return
    active?.classList.remove('raised')
    active=panel
    active?.classList.add('raised')
    const selected=sectors.get(panel?.dataset.case)
    pie.classList.toggle('selected',!!selected)
    for(const shape of sectors.values())shape.classList.toggle('lit',shape===selected)
  }
  for(const panel of panels){
    panel.setAttribute('aria-haspopup','dialog')
    panel.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch'&&!dialog.open)highlight(panel===pie ? (linkedCards.get(e.target.dataset.case) ?? pie) : panel)
    })
    panel.onpointerleave=()=>highlight(null)
    panel.onfocus=()=>{if(panel.matches(':focus-visible'))highlight(panel)}
    panel.onblur=()=>highlight(null)
    panel.onclick=()=>{
      group=cards.includes(panel)?cards:panels.slice(0,3)
      highlight(null)
      show(group.indexOf(panel))
    }
  }
  function show(index,direction=0){
    current=(index+group.length)%group.length
    const panel=group[current]
    const img=panel.querySelector('img').cloneNode()
    if(panel===pie)stage.dataset.crop='pie'
    else if(group===cards)stage.dataset.crop='card'
    else delete stage.dataset.crop
    stage.replaceChildren(img)
    dialog.setAttribute('aria-label',panel.dataset.title)
    $('.controls span').textContent=(current+1)+' / '+group.length
    if(!dialog.open)dialog.showModal()
    if(reduced.matches)return
    if(direction){
      img.animate([{opacity:.2,transform:'translateX('+direction*15+'px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'})
    }else{
      const a=panel.getBoundingClientRect(),b=stage.getBoundingClientRect()
      const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2
      stage.animate([{transform:'translate('+x+'px,'+y+'px) scale('+a.width/b.width+')',opacity:.45},{transform:'none',opacity:1}],{duration:285,easing:'cubic-bezier(.19,.8,.25,1)'})
    }
  }
  const next=d=>show(current+d,d)
  $('.previous').onclick=()=>next(-1)
  $('.next').onclick=()=>next(1)
  $('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  dialog.onclose=()=>highlight(null)
  dialog.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      next(e.key==='ArrowLeft'?-1:1)
    }
  }
  stage.onpointerdown=e=>{swipe=e.pointerType==='touch'&&e.isPrimary?e.clientX:null}
  stage.onpointercancel=()=>{swipe=null}
  stage.onpointerup=e=>{
    if(swipe!=null&&Math.abs(e.clientX-swipe)>48)next(e.clientX>swipe?-1:1)
    swipe=null
  }
})()

// Short definitions for the two summary panels. Click or tap to pin a note.
;(()=>{
  const root=document.querySelector('#audio-switch')
  const tip=document.createElement('div')
  tip.id='as-definition'
  tip.className='summary-tip'
  tip.setAttribute('role','tooltip')
  tip.hidden=true
  root.append(tip)
  let item, pinned=false
  function dismiss(){
    item?.removeAttribute('data-open')
    item?.removeAttribute('aria-describedby')
    tip.hidden=true
    item=null
    pinned=false
  }
  function explain(button){
    if(item===button)return
    dismiss()
    item=button
    item.setAttribute('data-open','')
    tip.textContent=item.dataset.note
    tip.hidden=false
    item.setAttribute('aria-describedby',tip.id)
    const rect=item.getBoundingClientRect()
    const x=rect.left+(rect.width-tip.offsetWidth)/2
    tip.style.left=Math.max(10,Math.min(innerWidth-tip.offsetWidth-10,x))+'px'
    tip.style.top=(rect.bottom+tip.offsetHeight+12<innerHeight ? rect.bottom+6 : rect.top-tip.offsetHeight-6)+'px'
  }
  for(const button of root.querySelectorAll('.as-summary .fact')){
    button.onpointerenter=e=>{if(e.pointerType==='mouse'&&!pinned)explain(button)}
    button.onpointerleave=()=>{if(!pinned&&item===button)dismiss()}
    button.onfocus=()=>{if(button.matches(':focus-visible'))explain(button)}
    button.onblur=()=>{if(item===button)dismiss()}
    button.onclick=()=>{
      if(item===button&&pinned)return dismiss()
      explain(button)
      pinned=true
    }
  }
  document.addEventListener('pointerdown',e=>{if(item&&!item.contains(e.target))dismiss()})
  document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
  window.addEventListener('resize',dismiss)
  window.addEventListener('scroll',dismiss,{passive:true})
})()
