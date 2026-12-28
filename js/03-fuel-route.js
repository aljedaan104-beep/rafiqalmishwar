// رفيق المشوار: حاسبة الوقود وبطاقة المشوار
// ================= حاسبة الوقود: هل يكفيك البنزين للمسار؟ ووين آخر محطة على طريقك =================
const fu={open:false,how:LS.get('rafiq.fhow','km'),km:+LS.get('rafiq.frange','0')||0,g:+LS.get('rafiq.fgauge','0.5')||0.5,tank:+LS.get('rafiq.ftank','70')||70,st:null,stKey:'',busy:false};
function routeGeo(){if(mode==='car'&&cur.routes&&cur.routes.length){const r=cur.routes[cur.sel||0];return r&&r.geo}if(poly){return poly.getLatLngs().map(p=>[p.lat,p.lng])}return pts}
function fuRange(){return fu.how==='km'?fu.km:Math.round(fu.tank*fu.g/(jc.cons*(mode==='bar'?1.4:1))*100)}
function fuNeed(){const d=(cur.dist||cur.line||0)/1000;return d}
function fuPaint(){const B=$('fuelBox');if(!B)return;const show=(mode==='car'||mode==='bar')&&pts.length>1;B.hidden=!show;if(!show)return;
  const need=fuNeed(),rng=fuRange(),f=mode==='bar'?1.4:1;
  let v='';if(rng>0&&need>0){const left=rng-need;v=left>=need*0.2&&left>=30?`<div class="fuv ok">✅ يكفيك، ويبقى لك تقريباً ${Math.round(left)} كم</div>`:left>=0?`<div class="fuv warn">⚠️ على الحد: يبقى لك ${Math.round(left)} كم بس. اتزوّد قبل لا تطلع</div>`:`<div class="fuv bad">❌ ما يكفي: ناقصك تقريباً ${Math.round(-left)} كم. لازم تتزوّد في الطريق</div>`}
  B.innerHTML=`<button class="fuh" id="fuT" type="button" aria-expanded="${fu.open}"><span>⛽ يكفي البنزين؟</span><small>${rng?'يمشي فيك '+rng+' كم · المسار '+Math.round(need)+' كم':'اضغط وحدد كم يمشي فيك'}</small><i>${fu.open?'▲':'▼'}</i></button>${v}
   ${fu.open?`<div class="fub"><div class="seg"><button data-fh="km" aria-pressed="${fu.how==='km'}">أعرف كم يمشي</button><button data-fh="g" aria-pressed="${fu.how==='g'}">حسب العدّاد</button></div>
     ${fu.how==='km'?`<label class="ful"><span>كم كيلو يمشي فيك الحين؟ (من شاشة السيارة)</span><input class="in" id="fuKm" type="number" inputmode="numeric" min="0" max="2000" value="${fu.km||''}" placeholder="مثلاً 420"></label>`
      :`<div class="seg">${[[.25,'ربع'],[.5,'نص'],[.75,'ثلاث أرباع'],[1,'مليان']].map(([x,t])=>`<button data-fg="${x}" aria-pressed="${fu.g===x}">${t}</button>`).join('')}</div><label class="ful"><span>سعة الخزان (لتر)</span><input class="in" id="fuTank" type="number" inputmode="numeric" min="20" max="250" value="${fu.tank}"></label><p class="fine">الاستهلاك ${jc.cons} لتر/100 كم${mode==='bar'?' ×1.4 للرمل والترابي':''}. تغيّره من «الوقود» في بطاقة الطريق.</p>`}
     <button class="btn" id="fuSt" type="button"${fu.busy?' disabled':''}>${fu.busy?'جاري البحث عن المحطات…':'⛽ وين المحطات على طريقي؟'}</button><div id="fuList">${fuListHtml(rng)}</div>
     <p class="fine">تقدير تقريبي. في البر خذ احتياط ٢٠٪ على الأقل، والاستهلاك في الرمل أعلى بكثير.</p></div>`:''}`;
  $('fuT').onclick=()=>{fu.open=!fu.open;fuPaint()};
  B.querySelectorAll('[data-fh]').forEach(b=>b.onclick=()=>{fu.how=b.dataset.fh;LS.set('rafiq.fhow',fu.how);fuPaint()});
  B.querySelectorAll('[data-fg]').forEach(b=>b.onclick=()=>{fu.g=+b.dataset.fg;LS.set('rafiq.fgauge',String(fu.g));fuPaint()});
  const k=$('fuKm');if(k)k.onchange=()=>{fu.km=Math.max(0,Math.min(2000,+k.value||0));LS.set('rafiq.frange',String(fu.km));fuPaint()};
  const t=$('fuTank');if(t)t.onchange=()=>{fu.tank=Math.max(20,Math.min(250,+t.value||70));LS.set('rafiq.ftank',String(fu.tank));fuPaint()};
  const sb=$('fuSt');if(sb)sb.onclick=fuStations;
  B.querySelectorAll('[data-fst]').forEach(b=>b.onclick=()=>{const x=fu.st[+b.dataset.fst];if(x){map.setView([x.la,x.ln],14);cmpOpen([x.la,x.ln],x.n)}})}
