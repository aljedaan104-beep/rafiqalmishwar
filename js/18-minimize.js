/* ================= زر التصغير لكل نافذة منبثقة: تنطوي لحبة صغيرة تحت، وضغطة ترجعها ================= */
(function(){
  const VT={bsl:'البوصلة',plc:'الأماكن',w0:'مشاركة الموقع',w3:'مشاركة الموقع',trip:'الرحلة',wait:'طلب انضمام',home:'الأوامر'};
  const dock=document.createElement('div');dock.id='minDock';document.body.appendChild(dock);
  const pills=new Map();
  const SVG='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>';
  const UP='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
  function titleOf(el){if(el.id==='card'){const t=el.querySelector('.ttl2');return(t&&t.textContent.trim())||VT[document.body.dataset.view]||'النافذة'}
    if(el.id==='res'){const t=el.querySelector('.ansh b');return t?t.textContent.trim():'النتائج'}
    const h=el.querySelector('h3');return h?h.textContent.trim():'النافذة'}
  function minimize(el){el.classList.add('mzd');el.style.setProperty('display','none','important');if(el.id==='res'&&typeof askMode==='function')askMode(false);const t=titleOf(el);let p=pills.get(el);
    if(!p){p=document.createElement('button');p.type='button';p.className='mzpill';p.onclick=()=>restore(el);pills.set(el,p);dock.appendChild(p)}
    p.innerHTML=UP+'<span></span>';p.querySelector('span').textContent=t;p.setAttribute('aria-label','رجّع '+t);document.body.classList.add('hasmin')}
  function restore(el){const was=el.classList.contains('mzd')||!!pills.get(el);el.classList.remove('mzd');el.style.removeProperty('display');if(was&&el.id==='res'&&!el.hidden&&typeof askMode==='function')askMode(true);const p=pills.get(el);if(p){p.remove();pills.delete(el)}if(!pills.size)document.body.classList.remove('hasmin')}
  window.unMin=restore;window.minEl=minimize;
  function btn(el){const b=document.createElement('button');b.type='button';b.className='ib minb';b.setAttribute('aria-label','تصغير');b.title='تصغير';b.innerHTML=SVG;
    b.onclick=e=>{e.preventDefault();e.stopPropagation();minimize(el)};return b}
  // زر الإغلاق (×) لأي بطاقة ما فيها واحد
  const hasX=root=>[...root.querySelectorAll('button')].some(b=>/^(إغلاق|سكّر)/.test(b.getAttribute('aria-label')||''));
  function closeCard(){const c=x=>{const b=document.getElementById(x);if(b){b.click();return true}};if(c('wCancel')||c('w0X'))return;const v=document.body.dataset.view;setView(live.joined&&!/^(trip|w\d|wait)$/.test(v)?'trip':'home')}
  function ensureX(el){if(el.id!=='card'||el.hidden||document.body.dataset.view==='home')return;const cv=el.querySelector('#cv');if(!cv||hasX(cv))return;
    const b=document.createElement('button');b.type='button';b.className='ib closeb';b.setAttribute('aria-label','إغلاق');b.title='إغلاق';b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    b.onclick=e=>{e.preventDefault();e.stopPropagation();closeCard()};const m=cv.querySelector('.minb');if(m&&m.parentNode){if(m.classList.contains('abs')){m.after(b);b.classList.add('abs')}else m.parentNode.appendChild(b)}else{b.classList.add('abs');cv.prepend(b)}}
  function ensure(el){ens0(el);ensureX(el)}
  function ens0(el){if(el.hidden||el.querySelector('.minb'))return;
    if(el.id==='card'){if(document.body.dataset.view==='home'){if(document.body.classList.contains('driving'))return;const b=btn(el);b.classList.add('hm');el.querySelector('#cv').prepend(b);return}const h=el.querySelector('#cv .thead');
      if(h){const x=h.querySelector(':scope>.ib:last-of-type');x?h.insertBefore(btn(el),x):h.appendChild(btn(el))}
      else{const b=btn(el);b.classList.add('abs');el.querySelector('#cv').prepend(b)}return}
    if(el.id==='res'){const h=el.querySelector('.ansh');if(!h)return;const x=h.querySelector('#ansX');x?h.insertBefore(btn(el),x):h.appendChild(btn(el));return}
    const m=el.querySelector('.mcard');if(m){const b=btn(el);b.classList.add('abs');m.prepend(b)}}
  const els=[document.getElementById('card'),document.getElementById('res'),document.getElementById('instModal'),document.getElementById('joinModal')].filter(Boolean);
  let lastView=document.body.dataset.view;
  const mo=new MutationObserver(()=>{const v=document.body.dataset.view;
    if(v!==lastView){lastView=v;const c=document.getElementById('card');if(c)restore(c)}
    els.forEach(el=>{if(el.hidden&&pills.has(el))restore(el);if(pills.has(el)&&!el.classList.contains('mzd'))el.classList.add('mzd');ensure(el);if(pills.has(el)){const sp=pills.get(el).querySelector('span');if(sp)sp.textContent=titleOf(el)}})});
  els.forEach(el=>mo.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']}));
  mo.observe(document.body,{attributes:true,attributeFilter:['data-view']});
  els.forEach(ensure);
})();

// لوحة الطبقات: زر إغلاق
(function(){const l=document.getElementById('lay');if(!l||l.querySelector('.layx'))return;const b=document.createElement('button');b.type='button';b.className='ib sm layx';b.setAttribute('aria-label','إغلاق الطبقات');b.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';b.onclick=()=>{l.hidden=true};l.prepend(b)})();
