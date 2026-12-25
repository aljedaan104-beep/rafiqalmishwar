// تحريك زر المايك وشريط «رفيق» المصغّر: اسحبه بإصبعك لأي مكان، ويتذكر مكانه
(function(){
  const clampTo=(el,x,y)=>{const r=el.getBoundingClientRect(),W=innerWidth,H=document.body.classList.contains('tabsOn')&&!document.body.classList.contains('driving')&&!document.body.classList.contains('gmode')?Math.min(innerHeight,document.body.getBoundingClientRect().bottom):innerHeight;return[Math.max(6,Math.min(W-r.width-6,x)),Math.max(6,Math.min(H-r.height-6,y))]};
  const put=(el,x,y)=>{const st=el.style;st.setProperty('left',x+'px','important');st.setProperty('top',y+'px','important');st.setProperty('right','auto','important');st.setProperty('bottom','auto','important');st.setProperty('transform','none','important')};
  const clr=el=>['left','top','right','bottom','transform'].forEach(p=>el.style.removeProperty(p));
  function load(el,key,when){if(when&&!when()){if(el.style.getPropertyValue('top'))clr(el);return}let v=null;try{v=JSON.parse(localStorage.getItem(key)||'null')}catch(e){}if(!v||el.offsetParent===null&&getComputedStyle(el).position!=='fixed')return;
    if(!el.getBoundingClientRect().width)return;const[x,y]=clampTo(el,v.x*innerWidth,v.y*innerHeight);put(el,x,y)}
  function drag(el,key,when){if(!el)return;if(!when)el.style.touchAction='none';let st=null,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.button>0||(when&&!when()))return;const r=el.getBoundingClientRect();st={px:e.clientX,py:e.clientY,x:r.left,y:r.top,id:e.pointerId};moved=false;try{(e.target.setPointerCapture?e.target:el).setPointerCapture(e.pointerId)}catch(_){}},true);
    el.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;const dx=e.clientX-st.px,dy=e.clientY-st.py;
      if(!moved&&Math.hypot(dx,dy)<10)return;if(!moved){moved=true;el.classList.add('dragging')}
      e.preventDefault();e.stopPropagation();const[x,y]=clampTo(el,st.x+dx,st.y+dy);put(el,x,y)},true);
    const end=e=>{if(!st)return;st=null;if(!moved)return;el.classList.remove('dragging');const r=el.getBoundingClientRect();
      try{localStorage.setItem(key,JSON.stringify({x:r.left/innerWidth,y:r.top/innerHeight}))}catch(_){}try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}};
    el.addEventListener('pointerup',end,true);el.addEventListener('pointercancel',end,true);
    // بعد السحب ما نعتبرها ضغطة
    el.addEventListener('click',e=>{if(moved){moved=false;e.preventDefault();e.stopImmediatePropagation()}},true);
    const re=()=>load(el,key,when);addEventListener('resize',re);new MutationObserver(re).observe(el,{attributes:true,attributeFilter:['hidden','class']});
    new MutationObserver(re).observe(document.body,{attributes:true,attributeFilter:['class','data-view']});setTimeout(re,300)}
  drag(document.getElementById('dvVoice'),'rafiq.pos.mic');drag(document.getElementById('minDock'),'rafiq.pos.dock');
  // لوحة الأوامر في الصفحة الرئيسية بس (باقي الصفحات لازم تنسحب للأسفل وتتمرر عادي)
  const homeCard=()=>document.body.dataset.view==='home'&&!document.getElementById('card').classList.contains('open')&&!document.body.classList.contains('driving');
  try{localStorage.removeItem('rafiq.pos.card')}catch(_){}
  window.makeDrag=drag;window.resetPos=()=>{['rafiq.pos.mic','rafiq.pos.dock','rafiq.pos.card','rafiq.pos.lux'].forEach(k=>{try{localStorage.removeItem(k)}catch(_){}});
    ['dvVoice','minDock','card','lux'].forEach(id=>{const el=document.getElementById(id);if(el)['left','top','right','bottom','transform'].forEach(p=>el.style.removeProperty(p))})};
})();

// عجلة الماوس على صف أزرار أفقي: تحرّكه يمين ويسار
document.addEventListener('wheel',e=>{if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;const r=e.target.closest&&e.target.closest('.plF,.mchips,.tabsx,.chips,.ovBar');if(!r||r.scrollWidth<=r.clientWidth+2)return;r.scrollLeft-=e.deltaY;e.preventDefault()},{passive:false});