function fuListHtml(rng){if(!fu.st)return'';const key=pts.map(p=>p.join()).join('|')+mode;if(fu.stKey!==key)return'';
  if(!fu.st.length)return'<p class="fuv warn">⚠️ ما لقيت محطات مسجّلة قريبة من طريقك (لين ٣ كم). اتزوّد قبل ما تطلع.</p>';
  const lim=rng?rng*0.8:Infinity;const reach=fu.st.filter(x=>x.at<=lim);const last=reach.length?reach[reach.length-1]:null;const end=fu.st[fu.st.length-1];
  return (last?`<div class="fuv ok">⛽ آخر محطة توصلها بأمان: <b>${esc(last.n)}</b> عند كيلو ${Math.round(last.at)}</div>`:rng?'<div class="fuv bad">❌ ما فيه محطة توصلها ببنزينك الحالي، اتزوّد قبل ما تطلع</div>':'')
   +`<div class="fus">${fu.st.slice(0,12).map((x,i)=>`<button type="button" data-fst="${i}"${last===x?' class="on"':''}><b>${esc(x.n)}</b><small>كيلو ${Math.round(x.at)} من المسار${x.off>300?' · تبعد عن الطريق '+fmtD(x.off):''}</small><span>🧭</span></button>`).join('')}</div>`
   +(end&&end!==last?`<p class="fine">آخر محطة على كامل المسار: ${esc(end.n)} عند كيلو ${Math.round(end.at)}.</p>`:'')}
async function fuStations(){const g=routeGeo();if(!g||g.length<2)return;fu.busy=true;fuPaint();
  // نبسّط المسار لنقاط كل ~5 كم عشان الاستعلام يكون خفيف
  const sp=[g[0]];let acc=0;for(let i=1;i<g.length;i++){acc+=hav(g[i-1],g[i]);if(acc>5000||i===g.length-1){sp.push(g[i]);acc=0}}
  const line=sp.slice(0,200).map(p=>p[0].toFixed(5)+','+p[1].toFixed(5)).join(',');
  const els=await overpass(`[out:json][timeout:25];node["amenity"="fuel"](around:3000,${line});out body 200;`);fu.busy=false;
  if(!els){toast('ما قدرت أجيب المحطات الحين، جرّب بعد شوي');fuPaint();return}
  const cum=[0];for(let i=1;i<g.length;i++)cum.push(cum[i-1]+hav(g[i-1],g[i]));
  const step=Math.max(1,Math.floor(g.length/1500));
  fu.st=els.map(e=>{let bi=0,bd=Infinity;for(let i=0;i<g.length;i+=step){const d=hav(g[i],[e.lat,e.lon]);if(d<bd){bd=d;bi=i}}const t=e.tags||{};return{n:t['name:ar']||t.name||t.brand||'محطة وقود',la:e.lat,ln:e.lon,at:cum[bi]/1000,off:bd}}).sort((a,b)=>a.at-b.at);
  fu.stKey=pts.map(p=>p.join()).join('|')+mode;fuPaint()}

// سهم «المزيد»: يظهر إذا فيه خيارات تحت ما تبين، ويصير «للأعلى» إذا وصلت آخر اللوحة
{const c=$('card'),m=$('cMore'),t=m.querySelector('span');
  const upd=()=>{const over=c.scrollHeight-c.clientHeight>24;if(!over){m.hidden=true;return}m.hidden=false;const end=c.scrollTop+c.clientHeight>=c.scrollHeight-12;m.classList.toggle('up',end);t.textContent=end?'للأعلى':'المزيد'};
  c.addEventListener('scroll',upd,{passive:true});new ResizeObserver(upd).observe(c);new MutationObserver(()=>requestAnimationFrame(upd)).observe($('cv'),{childList:true,subtree:true});
  $('cMoreB').onclick=()=>{if(m.classList.contains('up'))c.scrollTo({top:0,behavior:'smooth'});else c.scrollBy({top:c.clientHeight*.7,behavior:'smooth'})};upd()}
// اختيار طريق من الخريطة: يحدده ويفتح تفاصيله في اللوحة
function pickRoute(j){if(j!==cur.sel)selRoute(j,tok);const r=cur.routes[j];toast('اخترت المسار '+(j+1)+' · '+fmtT(rStats(r).dur)+' · '+fmtD(r.dist));
  setTimeout(()=>{const el=document.querySelector('#rtList .rc[data-i="'+j+'"]');if(el)el.scrollIntoView({behavior:'smooth',block:'nearest'})},80)}
