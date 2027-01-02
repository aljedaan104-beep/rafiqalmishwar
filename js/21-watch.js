(function(){
  const NS='http://www.w3.org/2000/svg',K=[21.422487,39.826206];
  const el=document.createElement('div');el.id='lux';el.setAttribute('role','button');el.setAttribute('aria-label','الساعة والبوصلة واتجاه القبلة');el.tabIndex=0;
  // خطوط لمعة الميناء (sunburst) وعلامات الحلقة
  let sun='',ticks='',mins='',idx='';
  for(let i=0;i<72;i++){const a=i*5;sun+=`<line x1="100" y1="100" x2="100" y2="24" transform="rotate(${a} 100 100)" stroke="#fff" stroke-opacity="${i%2?.035:.06}" stroke-width="1.6"/>`}
  for(let d=0;d<360;d+=5){const big=d%30===0;if(d%90===0)continue;ticks+=`<line x1="100" y1="${big?5.5:6.5}" x2="100" y2="${big?14:11}" transform="rotate(${d} 100 100)" stroke="url(#lxGold)" stroke-width="${big?1.6:.8}" stroke-linecap="round"/>`;
    if(big)ticks+=`<text x="100" y="19.5" transform="rotate(${d} 100 100)" text-anchor="middle" font-size="5.2" fill="#cdb071" font-family="Readex Pro,sans-serif">${d}</text>`}
  for(let m=0;m<60;m++){if(m%5===0)continue;mins+=`<line x1="100" y1="25" x2="100" y2="27.6" transform="rotate(${m*6} 100 100)" stroke="#d9bc6a" stroke-opacity=".55" stroke-width=".7"/>`}
  for(let h=0;h<12;h++){const a=h*30;if(h===0){idx+=`<g transform="rotate(0 100 100)"><rect x="94.2" y="29" width="4.4" height="15" rx="1" fill="url(#lxGold)"/><rect x="101.4" y="29" width="4.4" height="15" rx="1" fill="url(#lxGold)"/><rect x="95.4" y="31" width="2" height="8" rx="1" fill="#eaf6ff" opacity=".85"/><rect x="102.6" y="31" width="2" height="8" rx="1" fill="#eaf6ff" opacity=".85"/></g>`;continue}
    const w=h%3===0?5.2:3.6,l=h%3===0?13:10;idx+=`<g transform="rotate(${a} 100 100)"><rect x="${100-w/2}" y="29" width="${w}" height="${l}" rx="1" fill="url(#lxGold)"/><rect x="${100-w/4}" y="31" width="${w/2}" height="${l-5}" rx=".8" fill="#eaf6ff" opacity=".8"/></g>`}
  const L=(n,x)=>`<text x="100" y="15.2" transform="rotate(${x} 100 100)" text-anchor="middle" font-size="${n==='ش'?10.5:9}" font-weight="700" fill="${n==='ش'?'#ff6b5a':'url(#lxGold)'}" font-family="Readex Pro,Tajawal,sans-serif">${n}</text>`;
  el.innerHTML=`<svg viewBox="0 0 200 200" aria-hidden="true"><defs>
    <linearGradient id="lxGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbefc4"/><stop offset=".28" stop-color="#d9bc6a"/><stop offset=".5" stop-color="#8f6d2b"/><stop offset=".72" stop-color="#ecd690"/><stop offset="1" stop-color="#b48a3a"/></linearGradient>
    <linearGradient id="lxCase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3cf"/><stop offset=".35" stop-color="#d4b25e"/><stop offset=".55" stop-color="#7d5d22"/><stop offset=".8" stop-color="#e3c97f"/><stop offset="1" stop-color="#9a7430"/></linearGradient>
    <radialGradient id="lxDial" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#2a3d7a"/><stop offset=".55" stop-color="#152154"/><stop offset="1" stop-color="#070c24"/></radialGradient>
    <radialGradient id="lxCer" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#1b2347"/><stop offset="1" stop-color="#05081a"/></radialGradient>
    <linearGradient id="lxGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="lxGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="lxSh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.4" stdDeviation="1.1" flood-color="#000" flood-opacity=".55"/></filter></defs>
   <circle cx="100" cy="100" r="99.5" fill="url(#lxCase)"/><circle cx="100" cy="100" r="97" fill="none" stroke="#5c4316" stroke-width=".8" opacity=".6"/>
   <g id="lxRing"><circle cx="100" cy="100" r="96" fill="url(#lxCer)"/>${ticks}${L('ش',0)}${L('ق',90)}${L('ج',180)}${L('غ',270)}
</g>
   <circle cx="100" cy="100" r="79.5" fill="none" stroke="url(#lxGold)" stroke-width="1.6"/>
   <circle cx="100" cy="100" r="78.6" fill="url(#lxDial)"/><g>${sun}</g><circle cx="100" cy="100" r="78.6" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>
   ${mins}<g filter="url(#lxSh)">${idx}</g>
   <text x="100" y="62" text-anchor="middle" font-size="8.6" font-weight="700" fill="url(#lxGold)" font-family="Readex Pro,Tajawal,sans-serif">رفيق</text>
   <text x="100" y="70" text-anchor="middle" font-size="4.2" letter-spacing="1.6" fill="#cdb071" font-family="Cinzel,serif">4TH SPACE</text>
   <rect x="85" y="128" width="30" height="11" rx="5.5" fill="#05081a" stroke="url(#lxGold)" stroke-width=".7"/><text id="lxDeg" x="100" y="136.2" text-anchor="middle" font-size="7" font-weight="700" fill="#f3e6bd" font-family="Readex Pro,sans-serif">—</text>
   <text id="lxQt" x="100" y="148" text-anchor="middle" font-size="5.2" fill="#cdb071" font-family="Readex Pro,Tajawal,sans-serif"></text>
   <path d="M100 1.2 l3.6 5.4 h-7.2z" fill="#ff6b5a" stroke="#fff" stroke-width=".5"/>
   <g id="lxQg"><g id="lxQ"><circle cx="100" cy="12" r="8.2" fill="#05081a" stroke="url(#lxGold)" stroke-width="1.2"/>
     <rect x="95.4" y="7.6" width="9.2" height="9" rx="1.1" fill="#0b0b0b" stroke="#e9d28f" stroke-width=".7"/><rect x="95.4" y="9.6" width="9.2" height="1.7" fill="url(#lxGold)"/>
     <path d="M100 21.6 l3 4.4 h-6z" fill="url(#lxGold)"/></g></g>
   <g filter="url(#lxSh)">
     <g id="lxH"><path d="M100 58 L104.2 100 L100 108 L95.8 100 Z" fill="url(#lxGold)"/><path d="M100 64 L101.6 98 L100 101 L98.4 98 Z" fill="#eaf6ff" opacity=".85"/></g>
     <g id="lxM"><path d="M100 36 L103.2 100 L100 110 L96.8 100 Z" fill="url(#lxGold)"/><path d="M100 42 L101.3 98 L100 101 L98.7 98 Z" fill="#eaf6ff" opacity=".85"/></g>
     <g id="lxS"><rect x="99.35" y="28" width="1.3" height="94" rx=".6" fill="#e9d28f"/><circle cx="100" cy="116" r="3.6" fill="none" stroke="#e9d28f" stroke-width="1.2"/><path d="M100 28 l1.6 6 h-3.2z" fill="#ff6b5a"/></g>
     <circle cx="100" cy="100" r="5" fill="url(#lxGold)"/><circle cx="100" cy="100" r="1.8" fill="#1b2347"/></g>
   <ellipse cx="78" cy="62" rx="62" ry="40" transform="rotate(-28 78 62)" fill="url(#lxGlass)" pointer-events="none"/>
  </svg>`;
  document.body.appendChild(el);
  const info=document.createElement('div');info.id='luxInfo';info.hidden=true;document.body.appendChild(info);
  const $q=id=>el.querySelector('#'+id),R=$q('lxRing'),Q=$q('lxQ'),H=$q('lxH'),M=$q('lxM'),S=$q('lxS'),D=$q('lxDeg'),QT=$q('lxQt');
  const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
  function myLL(){try{const p=window.__me;if(p)return[p.lat!=null?p.lat:p[0],p.lng!=null?p.lng:p[1]]}catch(e){}return null}
  function bearing(a,b){const f1=rad(a[0]),f2=rad(b[0]),dl=rad(b[1]-a[1]);return(deg(Math.atan2(Math.sin(dl)*Math.cos(f2),Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl)))+360)%360}
  function dist(a,b){const f1=rad(a[0]),f2=rad(b[0]),df=rad(b[0]-a[0]),dl=rad(b[1]-a[1]);const h=Math.sin(df/2)**2+Math.cos(f1)*Math.cos(f2)*Math.sin(dl/2)**2;return 6371*2*Math.asin(Math.sqrt(h))}
  const DIRS=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'],dirAr=h=>DIRS[Math.round(h/45)%8];
  let shown=0,qWas=false,big=false,lastInfoSecond=-1,lastQKey="",lastQ=0;const SZ={min:72,max:520,step:24};const szMax=()=>Math.max(SZ.min,Math.min(SZ.max,innerWidth-12,(document.body.clientHeight||innerHeight)-12));let size=Math.min(szMax(),Math.max(SZ.min,+localStorage.getItem('rafiq.luxs')||104));
  el.style.setProperty('--s',size+'px');
  // الاتجاه: من بوصلة الجوال، وإذا تمشي بسيارة نعتمد اتجاه السير من GPS (حديد السيارة يخرّب البوصلة)
  const C=window.__cmp;
  // الكمبيوتر ما فيه بوصلة: بعض الأجهزة ترسل قراءة اتجاه وهمية، فنتجاهلها، ونخليك تحدد وين تواجه شاشتك بنفسك
  const DESK=matchMedia('(hover:hover) and (pointer:fine)').matches&&!('ontouchstart' in window)&&!(navigator.maxTouchPoints>0);
  const readDeskHead=()=>{try{const v=localStorage.getItem('rafiq.deskHead');return v===null||v===''||isNaN(+v)?null:((+v%360)+360)%360}catch(_){return null}};let manualHead=readDeskHead();const deskHead=()=>manualHead;addEventListener('storage',e=>{if(e.key==='rafiq.deskHead'||e.key===null)manualHead=readDeskHead()});
  let hsrc='';function headNow(){try{if(DESK){const m=deskHead();if(m!=null){hsrc='man';return m}hsrc='';return null}
      const sp=+window.mySpd||0,d=window.__drvRef&&__drvRef(),c=C&&C.get();
      if(d&&typeof d.head==='number'&&!isNaN(d.head)&&sp>2.5){hsrc='gps';return d.head}
      if(c&&typeof c.head==='number'&&c.src){hsrc='mag';return c.head}}catch(e){}hsrc='';return null}
  function sensOn(){try{if(C&&!C.on())C.start()}catch(e){}try{C&&C.geo()}catch(e){}}
  // أندرويد: البوصلة تشتغل على طول. آيفون: يحتاج أول لمسة منك عشان يطلب الإذن
  const needAsk=window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function';
  setTimeout(()=>{try{C&&C.listen()}catch(e){}if(!needAsk)sensOn()},1500);
  const firstTap=()=>{sensOn();let ok=false;try{ok=C&&C.on()}catch(e){}if(ok){removeEventListener('click',firstTap,true);removeEventListener('touchend',firstTap,true)}};
  addEventListener('click',firstTap,true);addEventListener('touchend',firstTap,true);
  const period=()=>el.hidden||document.hidden||['bsl','set'].includes(document.body.dataset.view)?0:el.classList.contains('mini')?1000:100;
  const ticker=RafiqRuntime.createTicker({period,draw:frame});
  function frame(){if(!period())return;const now=new Date(),ms=now.getMilliseconds(),s=now.getSeconds()+ms/1000,m=now.getMinutes()+s/60,h=(now.getHours()%12)+m/60;
    H.setAttribute('transform',`rotate(${h*30} 100 100)`);M.setAttribute('transform',`rotate(${m*6} 100 100)`);S.setAttribute('transform',`rotate(${s*6} 100 100)`);
    const hd=headNow(),tgt=hd==null?0:-hd;let d=((tgt-shown)%360+540)%360-180;shown+=d*(period()===1000?1:.60);R.setAttribute('transform',`rotate(${shown} 100 100)`);
    const me=myLL()||[24.7136,46.6753],key=me.join(',');if(key!==lastQKey){lastQKey=key;lastQ=bearing(me,K)}const qb=lastQ;Q.setAttribute('transform',`rotate(${shown+qb} 100 100)`);
    D.textContent=hd==null?'N':Math.round(hd)+'°'+(hsrc==='gps'?' 🚗':'');
    let rel=hd==null?null:((qb-hd)%360+540)%360-180;const ok=rel!=null&&Math.abs(rel)<4;el.classList.toggle('qok',ok);
    QT.textContent=rel==null?'القبلة '+Math.round(qb)+'°':ok?'أنت على القبلة':'القبلة '+(rel>0?'يمين ':'يسار ')+Math.abs(Math.round(rel))+'°';
    if(ok&&!qWas){try{navigator.vibrate&&navigator.vibrate([30,40,30])}catch(e){}}qWas=ok;
    if(big&&!info.hidden&&(Math.floor(+now/1000)!==lastInfoSecond||!info.dataset.t)&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#luxInfo select'))){lastInfoSecond=Math.floor(+now/1000);info.dataset.t=1;paintInfo(hd,qb,rel,me)}
  }
  function paintInfo(hd,qb,rel,me){const km=Math.round(dist(me,K));const pos=!!myLL();
    const DIRS8=[['0','الشمال'],['45','الشمال الشرقي'],['90','الشرق'],['135','الجنوب الشرقي'],['180','الجنوب'],['225','الجنوب الغربي'],['270','الغرب'],['315','الشمال الغربي']],dh=deskHead();
    info.innerHTML=(DESK?`<div>💻 الكمبيوتر ما فيه بوصلة، فما يعرف وين تواجه شاشتك. ${dh==null?'الحين <b>الشمال فوق</b>، وعلامة الكعبة على اتجاه القبلة من الشمال.':'حددت إن شاشتك تواجه <b>'+dirAr(dh)+'</b>، والساعة تدور على كذا.'}</div>
      <div class="row"><label style="flex:1;display:grid;gap:4px;font-size:12px">وأنت قدام الشاشة، وجهك على:<select data-x="dh" style="min-height:34px;border-radius:9px;font:inherit">${'<option value="">ما أدري (الشمال فوق)</option>'+DIRS8.map(([v,n])=>`<option value="${v}"${dh!=null&&Math.round(dh)==+v?' selected':''}>${n}</option>`).join('')}</select></label></div>
      <div style="font-size:11.5px;opacity:.8">تعرفها من بوصلة جوالك: وقّف قدام الشاشة وشوف وين يأشر الجوال.</div>`
     :hd==null?'<div>🧭 البوصلة <b>متوقفة</b>. اضغط «شغّل البوصلة» عشان تدور الحلقة مع جوالك.</div>':`<div>🧭 اتجاهك: <b>${Math.round(hd)}°</b> ${dirAr(hd)}${hsrc==='gps'?' <small>(من اتجاه سيرك)</small>':''}</div>`)+
      `<div class="q">🕋 القبلة: <b>${Math.round(qb)}°</b>${rel==null?'':Math.abs(rel)<4?' <span class="ok">· أنت متجه لها ✓</span>':' · لف '+(rel>0?'يمين':'يسار')+' '+Math.abs(Math.round(rel))+'°'}</div>`+
      `<div>📍 مكة المكرمة: <b>${km.toLocaleString('ar-SA')}</b> كم${pos?'':' (تقريبي، موقعك ما تحدد)'}</div>`+
      (hd==null&&!DESK?'<div class="row"><button class="pri" data-x="sens">شغّل البوصلة</button></div>':'')+
      `<div class="row"><button class="sz" data-x="minus" aria-label="صغّر الساعة" ${size<=SZ.min?'disabled':''}>−</button><button class="sz" data-x="plus" aria-label="كبّر الساعة" ${size>=szMax()?'disabled':''}>+</button><button data-x="mini">تصغير لأيقونة</button><button data-x="close">إغلاق</button></div>`;
    const sel=info.querySelector('select[data-x="dh"]');if(sel){sel.onclick=e=>e.stopPropagation();sel.onchange=()=>{try{if(sel.value==='')localStorage.removeItem('rafiq.deskHead');else localStorage.setItem('rafiq.deskHead',sel.value)}catch(e){}manualHead=readDeskHead();info.dataset.t='';window.use&&use('watch_deskhead')}}
    info.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();const x=b.dataset.x;if(x==='sens'){sensOn();info.dataset.t=''}else if(x==='close')setBig(false);else if(x==='mini'){setBig(false);setMini(true)}else if(x==='plus'||x==='minus'){setSize(size+(x==='plus'?SZ.step:-SZ.step))}})}
  function place(){const r=el.getBoundingClientRect();let x=r.left,y=r.bottom+8;if(y+150>innerHeight)y=Math.max(8,r.top-160);x=Math.min(Math.max(8,x),innerWidth-244);info.style.left=x+'px';info.style.top=y+'px'}
  function setBig(v){big=v;info.hidden=!v;info.dataset.t='';if(v){window.use&&use('watch_open');place();sensOn()}}
  function setSize(v){size=Math.min(szMax(),Math.max(SZ.min,v));el.style.setProperty('--s',size+'px');try{localStorage.setItem('rafiq.luxs',String(size))}catch(e){}
    info.dataset.t='';setTimeout(()=>{fit();if(big)place()},380);window.use&&use('watch_size')}
  function fit(){const r=el.getBoundingClientRect();let x=r.left,y=r.top;const nx=Math.min(Math.max(6,x),innerWidth-r.width-6),ny=Math.min(Math.max(6,y),innerHeight-r.height-6);
    if(nx!==x||ny!==y){el.style.setProperty('left',nx+'px','important');el.style.setProperty('top',ny+'px','important');el.style.setProperty('right','auto','important');el.style.setProperty('bottom','auto','important')}}
  function setMini(v){el.classList.toggle('mini',v);try{localStorage.setItem('rafiq.luxm',v?'1':'0')}catch(e){}if(v){big=false;info.hidden=true}setTimeout(fit,380);ticker.sync();window.use&&use(v?'watch_mini':'watch_restore')}
  // الساعة دائماً موجودة: الإخفاء القديم صار تصغير لأيقونة
  window.luxShow=v=>setMini(!v);window.luxSize=d=>setSize(size+d*SZ.step);
  const mb=document.createElement('button');mb.id='luxMin';mb.type='button';mb.setAttribute('aria-label','تصغير الساعة');mb.title='تصغير';
  mb.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 12h12"/></svg>';
  mb.addEventListener('click',e=>{e.stopPropagation();setBig(false);setMini(true)});el.appendChild(mb);
  el.addEventListener('click',()=>{if(el.classList.contains('mini')){setMini(false);return}setBig(!big)});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setBig(!big)}});
  addEventListener('resize',()=>{if(big)place()});
  document.addEventListener('visibilitychange',ticker.sync);new MutationObserver(ticker.sync).observe(document.body,{attributes:true,attributeFilter:['data-view']});
  el.hidden=false;// 35.8: الساعة صغيرة افتراضياً (أيقونة)، وتكبر لما تضغطها. مرة وحدة نصغّرها للكل، وبعدها يبقى اختيار المستخدم
  try{if(!localStorage.getItem('rafiq.luxm2')){localStorage.setItem('rafiq.luxm2','1');localStorage.setItem('rafiq.luxm','1')}}catch(e){}
  if(localStorage.getItem('rafiq.luxm')==='1')el.classList.add('mini');

  // التكبير باليد: بإصبعين (قرصة) أو بسحب المقبض الذهبي في الزاوية، لحد 520 نقطة أو عرض الشاشة
  const grip=document.createElement('button');grip.id='luxGrip';grip.type='button';grip.setAttribute('aria-label','اسحب لتكبير أو تصغير الساعة');grip.title='اسحب للتكبير';
  grip.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M8 20h12V8M20 20 9 9"/></svg>';el.appendChild(grip);
  const pts=new Map();let rs=null,noClick=false;
  function liveSize(v,anchor){v=Math.round(Math.min(szMax(),Math.max(SZ.min,v)));const r=el.getBoundingClientRect();let x=r.left,y=r.top;
    if(anchor==='c'){x=r.left+r.width/2-v/2;y=r.top+r.height/2-v/2}
    x=Math.min(Math.max(6,x),innerWidth-v-6);y=Math.min(Math.max(6,y),(document.body.clientHeight||innerHeight)-v-6);
    size=v;el.style.setProperty('--s',v+'px');const st=el.style;st.setProperty('left',x+'px','important');st.setProperty('top',y+'px','important');st.setProperty('right','auto','important');st.setProperty('bottom','auto','important')}
  function rsEnd(){if(!rs)return;rs=null;el.classList.remove('sizing');noClick=true;setTimeout(()=>noClick=false,350);
    try{localStorage.setItem('rafiq.luxs',String(size));const r=el.getBoundingClientRect();localStorage.setItem('rafiq.pos.lux',JSON.stringify({x:r.left/innerWidth,y:r.top/innerHeight}))}catch(e){}
    info.dataset.t='';if(big)place();window.use&&use('watch_resize')}
  el.addEventListener('pointerdown',e=>{if(el.classList.contains('mini'))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(e.target.closest&&e.target.closest('#luxGrip')){rs={k:'g',x:e.clientX,y:e.clientY,s:size};el.classList.add('sizing');try{grip.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();e.stopImmediatePropagation();return}
    if(pts.size===2){const[a,b]=[...pts.values()];rs={k:'p',d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:size};el.classList.add('sizing');e.stopImmediatePropagation()}},true);
  el.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!rs)return;e.preventDefault();e.stopImmediatePropagation();
    if(rs.k==='g')liveSize(rs.s+((e.clientX-rs.x)+(e.clientY-rs.y))/2,'tl');
    else if(pts.size>=2){const[a,b]=[...pts.values()];liveSize(rs.s*Math.hypot(a.x-b.x,a.y-b.y)/rs.d,'c')}},true);
  const pend=e=>{pts.delete(e.pointerId);if(rs&&(rs.k==='g'||pts.size<2)){e.stopImmediatePropagation();rsEnd()}};
  el.addEventListener('pointerup',pend,true);el.addEventListener('pointercancel',pend,true);
  el.addEventListener('click',e=>{if(noClick||e.target.closest&&e.target.closest('#luxGrip')){e.preventDefault();e.stopImmediatePropagation()}},true);
  el.addEventListener('wheel',e=>{if(el.classList.contains('mini')||!e.ctrlKey&&!e.altKey)return;e.preventDefault();liveSize(size*(e.deltaY<0?1.08:1/1.08),'c');clearTimeout(el._wt);el._wt=setTimeout(()=>{rs={};rsEnd()},300)},{passive:false});
  addEventListener('resize',()=>{if(size>szMax())setSize(szMax())});
  if(window.makeDrag)makeDrag(el,'rafiq.pos.lux');
  new MutationObserver(()=>{if(big)place()}).observe(el,{attributes:true,attributeFilter:['style']});
  // الساعة ما تختفي تحت زر ☰ أو البحث أو الأزرار اللي فوق: إذا تداخلت معها ننزلها تحتها
  function unclash(){if(el.hidden||document.body.classList.contains('driving'))return;
    for(let n=0;n<4;n++){const r=el.getBoundingClientRect();if(!r.width)return;let hit=null;
      for(const o of document.querySelectorAll('#hamb,.mwx,.top,.fabs')){if(o===el)continue;const s=getComputedStyle(o);if(s.display==='none'||s.visibility==='hidden')continue;const q=o.getBoundingClientRect();
        if(q.width&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top){hit=q;break}}
      if(!hit)return;const nt=Math.min(innerHeight-r.height-90,hit.bottom+10);if(nt<=r.top)return;el.style.top=nt+'px';el.style.bottom='auto'}}
  // وقت القيادة: لوحة القيادة فوق، فإذا الساعة تحتها ننزّلها تحت اللوحة مؤقتاً (بدون ما نغيّر مكانها المحفوظ)، وترجع لمكانها بعد القيادة
  function drvClash(){const d=document.getElementById('drive'),on=document.body.classList.contains('driving')&&d&&!d.hidden;
    const clr=()=>{el.style.translate='';el.style.scale='';el.style.transformOrigin=''};
    if(!on||el.hidden){if(el.style.translate||el.style.scale)clr();return}
    clr();const r=el.getBoundingClientRect(),q=d.getBoundingClientRect();if(!r.width||!q.height)return;
    // اللي ما نبي الساعة تغطيه وقت القيادة: اللوحة، والمايك، وزر موقعي، وأزرار الخريطة
    const obs=[q,...[...document.querySelectorAll('#dvVoice,.locfab,#locBtn,.fabs,#minDock .mzpill,#hamb')].filter(o=>{const st=getComputedStyle(o);return!o.hidden&&st.display!=='none'&&st.visibility!=='hidden'}).map(o=>o.getBoundingClientRect()).filter(x=>x.width)];
    const hits=(x,y,w,h)=>obs.some(o=>x<o.right&&x+w>o.left&&y<o.bottom&&y+h>o.top);
    if(!hits(r.left,r.top,r.width,r.height))return;
    const H=innerHeight,W=innerWidth,top0=q.bottom+10;
    // نجرب نفس الحجم تحت اللوحة، وبعدين نصغّرها شوي شوي، يمين أو يسار، لين نلقى مكان فاضي
    for(let k=10;k>=3;k--){const sc=k/10,w=r.width*sc,h=r.height*sc;
      for(const x of[r.left,W-w-8,8])for(let y=Math.max(top0,Math.min(r.top,H-h-8));y+h<=H-8;y+=12){if(!hits(x,y,w,h)){el.style.transformOrigin='0 0';if(sc<1)el.style.scale=String(sc);el.style.translate=Math.round(x-r.left)+'px '+Math.round(y-r.top)+'px';return}}}
    el.style.transformOrigin='0 0';el.style.scale='.3';el.style.translate=Math.round(8-r.left)+'px '+Math.round(top0-r.top)+'px'}
  let clashT=0;function scheduleClash(){if(clashT)return;clashT=setTimeout(()=>{clashT=0;if(!document.hidden)drvClash()},80)}
  window.luxDrvClash=drvClash;new MutationObserver(scheduleClash).observe(document.body,{attributes:true,attributeFilter:['class']});
  {const d=document.getElementById('drive');if(d){new MutationObserver(scheduleClash).observe(d,{attributes:true,childList:true,subtree:true});try{new ResizeObserver(scheduleClash).observe(d)}catch(e){}}}
  addEventListener('resize',()=>setTimeout(drvClash,200));
  window.luxUnclash=unclash;setTimeout(unclash,900);setTimeout(unclash,2500);
  // فحص ذاتي: إذا الساعة طلعت برا الشاشة نرجعها، وإذا شي يغطيها نرفعها فوقه. وعلى جوال المالك نحفظ موجزاً فنياً محلياً للمراجعة قبل الإرسال الاختياري
  function selfCheck(send){try{if(el.hidden||document.body.dataset.view!=='home'||document.body.classList.contains('driving'))return;
    let r=el.getBoundingClientRect();if(r.right<20||r.bottom<20||r.left>innerWidth-20||r.top>innerHeight-20){el.style.left='12px';el.style.top='';el.style.right='';el.style.bottom='';try{localStorage.removeItem('rafiq.pos.lux')}catch(e){}unclash();r=el.getBoundingClientRect()}
    const c=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2),cov=c&&!el.contains(c)?(c.id||c.tagName)+'.'+String(c.className&&c.className.baseVal!=null?c.className.baseVal:c.className).slice(0,40):'';
    if(cov)el.style.zIndex='1320';
    if(send&&localStorage.getItem('rafiq.owner')==='1'){const cs=getComputedStyle(el),d={r:[r.left,r.top,r.width,r.height].map(Math.round),vw:[innerWidth,innerHeight],op:cs.opacity,vis:cs.visibility,dis:cs.display,z:cs.zIndex,mini:el.classList.contains('mini'),covered:!!cov};
      // Preserve the diagnostic locally; sending it requires explicit review in Suggestions.
      LS.set('rafiq.luxdiag',JSON.stringify(d))}}catch(e){}}
  setTimeout(()=>selfCheck(true),3500);setTimeout(()=>selfCheck(false),8000);addEventListener('resize',()=>setTimeout(unclash,200));
  el.addEventListener('transitionend',unclash);
  {const h=document.getElementById('hamb');if(h)new MutationObserver(()=>setTimeout(unclash,50)).observe(h,{attributes:true,attributeFilter:['style']})}
  ticker.sync();
})();
