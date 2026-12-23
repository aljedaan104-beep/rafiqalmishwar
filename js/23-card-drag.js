// سحب اللوحة على الكمبيوتر: امسكها من رأسها (العنوان أو الشريط اللي فوق) وحرّكها لأي مكان. ضغطتين على رأسها ترجعها مكانها
(()=>{const card=document.getElementById('card');if(!card)return;const desk=matchMedia('(min-width:900px)'),KEY='rafiq.pos.cardd';
  const ok=()=>desk.matches&&document.body.dataset.view!=='home'&&!document.body.classList.contains('driving');
  const H=()=>document.body.clientHeight||innerHeight;
  const clr=()=>['left','top','right','bottom','max-height'].forEach(k=>card.style.removeProperty(k));
  function put(x,y){const w=card.offsetWidth,h=Math.min(card.scrollHeight,card.offsetHeight||card.scrollHeight);x=Math.min(Math.max(8,x),innerWidth-w-8);y=Math.min(Math.max(8,y),Math.max(8,H()-Math.min(h,220)-8));
    const st=card.style;st.setProperty('left',x+'px','important');st.setProperty('top',y+'px','important');st.setProperty('right','auto','important');st.setProperty('bottom','auto','important');st.setProperty('max-height',Math.max(220,H()-y-16)+'px','important');return[x,y]}
  function load(){if(!ok()){if(card.style.getPropertyValue('top'))clr();return}let v=null;try{v=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}if(v&&isFinite(v.x)&&isFinite(v.y))put(v.x*innerWidth,v.y*H());else clr()}
  const isHead=t=>t.closest&&t.closest('#card .grab, #card .thead, #card .hhead')&&!t.closest('button:not(.grab),a,input,select,textarea,label,[data-v]');
  let st=null,moved=false;
  card.addEventListener('pointerdown',e=>{if(e.button>0||!ok()||!isHead(e.target))return;const r=card.getBoundingClientRect();st={px:e.clientX,py:e.clientY,x:r.left,y:r.top,id:e.pointerId};moved=false},true);
  addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;const dx=e.clientX-st.px,dy=e.clientY-st.py;if(!moved&&Math.hypot(dx,dy)<6)return;
    if(!moved){moved=true;card.classList.add('cdrag');try{card.setPointerCapture(e.pointerId)}catch(_){}}e.preventDefault();put(st.x+dx,st.y+dy)},true);
  const end=()=>{if(!st)return;st=null;if(!moved)return;card.classList.remove('cdrag');const r=card.getBoundingClientRect();try{localStorage.setItem(KEY,JSON.stringify({x:r.left/innerWidth,y:r.top/H()}))}catch(_){}window.use&&use('card_move')};
  addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true);
  card.addEventListener('click',e=>{if(moved){moved=false;e.preventDefault();e.stopImmediatePropagation()}},true);
  card.addEventListener('dblclick',e=>{if(!ok()||!isHead(e.target))return;try{localStorage.removeItem(KEY)}catch(_){}clr()});
  addEventListener('resize',load);desk.addEventListener&&desk.addEventListener('change',load);
  new MutationObserver(load).observe(document.body,{attributes:true,attributeFilter:['data-view','class']});setTimeout(load,400);
  const old=window.resetPos;window.resetPos=(...a)=>{try{localStorage.removeItem(KEY)}catch(_){}clr();return old&&old(...a)};
})();