async function selRoute(i,my){const r=cur.routes[i];if(!r)return;if(drv.guide&&drv.guide.route!==r)resetGuide();cur.sel=i;cur.dist=r.dist;cur.dur=r.dur;cur.trf=r.live?r:null;cur.trfBusy=false;saveDraft();setTimeout(fuPaint,0);
  if(poly){map.removeLayer(poly);poly=null}altLayer.clearLayers();
  // الطرق البديلة: خط رمادي، ومنطقة لمس عريضة حوله، ورقم ووقت على كل طريق، وأي ضغطة تختاره وتعرض تفاصيله
  const pick=j=>ev=>{L.DomEvent.stopPropagation(ev);pickRoute(j)};
  cur.routes.forEach((o,j)=>{if(j===i)return;const vis=L.polyline(o.geo,{color:'#7d8aa3',weight:6,opacity:.8,lineCap:'round',interactive:false}).addTo(altLayer);
    L.polyline(o.geo,{color:'#000',weight:26,opacity:0,lineCap:'round'}).on('click',pick(j)).on('mouseover',()=>vis.setStyle({color:'#F2B544',weight:8,opacity:1})).on('mouseout',()=>vis.setStyle({color:'#7d8aa3',weight:6,opacity:.8}))
      .bindTooltip('اضغط لاختيار المسار '+(j+1),{sticky:true,direction:'top'}).addTo(altLayer)});
  // نحط رقم كل طريق عند أبعد نقطة فيه عن باقي الطرق (بالبكسل على الشاشة) عشان ما تتراكب الأرقام
  const pxs=cur.routes.map(o=>{const st=Math.max(1,Math.floor(o.geo.length/80));return o.geo.filter((p,k)=>k%st===0).map(p=>map.latLngToLayerPoint(p))});
  const lblAt=j=>{const g=cur.routes[j].geo,st=Math.max(1,Math.floor(g.length/80)),n=pxs[j].length;let best=Math.floor(n/2),bd=-1;
    for(let k=Math.floor(n*.15);k<=Math.ceil(n*.85)&&k<n;k++){const q=pxs[j][k];let md=1e9;pxs.forEach((o,t)=>{if(t!==j)for(const z of o)md=Math.min(md,q.distanceTo(z))});if(md>bd){bd=md;best=k}}
    return g[Math.min(g.length-1,best*st)]};
  if(cur.routes.length>1)cur.routes.forEach((o,j)=>{const m=lblAt(j);
    L.marker(m,{icon:L.divIcon({className:'',html:`<button type="button" class="rbadge${j===i?' on':''}"><b>${j+1}</b>${fmtT(rStats(o).dur)}</button>`,iconSize:null,iconAnchor:[0,0]}),zIndexOffset:j===i?700:600}).on('click',pick(j)).addTo(altLayer)});
  poly=L.polyline(r.geo,{color:'#2a6cf0',weight:7,opacity:.95,lineCap:'round'}).addTo(map);{const pe=poly.getElement&&poly.getElement();if(pe){pe.setAttribute('pathLength','1');pe.classList.remove('rdraw');void pe.getBBox;pe.classList.add('rdraw')}}drawTrf(cur.trf);
  S('dist',fmtDh(r.dist));S('sWalk',fmtT(r.dur||r.dist/13.9));paintTrf();paintRoutes();
  camLayer.clearLayers();S('sCam','…');const cs=await camsOnRoute(r.geo);if(my!==tok||cur.sel!==i)return;
  cur.cams=cs?cs.length:null;cur.camList=cs||null;if(cs&&r.cams==null){r.cams=cs.length;paintRoutes()}if(cs){drawCams(cs);S('sCam',String(cs.length))}else S('sCam','—')}
// ---- مقارنة الطرق بالتفصيل: المسافة والوقت والزحمة والوقود والكاميرات ----
function rStats(r){if(r.st)return r.st;const dur=r.dur||r.dist/13.9,jam=(r.secs||[]).reduce((s,x)=>s+lineLen(r.geo.slice(x.startPointIndex,(x.endPointIndex||x.startPointIndex)+1)),0);
  return r.st={dur,free:r.live?r.free:dur,delay:r.live?r.delay||0:0,jam,avg:r.dist/1000/(dur/3600),lv:r.live?trfLevel(r):null}}
const fuelL=r=>r.dist/1000*jc.cons/100*(1+Math.min(.25,(rStats(r).delay||0)/Math.max(rStats(r).dur,1)*.6));
async function routesCams(rs,my){let s=90,w=180,n=-90,e=-180;rs.forEach(r=>r.geo.forEach(p=>{s=Math.min(s,p[0]);n=Math.max(n,p[0]);w=Math.min(w,p[1]);e=Math.max(e,p[1])}));
  if((n-s)*(e-w)>4){rs.forEach(r=>r.camsNA=true);return paintRoutes()}const all=await fetchCams([s-.005,w-.005,n+.005,e+.005]);if(!all||my!==tok)return;
  rs.forEach(r=>{r.cams=all.filter(c=>{for(let i=1;i<r.geo.length;i++)if(segDist(c.p,r.geo[i-1],r.geo[i])<40)return true;return false}).length});paintRoutes()}
