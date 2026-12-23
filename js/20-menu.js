(function(){
  const b=document.createElement('button');b.id='hamb';b.className='mwx hamb';b.type='button';b.setAttribute('aria-label','قائمة الأوامر');b.setAttribute('aria-expanded','false');
  b.innerHTML='<svg class="l" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  document.body.appendChild(b);document.body.classList.add('hmOn');const card=document.getElementById('card');
  function place(){const r=b.getBoundingClientRect(),W=innerWidth,H=innerHeight,w=Math.min(300,W-20);
    let x=Math.min(Math.max(8,r.left+r.width/2-w/2),W-w-8);if(r.left<W/2)x=Math.min(Math.max(8,r.left),W-w-8);else x=Math.min(Math.max(8,r.right-w),W-w-8);
    const below=H-r.bottom-16,above=r.top-16,up=below<260&&above>below;const hh=Math.max(200,Math.min(560,(up?above:below)));
    document.body.style.setProperty('--hx',x+'px');document.body.style.setProperty('--hh',hh+'px');
    requestAnimationFrame(()=>{const ch=Math.min(card.scrollHeight,hh);document.body.style.setProperty('--hy',(up?Math.max(8,r.top-8-ch):r.bottom+8)+'px')})}
  function setOpen(v){document.body.classList.toggle('hmOpen',v);b.setAttribute('aria-expanded',String(v));if(v){place();window.use&&use('menu_open')}}
  window.hmOpen=setOpen;
  setTimeout(()=>{try{if(card.classList.contains('mzd')&&window.unMin)unMin(card)}catch(e){}},800);
  b.addEventListener('click',()=>setOpen(!document.body.classList.contains('hmOpen')));
  // يقفل لما تلمس الخريطة أو تضغط Esc
  document.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('hmOpen'))return;if(b.contains(e.target)||card.contains(e.target))return;if(document.body.dataset.view==='home')setOpen(false)},true);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('hmOpen'))setOpen(false)});
  addEventListener('resize',()=>{if(document.body.classList.contains('hmOpen'))place()});
  new MutationObserver(()=>{if(document.body.classList.contains('hmOpen'))place()}).observe(b,{attributes:true,attributeFilter:['style']});
  if(window.makeDrag)makeDrag(b,'rafiq.pos.hamb');
  if(window.resetPos){const o=window.resetPos;window.resetPos=()=>{o();try{localStorage.removeItem('rafiq.pos.hamb')}catch(e){}['left','top','right','bottom','transform'].forEach(p=>b.style.removeProperty(p))}}
})();
