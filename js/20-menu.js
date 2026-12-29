// Accessible, anchored tools panel; uses the existing draggable hamburger control.
(function(){
  const b=document.createElement('button');b.id='hamb';b.className='mwx hamb';b.type='button';
  b.setAttribute('aria-label','افتح قائمة الأدوات');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','card');
  b.innerHTML='<svg class="l" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  document.body.appendChild(b);document.body.classList.add('hmOn');
  const card=document.getElementById('card'),cv=document.getElementById('cv'),body=document.body;
  const opened=()=>body.classList.contains('hmOpen');
  let frame=0;
  function place(){
    frame=0;if(!opened())return;
    const bounds=body.getBoundingClientRect(),anchor=b.getBoundingClientRect();
    const viewport=window.visualViewport;
    const x=Math.max(0,viewport?.offsetLeft||0),y=Math.max(0,viewport?.offsetTop||0);
    const width=Math.max(0,Math.min(innerWidth-x,viewport?.width||innerWidth));
    const height=Math.max(0,Math.min(innerHeight-y,viewport?.height||innerHeight,(bounds.bottom||innerHeight)-y));
    if(width<=16||height<=16)return;
    const m=RafiqNav.menuLayout({width,height,anchor:{right:anchor.right-x,top:anchor.top-y,bottom:anchor.bottom-y},contentHeight:card.scrollHeight});
    m.left+=x;m.top+=y;
    for(const [k,v] of Object.entries({'--hx':m.left,'--hy':m.top,'--hw':m.width,'--hh':m.maxHeight})){
      const next=Math.floor(v)+'px';if(body.style.getPropertyValue(k)!==next)body.style.setProperty(k,next)
    }
  }
  function schedule(){if(opened()&&!frame)frame=requestAnimationFrame(place)}
  function setOpen(v,restoreFocus=false){
    if(v&&(body.dataset.view!=='home'||body.classList.contains('driving')||body.classList.contains('gmode')))return;
    const was=opened();
    if(v&&body.classList.contains('asking')){const r=document.getElementById('res');if(r)r.hidden=true;try{askMode(false)}catch(_){}}
    if(v&&card.classList.contains('mzd')&&window.unMin)unMin(card);
    body.classList.toggle('hmOpen',!!v);b.setAttribute('aria-expanded',String(!!v));
    b.setAttribute('aria-label',v?'أغلق قائمة الأدوات':'افتح قائمة الأدوات');
    if(v){if(!was){render();card.scrollTop=0;use('menu_open')}schedule()}
    else if(was){clearHomeConfirm();if(restoreFocus)b.focus({preventScroll:true})}
  }
  window.hmOpen=setOpen;
  b.addEventListener('click',e=>{
    setOpen(!opened(),true);
    if(opened()&&e.detail===0)requestAnimationFrame(()=>{if(opened())document.getElementById('hBack')?.focus({preventScroll:true})})
  });
  document.addEventListener('pointerdown',e=>{if(opened()&&!b.contains(e.target)&&!card.contains(e.target))setOpen(false)},true);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&opened()){e.preventDefault();setOpen(false,true)}});
  addEventListener('resize',schedule);
  window.visualViewport?.addEventListener('resize',schedule);
  window.visualViewport?.addEventListener('scroll',schedule);
  new MutationObserver(()=>{if(opened()&&(body.classList.contains('driving')||body.classList.contains('gmode')))setOpen(false);else schedule()}).observe(body,{attributes:true,attributeFilter:['class']});
  new MutationObserver(schedule).observe(b,{attributes:true,attributeFilter:['style']});
  if(typeof ResizeObserver==='function')new ResizeObserver(schedule).observe(cv);
  if(window.makeDrag)makeDrag(b,'rafiq.pos.hamb');
  if(window.resetPos){const o=window.resetPos;window.resetPos=()=>{o();try{localStorage.removeItem('rafiq.pos.hamb')}catch(_){}['left','top','right','bottom','transform'].forEach(p=>b.style.removeProperty(p))}}
})();