let rtOpen=null,cleanOpen=false;
function paintRoutes(){{const jr=$('jRow');if(jr)jr.hidden=!(mode==='car'&&cur.routes&&cur.routes.length)}const el=$('rtList');if(!el)return;const rs=mode==='car'&&cur.routes||[];el.hidden=!rs.length;if(!rs.length){el.innerHTML='';return}
  const st=rs.map(rStats),fl=rs.map(fuelL),price=FUEL[jc.fuel],best=(f,lo=true)=>{const v=rs.map(f),m=lo?Math.min(...v):Math.max(...v),w=v.map(x=>Math.abs(x-m)<1e-6);return w.filter(Boolean).length===1?w:v.map(()=>false)},
    fast=best((r,i)=>st[i].dur),short=best(r=>r.dist),eco=best((r,i)=>fl[i]),hasC=rs.every(r=>r.cams!=null),fewC=hasC?best(r=>r.cams):rs.map(()=>false),calm=best((r,i)=>st[i].delay+st[i].jam/50);
  const fmin=Math.min(...st.map(x=>x.dur)),dmin=Math.min(...rs.map(r=>r.dist)),lmin=Math.min(...fl);
  const diff=(v,m,f)=>v-m>0.5?`<em class="df">+${f(v-m)}</em>`:'';
  const now=Date.now(),multi=rs.length>1;
  // التوصية: الأسرع إلا إذا كان الفرق بسيط (أقل من 5 د) وفيه طريق أقصر أو أوفر بوضوح
  let rec=st.findIndex(x=>x.dur===fmin);{const alt=rs.map((r,i)=>i).filter(i=>i!==rec&&st[i].dur-fmin<300&&(fl[rec]-fl[i]>.8||(hasC&&rs[rec].cams-rs[i].cams>=2)));if(alt.length)rec=alt[0]}
  const why=i=>{const w=[];if(fast[i])w.push('الأسرع');if(short[i])w.push('الأقصر');if(eco[i])w.push('الأوفر وقود');if(fewC[i]&&multi)w.push('أقل كاميرات');if(calm[i]&&multi&&st.some(x=>x.delay>=120))w.push('أقل زحمة');return w};
  el.innerHTML=`<div class="rth"><span>${multi?rs.length+' طرق · قارن واختر':'تفاصيل الطريق'}</span><button type="button" class="rfuel" id="rFuel">⛽ ${jc.fuel} · ${jc.cons} ل/100كم</button></div>`
   +(rtOpen==='fuel'?`<div class="rfx"><div class="seg">${['91','95'].map(k=>`<button data-fu="${k}" aria-pressed="${jc.fuel===k}">بنزين ${k}</button>`).join('')}</div><label><span>استهلاك سيارتك <b id="rConsV">${jc.cons}</b> لتر لكل 100 كم</span><input type="range" id="rCons" min="5" max="20" step="0.5" value="${jc.cons}"></label></div>`:'')
   +(multi?`<p class="rrec">💡 ننصحك بـ <b>${rs[rec].via&&rs[rec].via.length?'طريق '+esc(rs[rec].via[0]):'المسار '+(rec+1)}</b>${why(rec).length?' لأنه '+why(rec).join(' و'):''}${rec!==st.findIndex(x=>x.dur===fmin)?' والفرق في الوقت بسيط':''}.</p>`:'')
   +rs.map((r,i)=>{const x=st[i],tags=multi?why(i):[],sel=i===cur.sel,open=sel||rtOpen===i;
    return`<div class="rc${sel?' on':''}${i===rec&&multi?' rec':''}" data-i="${i}" role="button" tabindex="0">
      <div class="rch"><span class="rcn">${i+1}</span><span class="rcv"><b>${r.via?(r.via.length?'عبر '+esc(r.via.join('، ')):'طريق مباشر'):'المسار '+(i+1)}</b>${tags.length?`<span class="rtags">${tags.map(t=>`<em>${t}</em>`).join('')}</span>`:''}</span>
        <span class="rct"><b class="num">${fmtT(x.dur)}</b>${multi?diff(x.dur,fmin,v=>fmtT(v)):''}</span></div>
      <div class="rcg">
        <span><small>المسافة</small><b class="num">${fmtD(r.dist)}</b>${multi?diff(r.dist,dmin,v=>fmtD(v)):''}</span>
        <span><small>الوصول</small><b class="num">${clock(now+x.dur*1000)}</b></span>
        <span><small>الوقود</small><b class="num">${fl[i].toFixed(1)} لتر</b><i>${Math.round(fl[i]*price)} ريال${multi&&fl[i]-lmin>=.3?` · +${(fl[i]-lmin).toFixed(1)} لتر`:''}</i></span>
        <span><small>الزحمة</small><b>${x.lv?`<i class="td ${x.lv.c}"></i> ${x.delay>=60?'+'+fmtT(x.delay):'سالك'}`:'—'}</b>${x.jam>200?`<i>${fmtD(x.jam)} زحمة</i>`:''}</span>
        <span><small>كاميرات ساهر</small><b class="num">${r.cams!=null?r.cams:r.camsNA?'—':'…'}</b>${r.camsNA&&r.cams==null?'<i>تظهر في وضع القيادة</i>':''}</span>
        <span><small>متوسط السرعة</small><b class="num">${Math.round(x.avg)} كم/س</b>${r.live?`<i>بدون زحمة ${fmtT(x.free)}</i>`:''}</span>
      </div></div>`}).join('')
   +`<p class="fine">الوقت والزحمة مباشرة من TomTom. الوقود تقريبي حسب استهلاك سيارتك ويزيد مع الزحمة، وسعر اللتر ${price} ريال.</p>`;
  el.querySelectorAll('.rc').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(i!==cur.sel){selRoute(i,tok);const r=cur.routes[i];map.fitBounds(L.latLngBounds(r.geo).pad(.15))}});
  const f=$('rFuel');if(f)f.onclick=()=>{rtOpen=rtOpen==='fuel'?null:'fuel';paintRoutes()};
  el.querySelectorAll('[data-fu]').forEach(b=>b.onclick=()=>{jc.fuel=b.dataset.fu;LS.set('rafiq.fuel',jc.fuel);paintRoutes()});
  const c=$('rCons');if(c){c.oninput=()=>{$('rConsV').textContent=c.value};c.onchange=()=>{jc.cons=+c.value;LS.set('rafiq.cons',String(jc.cons));paintRoutes()}}}
function setMode(m){mode=m;try{if(m==='bar'&&pts.length>1)offTip(pts[pts.length-1])}catch(e){}const t=$('sWalkL');if(t)t.textContent=m==='car'?'الوقت الحين':m==='bar'?'وقت تقريبي':'وقت المشي';{const bh=$('barHint');if(bh)bh.hidden=m!=='bar'}{const bc=$('sBrg');if(bc)bc.parentNode.hidden=!((m==='bar'||m==='line')&&pts.length>1)}const cl=$('sCamL');if(cl)cl.parentNode.hidden=m!=='car';const pl=$('sPts');if(pl)pl.parentNode.hidden=m==='car';for(const[k,id]of[['car','mCar'],['bar','mBar'],['walk','mWalk'],['line','mLine']]){const e=$(id);if(e)e.setAttribute('aria-pressed',m===k)}update()}
let wantSel=0;
function routeTo(a,b,name,sel){pts=[a.slice(),b.slice()];mname=name;wantSel=sel||0;setView('measure',false);setMode(map.distance(a,b)>2500?'car':'walk');map.fitBounds(L.latLngBounds(pts).pad(.3))}
let mname='',mnote=LS.get('rafiq.mnote','');


// ---- الزحمة الحية من TomTom (Routing API Orbis v2). المفتاح مقيّد على نطاقات fadaa4.com وrafiqalmishwar.com ----
const TT_KEY=RafiqConfig.tomtomKey;let trfLayer=null;
function ttParse(rt){const geo=[];(rt.legs||[]).forEach(l=>(l.points||[]).forEach(q=>geo.push([q.latitude,q.longitude])));if(geo.length<2)return null;
  const sm=rt.summary||{},delay=sm.trafficDelayInSeconds||0,tt=sm.travelTimeInSeconds||0;
  return{turns:RafiqTurns.tomtom(rt),dist:sm.lengthInMeters,dur:tt,delay,free:Math.max(0,tt-delay),geo,secs:(rt.sections||[]).filter(x=>String(x.sectionType).toUpperCase()==='TRAFFIC'),live:true}}
async function ttRoutes(p,signal){if(!TT_KEY)return null;const loc=p.map(x=>x[0].toFixed(6)+','+x[1].toFixed(6)).join(':'),alt=p.length===2?'&maxAlternatives=3':'';
  const urls=[`https://api.tomtom.com/maps/orbis/routing/calculateRoute/${loc}/json?apiVersion=2&key=${TT_KEY}&traffic=live&sectionType=traffic&travelMode=car&instructionsType=coded${alt}`,
    `https://api.tomtom.com/maps/orbis/routing/calculateRoute/${loc}/json?apiVersion=2&key=${TT_KEY}&traffic=live&sectionType=traffic&travelMode=car`,
    `https://api.tomtom.com/routing/1/calculateRoute/${loc}/json?key=${TT_KEY}&traffic=true&travelMode=car&sectionType=traffic&instructionsType=coded${alt}`];
  for(const u of urls){if(signal?.aborted)return null;try{const r=await fetch(u,{signal});if(!r.ok)continue;const j=await r.json();const rs=(j.routes||[]).map(ttParse).filter(Boolean);if(rs.length)return rs}catch(e){}}
  return null}
async function osrmCar(p,signal){try{const c=p.map(x=>x[1].toFixed(6)+','+x[0].toFixed(6)).join(';');
  const j=await(await fetch(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${c}?overview=full&steps=true&geometries=geojson${p.length===2?'&alternatives=3':''}`,{signal})).json();
  if(j.code!=='Ok')return null;return(j.routes||[]).map(r=>({turns:RafiqTurns.osrm(r),dist:r.distance,dur:r.duration,geo:r.geometry.coordinates.map(x=>[x[1],x[0]]),secs:[],live:false}))}catch(e){return null}}
// أسماء المدن التي يمر بها كل مسار (عبر …)
const viaCache={};
async function townAt(ll){if(!TT_KEY)return "";const k=ll[0].toFixed(2)+','+ll[1].toFixed(2);if(k in viaCache)return viaCache[k];
  let n='';try{const j=await(await fetch(`https://api.tomtom.com/search/2/reverseGeocode/${ll[0].toFixed(5)},${ll[1].toFixed(5)}.json?key=${TT_KEY}&language=ar&entityType=Municipality`)).json();
    const a=(j.addresses&&j.addresses[0]&&j.addresses[0].address)||{};n=a.municipality||a.municipalitySubdivision||''}catch(e){}
  return viaCache[k]=n}
function alongPts(geo,fr){const c=[0];for(let i=1;i<geo.length;i++)c.push(c[i-1]+hav(geo[i-1],geo[i]));const T=c[c.length-1];
  return fr.map(f=>{const t=T*f;let i=c.findIndex(x=>x>=t);if(i<0)i=geo.length-1;return geo[i]})}
async function nameRoutes(rs,my){const a=await townAt(pts[0]),b=await townAt(pts[pts.length-1]);
  await Promise.all(rs.map(async r=>{const ns=[];for(const q of alongPts(r.geo,[.15,.32,.5,.68,.85])){const n=await townAt(q);if(n&&n!==a&&n!==b&&!ns.includes(n))ns.push(n)}
    r.via=ns.slice(0,3)}));if(my===tok)paintRoutes()}
function trfLevel(t){if(!t)return null;const r=t.free?t.delay/t.free:0;
  if(t.delay<120||r<.08)return{c:'g',t:'الطريق سالك'};if(r<.3)return{c:'y',t:'زحمة خفيفة'};return{c:'r',t:'زحمة شديدة'}}
function drawTrf(t){if(trfLayer){map.removeLayer(trfLayer);trfLayer=null}if(!t||!t.secs.length)return;trfLayer=L.layerGroup().addTo(map);
  t.secs.forEach(x=>{const seg=t.geo.slice(x.startPointIndex,(x.endPointIndex||x.startPointIndex)+1);if(seg.length<2)return;const m=+x.magnitudeOfDelay||0;
    L.polyline(seg,{color:x.simpleCategory==='ROAD_CLOSURE'||m>=4?'#7a0d1c':m>=3?'#e5253a':m>=2?'#f26b1d':'#f5aa28',weight:7,opacity:.95,lineCap:'round',interactive:false}).addTo(trfLayer)})}
function paintTrf(){const r=$('trfRow');if(!r)return;const car=mode==='car'&&pts.length>1;r.hidden=!car;if(!car)return;
  const t=cur.trf,lv=trfLevel(t),a=$('bTraffic');if(a)a.href=gmapsDrive();
  $('trfTxt').innerHTML=t?`<i class="td ${lv.c}"></i><b>${lv.t}</b>${t.delay>=60?'<span style="white-space:nowrap"> +'+fmtT(t.delay)+'</span>':''}<small>بدون زحمة: ${fmtT(t.free)} · بيانات حية</small>`:cur.trfBusy?'جاري جلب الزحمة…':'🚦 الوقت المعروض بدون زحمة.'}

// ================= بطاقة المشوار: وقت الوصول، محطات الطريق، الاستراحات، تكلفة الوقود =================
const FUEL={'91':2.18,'95':2.33};// أسعار أرامكو للتر (ديسمبر 2026)
const jc={dep:0,fuel:LS.get('rafiq.fuel','91'),cons:+LS.get('rafiq.cons','10')||10,ppl:1,stations:null,tok:0};
const clock=t=>new Date(t).toLocaleTimeString('ar-SA-u-nu-latn',{hour:'numeric',minute:'2-digit'});
const dayOf=t=>{const a=new Date(),b=new Date(t);a.setHours(0,0,0,0);b.setHours(0,0,0,0);const d=Math.round((b-a)/864e5);return d===0?'':d===1?' (بكرة)':' (بعد '+d+' أيام)'};
// ---- الطقس والأمطار (Open-Meteo: مجاني وبدون مفتاح) وأوقات الصلاة (أم القرى، تحسب على الجهاز) ----
const WXV='wind_direction_10m,temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,visibility,uv_index,is_day';
const wxKey=p=>(+p[0]).toFixed(2)+','+(+p[1]).toFixed(2);
const wxJSON=async u=>(await RafiqRuntime.fetchJSON(u)).data;
const WXC=RafiqRuntime.createBatchCache({maxEntries:96,batchSize:32,maxConcurrent:2,load:async need=>{
  const la=need.map(k=>k.split(',')[0]).join(','),lo=need.map(k=>k.split(',')[1]).join(',');
  const[f,a]=await Promise.all([wxJSON(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=${WXV}&timeformat=unixtime&timezone=auto&forecast_days=4`),
    wxJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${la}&longitude=${lo}&hourly=dust,pm10&timeformat=unixtime&timezone=auto&forecast_days=4`)]);
  const aligned=v=>{const x=v?(Array.isArray(v)?v:[v]):[];return x.length===need.length?x:[]},F=aligned(f),A=aligned(a);
  return need.map((k,i)=>F[i]&&F[i].hourly&&F[i].hourly.time?.length?{at:Date.now(),h:F[i].hourly,dust:A[i]?.hourly?.dust||null,pm:A[i]?.hourly?.pm10||null}:null)
}});
const wxGet=lls=>WXC.get(lls.map(wxKey));
function wxAt(w,t){if(!w)return null;const T=w.h.time,s=t/1000;if(s<T[0]-1800||s>T[T.length-1]+1800)return null;
  const i=Math.max(0,Math.min(T.length-1,Math.round((s-T[0])/3600))),g=k=>w.h[k]?w.h[k][i]:null;
  return{t:T[i]*1000,tmp:g('temperature_2m'),feel:g('apparent_temperature'),pp:g('precipitation_probability')||0,pr:g('precipitation')||0,code:g('weather_code'),
    wind:g('wind_speed_10m')||0,dir:g('wind_direction_10m'),gust:g('wind_gusts_10m')||0,vis:g('visibility'),uv:g('uv_index')||0,day:g('is_day'),dust:w.dust?w.dust[i]||0:0,pm:w.pm?w.pm[i]:null}}
// نموذج الغبار يبالغ أحياناً، فنعتمد على الجسيمات العالقة PM10 مع الغبار، وعلى الرؤية والرياح
const wxStorm=x=>x&&((x.pm!=null?x.pm>=1000&&x.dust>=900:x.dust>=1200)||(x.vis!=null&&x.vis<1000&&x.gust>=45));
const wxDusty=x=>x&&(wxStorm(x)||(x.pm!=null?x.pm>=350||x.dust>=700:x.dust>=450)||(x.gust>=45&&x.vis!=null&&x.vis<3000));
function wxIc(x){if(!x)return'🌡️';const c=x.code;if(c>=95)return'⛈️';if(c>=51&&c<=67||c>=80&&c<=82)return'🌧️';if(c>=71&&c<=77||c===85||c===86)return'🌨️';
  if(wxDusty(x))return'🌪️';if(c===45||c===48)return'🌫️';if(x.gust>=50)return'💨';if(c===0)return x.day?'☀️':'🌙';if(c<=2)return x.day?'🌤️':'☁️';return'☁️'}
function wxTx(x){if(!x)return'';const c=x.code;if(c>=95)return'عواصف رعدية';if(c>=80&&c<=82)return c===82?'زخات مطر غزيرة':'زخات مطر';
  if(c>=61&&c<=67)return c>=65?'مطر غزير':c>=63?'مطر':'مطر خفيف';if(c>=51&&c<=57)return'رذاذ';if(c>=71&&c<=77)return'ثلج';
  if(wxStorm(x))return'عاصفة ترابية';if(wxDusty(x))return'غبار';if(c===45||c===48)return'ضباب';if(x.gust>=50)return'رياح نشطة';
  return['صحو','صحو غالباً','غائم جزئياً','غائم'][c]||'غائم'}
const uvTx=u=>u>=11?'شديدة جداً':u>=8?'عالية جداً':u>=6?'عالية':u>=3?'متوسطة':'منخفضة';
// أوقات الصلاة لموقع ويوم (بتوقيت الجهاز). تقويم أم القرى: الفجر 18.5°، والعشاء بعد المغرب بساعة ونصف
function prayers(lat,lng,t){const L=new Date(t),d=Date.UTC(L.getFullYear(),L.getMonth(),L.getDate()),D=d/864e5+2440587.5-2451545,r=x=>x*Math.PI/180,dg=x=>x*180/Math.PI;
  const g=r((357.529+.98560028*D)%360),q=(280.459+.98564736*D)%360,lm=r((q+1.915*Math.sin(g)+.02*Math.sin(2*g))%360),e=r(23.439-3.6e-7*D);
  const ra=(dg(Math.atan2(Math.cos(e)*Math.sin(lm),Math.cos(lm)))/15+24)%24,dec=Math.asin(Math.sin(e)*Math.sin(lm));
  let eq=q/15-ra;eq=((eq+12)%24+24)%24-12;const noon=12-lng/15-eq,la=r(lat);
  const ha=a=>{const c=(Math.sin(r(a))-Math.sin(la)*Math.sin(dec))/(Math.cos(la)*Math.cos(dec));return dg(Math.acos(Math.max(-1,Math.min(1,c))))/15};
  const asr=dg(Math.atan(1/(1+Math.tan(Math.abs(la-dec))))),H=h=>d+Math.round(h*60)*60000,Hf=h=>d+Math.floor(h*60)*60000,mg=noon+ha(-.833);
  return{fajr:H(noon-ha(-18.5)),sun:H(noon-ha(-.833)),dhuhr:H(noon),asr:H(noon+ha(asr)),maghrib:Hf(mg),isha:Hf(mg+(isRamadan(t)?2:1.5))}}
function isRamadan(t){try{return+new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{month:'numeric'}).format(new Date(t))===9}catch(e){return false}}
const PRN={fajr:'الفجر',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
function isDark(ll,t){const p=prayers(ll[0],ll[1],t);return t>=p.maghrib||t<p.sun}
const fmtLeft=ms=>{const m=Math.round(ms/60000);if(m<60)return m+' دقيقة';const h=Math.floor(m/60),r=m%60;return(h===1?'ساعة':h===2?'ساعتين':h+(h<=10?' ساعات':' ساعة'))+(r?' و'+r+' د':'')};
const hr=t=>new Date(t).toLocaleTimeString('ar-SA-u-nu-latn',{hour:'numeric'});
// ---- بطاقة الطقس في الرئيسية وقياس المسافة ----
let wxLast='',wxMini='',wxTok=0;
function wxSpot(){if(view==='wx'&&WXP)return[WXP.ll,'في '+WXP.n];if(view==='measure'&&pts.length)return[pts[0],pts.length>1?'عند نقطة البداية':'عند النقطة'];if(myPos)return[myPos,'عند موقعك'];const c=map.getCenter();return[[c.lat,c.lng],'وسط الخريطة']}
function wxBest(w){// أنسب ساعتين للمشي خلال الـ 24 ساعة الجاية
  const now=Date.now();let best=null;
  for(let k=0;k<24;k++){const t=now+k*3600000,a=wxAt(w,t),b=wxAt(w,t+3600000);if(!a||!b)break;const h=new Date(t).getHours();if(h<5||h>=23)continue;
    const sc=x=>Math.abs(x.feel-22)+(x.pp>=30?40:x.pp/5)+(x.uv>=8?8:x.uv>=6?3:0)+(wxDusty(x)?40:0)+(x.gust>=45?10:0)+(x.day?0:1.5);
    const s=sc(a)+sc(b)+k*.15;if(!best||s<best.s)best={s,t,k,feel:Math.round((a.feel+b.feel)/2)}}
  return best&&best.s<44?best:null}
function wxHtml(w,where,ll){const now=Date.now(),x=wxAt(w,now);if(!x)return'';
  const hs=[];for(let k=1;k<=12;k++){const y=wxAt(w,now+k*3600000);if(y)hs.push(y)}
  const rain=Math.max(x.pp,...hs.slice(0,3).map(y=>y.pp)),rainAt=hs.find(y=>y.pp>=40),p=prayers(ll[0],ll[1],now);
  const dark=now<p.maghrib?'باقي على المغرب '+fmtLeft(p.maghrib-now):'المغرب كان الساعة '+clock(p.maghrib);
  const nx=Object.keys(PRN).map(k=>[k,p[k]]).find(z=>z[1]>now)||['fajr',prayers(ll[0],ll[1],now+864e5).fajr];
  const best=mode==='car'&&view==='measure'?null:wxBest(w),tips=[];
  if(rainAt)tips.push(`🌂 احتمال مطر ${rainAt.pp}% الساعة ${hr(rainAt.t)}، خذ احتياطك وابعد عن مجاري الأودية`);
  if(wxDusty(x)||hs.slice(0,4).some(wxDusty))tips.push('😷 فيه غبار، الكمام مفيد ولو عندك حساسية أجّل الطلعة');
  if(x.feel>=40)tips.push('🥵 حر شديد، أكثر من الماء وتجنب المشي وقت الظهيرة');else if(x.feel<=8)tips.push('🧥 الجو بارد، خذ معك جاكيت');
  if(x.uv>=8)tips.push('🧢 الأشعة فوق البنفسجية '+uvTx(x.uv)+'، غطاء رأس ونظارة شمسية');
  if(x.gust>=50)tips.push('💨 هبات رياح تصل '+Math.round(x.gust)+' كم/س، انتبه لو بتخيّم');
  if(best)tips.push(best.k===0?`🚶 الجو الحين مناسب للمشي (حوالي ${best.feel}°)، استغله للساعتين الجاية`:`🚶 أنسب وقت للمشي: من ${hr(best.t)} إلى ${hr(best.t+7200000)} (حوالي ${best.feel}°)`);
  return`<div class="wxn"><span class="wxi">${wxIc(x)}</span><b>${Math.round(x.tmp)}°</b><div><span>${wxTx(x)} · يحس كأنه ${Math.round(x.feel)}°</span><small>${esc(where)} · ${dark}</small></div></div>
    <div class="wxr"><span class="${rain>=40?'hot':''}">💧 مطر ${rain}%<small>خلال 3 ساعات</small></span><span>💨 ${wsp(x.wind)}<small>هبات ${seaUnits()?Math.round(x.gust/1.852):Math.round(x.gust)}</small></span><span>🔆 ${x.day?Math.round(x.uv):'—'}<small>${x.day?'أشعة '+uvTx(x.uv):'ليل'}</small></span><span>🕌 ${PRN[nx[0]]}<small>${clock(nx[1])}</small></span></div>
    <div class="wxh" aria-label="الساعات الجاية">${hs.map(y=>`<div><small>${hr(y.t)}</small><i>${wxIc(y)}</i><b>${Math.round(y.tmp)}°</b><em class="${y.pp>=40?'hot':''}">${y.pp?y.pp+'%':''}</em></div>`).join('')}</div>
    ${tips.length?`<ul class="wxt">${tips.map(t=>'<li>'+t+'</li>').join('')}</ul>`:''}`}
let wxPaintKey='',wxPaintAt=0,wxPaintPending=null,wxLastKey='';
function wxDisplay(){const[ll,where]=wxSpot();return wxLastKey===wxKey(ll)+'|'+where&&WXC.peek(wxKey(ll))?wxLast:''}
function wxApply(){const e=$('wxBox'),html=wxDisplay();if(e){if(e.innerHTML!==html)e.innerHTML=html;e.hidden=!html}
  const status=$('wxStatus');if(status){status.hidden=!!html;status.textContent=html?'':'تعذّر تحميل الطقس؛ جرّب التحديث ↻'}
  const m=$('mWx');if(m){if(m.innerHTML!==wxMini)m.innerHTML=wxMini;m.hidden=!wxMini}}
function wxInvalidate(){WXC.clear();wxTok++;wxPaintKey='';wxPaintAt=0;wxPaintPending=null;wxLastKey='';wxLast='';wxMini=''}
async function paintWx(){if(document.hidden)return;const el=$('wxBox');if(!el&&view!=='home')return;const[ll,where]=wxSpot(),key=wxKey(ll)+'|'+where;
  if(wxPaintPending===key)return;if(wxPaintKey===key&&Date.now()-wxPaintAt<60000&&wxLastKey===key){wxApply();return}
  const my=++wxTok;wxPaintPending=key;wxPaintKey=key;wxPaintAt=Date.now();if(wxLastKey!==key){wxMini='';wxApply()}
  const[w]=await wxGet([ll]);if(my!==wxTok)return;wxPaintPending=null;const[spot,label]=wxSpot();if(key!==wxKey(spot)+'|'+label)return;
  wxLast=w?wxHtml(w,where,ll):'';wxLastKey=key;const x=w&&wxAt(w,Date.now());wxMini=x?`<i>${wxIc(x)}</i><b class="num">${Math.round(x.tmp)}°</b>${x.pp>=30?`<small>💧${x.pp}%</small>`:''}`:'';
  if(!document.hidden)wxApply()}


