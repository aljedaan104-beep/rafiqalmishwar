// رفيق المشوار: البحث، بطاقة المكان، البحث الذكي، رفيق الذكي والحد اليومي
// ================= البحث والأسماء =================
let findMark=null,namesIdx=[];
const KIND={peak:'جبل',wadi:'وادي / شعيب',nat:'معلم طبيعي',place:'مكان'};
function nearName(ll){let best=null,bd=1500;for(const x of namesIdx){const d=hav(ll,[x.lat,x.lng]);if(d<bd){bd=d;best=x}}return best?(bd<150?best.n:'قرب '+best.n):''}
function showFound(lat,lng,name){
  const origin=[lat,lng],doorKey='rafiq.door.'+JSON.stringify([name,lat,lng]);
  if(view!=='w2'&&view!=='measure'&&!live.joined){
    const door=RafiqGuide.read(LS.get(doorKey,null),origin,hav);
    if(door)[lat,lng]=door;
  }
  map.setView([lat,lng],Math.max(map.getZoom(),14));if(findMark)map.removeLayer(findMark);
  findMark=L.circleMarker([lat,lng],{radius:11,color:'#fff',weight:3,fillColor:'#e8622a',fillOpacity:1}).addTo(map);
  const d=document.createElement('div');d.className='pop';const b=document.createElement('b');b.textContent=name;d.appendChild(b);
  const add=(txt,cls,fn)=>{const x=document.createElement('button');x.textContent=txt;if(cls)x.className=cls;x.onclick=()=>{map.closePopup();if(findMark){map.removeLayer(findMark);findMark=null}fn()};d.appendChild(x)};
  const D={n:name,la:lat,ln:lng};
  if(view==='w2')add('اجعلها وجهة الرحلة','g',()=>{wiz.dest=D;placeDest(D);render()});
  else if(live.joined)add('اجعلها وجهة الرحلة','g',()=>setDest(D));
  if(view==='measure')add('أضفها للقياس','',()=>{pts.push([lat,lng]);update()});
  else if(myPos)add('كم تبعد عني؟','',()=>routeTo(myPos,[lat,lng],'الطريق إلى '+name));
  if(view!=='w2'&&view!=='measure'&&!live.joined){askLayer.clearLayers();findMark.on('click',()=>placeSheet(lat,lng,name,origin,doorKey));return placeSheet(lat,lng,name,origin,doorKey)}
  findMark.bindPopup(d).openPopup();$('res').hidden=true;$('q').blur();card.classList.remove('open')}
// ================= بطاقة المكان: الاتجاهات من موقعي، المسافة، الوقت، والطرق البديلة =================
let dirTok=0,dirLines=[];
let mHid=null;// إخفاء خط «طريق ومسافة» القديم ما دامت بطاقة الاتجاهات ظاهرة
function measHide(on){if(on){if(mHid)return;mHid=[altLayer,poly,...marks].filter(l=>l&&map.hasLayer(l));mHid.forEach(l=>map.removeLayer(l))}else if(mHid){if(view!=='measure')mHid.forEach(l=>l.addTo(map));mHid=null}}
function dirFill(box,lat,lng,name){const my=++dirTok;measHide(true);box.innerHTML='';dirLines.forEach(l=>askLayer.removeLayer(l));dirLines=[];
  const head=document.createElement('div');head.className='pdh';box.appendChild(head);
  if(!myPos){head.innerHTML='<b>🚗 الاتجاهات</b><small>شغّل موقعك عشان أحسب لك الطريق والوقت</small>';
    const b=document.createElement('button');b.className='btn drvgo';b.textContent='شغّل موقعي';b.onclick=()=>{startGeo();toast('جاري تحديد موقعك…');let n=0;const t=setInterval(()=>{if(myPos||++n>30){clearInterval(t);if(myPos&&my===dirTok)dirFill(box,lat,lng,name)}},500)};box.appendChild(b);return}
  const km=map.distance(myPos,[lat,lng])/1000;
  head.innerHTML=`<b>🚗 الاتجاهات من موقعك</b><small>يبعد عنك ${fmtD(km*1000)} خط مستقيم · جاري حساب الطرق…</small>`;
  if(km<.15){head.querySelector('small').textContent='أنت قريب منه، أقل من 150 م';return}
  ttRoutes([myPos.slice(),[lat,lng]]).then(rs=>{if(my!==dirTok)return;
    if(!rs||!rs.length){head.querySelector('small').textContent='يبعد عنك '+fmtD(km*1000)+' خط مستقيم · ما قدرت أحسب طريق السيارة الحين';
      const g=document.createElement('button');g.className='btn';g.textContent='افتح «طريق ومسافة»';g.onclick=()=>routeTo(myPos,[lat,lng],'الطريق إلى '+name);box.appendChild(g);return}
    rs=rs.slice(0,3);const best=Math.min(...rs.map(r=>r.dur||1e9));let sel=0;
    head.querySelector('small').textContent=rs.length>1?`${rs.length} طرق · اختر واحد وشف تفاصيله`:'طريق واحد متاح';
    const lines=rs.map((r,i)=>L.polyline(r.geo,{color:i?'#9AA0A6':'#1A73E8',weight:i?6:8,opacity:i?.8:.95}).addTo(askLayer));dirLines=lines;
    const list=document.createElement('div');list.className='pdl';box.appendChild(list);
    const paint=()=>{lines.forEach((l,i)=>{l.setStyle({color:i===sel?'#1A73E8':'#9AA0A6',weight:i===sel?8:6,opacity:i===sel?.95:.75});if(i===sel)l.bringToFront()});
      list.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===sel))};
    rs.forEach((r,i)=>{const b=document.createElement('button');b.type='button';const dl=Math.round((r.delay||0)/60);
      b.innerHTML=`<span class="pdt">${fmtT(r.dur)}</span><span class="pdk">${fmtD(r.dist)}</span><small>${(r.dur||0)===best?'الأسرع · ':''}توصل ${clock(Date.now()+(r.dur||0)*1000)}${dl>0?` · زحمة +${dl} د`:''}</small>`;
      b.onclick=()=>{if(sel===i)return go();sel=i;paint()};lines[i].on('click',()=>{sel=i;paint()});list.appendChild(b)});
    const go=()=>{mHid=null;askLayer.clearLayers();const R=$('res');R.hidden=true;askMode(false);routeTo(myPos,[lat,lng],'الطريق إلى '+name,sel)};
    const g=document.createElement('button');g.className='btn drvgo';g.textContent='ابدأ المسار';g.onclick=go;box.appendChild(g);
    paint();const Rb=$('res').getBoundingClientRect(),top=$('res').hidden?80:Rb.bottom+16;map.fitBounds(L.latLngBounds(rs.flatMap(r=>r.geo)),{paddingTopLeft:[30,wide()?80:top],paddingBottomRight:[wide()?innerWidth-Rb.left+20:30,40],maxZoom:15})})}
function placeSheet(lat,lng,name,origin,doorKey){const R=$('res');window.unMin&&unMin(R);R.hidden=false;window.__cmpPlace=[lat,lng,name];
  R.innerHTML=`<div class="ans"><div class="ansh"><b>📍 ${esc(name)}</b><button class="ib sm" id="ansX" aria-label="إغلاق">${ico('x')}</button></div><div class="pdir" id="pDir"></div><button type="button" class="btn" id="rfEntrance">تحديد المدخل يدوياً</button><button type="button" class="btn" id="rfSavePlace">☆ احفظ في أماكني</button><button class="btn cmpgo" id="pCmp" type="button">🧭 بوصلة لهذا المكان</button></div>`;askMode(true);$('pCmp').onclick=()=>{$('ansX').click();cmpOpen([lat,lng],name)};
  $('ansX').onclick=()=>{dirTok++;measHide(false);R.hidden=true;askLayer.clearLayers();askMode(false);if(findMark){map.removeLayer(findMark);findMark=null}};
  const save=$('rfSavePlace');
  const saved=()=>BS.pts.some(p=>p.n===name&&Array.isArray(p.ll)&&hav(p.ll,[lat,lng])<10);
  const markSaved=()=>{save.disabled=true;save.textContent='★ محفوظ في أماكني'};
  if(saved())markSaved();
  save.onclick=()=>{
    if(saved())return markSaved();
    const point={id:rnd(8),n:name,ll:[lat,lng],k:'pin',t:Date.now()};
    if(!LS.set('rafiq.pts',JSON.stringify([point,...BS.pts])))return toast('تعذر حفظ المكان على هذا الجهاز');
    BS.pts.unshift(point);markSaved();ptMarks();
  };
  if(doorKey&&LS.get(doorKey,null)){
    const reset=document.createElement('button');reset.className='btn';reset.textContent='حذف المدخل والعودة للموقع الأصلي';
    reset.onclick=()=>{if(LS.del(doorKey))showFound(...origin,name);else toast('تعذر حذف المدخل')};
    $('rfEntrance').after(reset);
  }
  $('rfEntrance').onclick=()=>{
    $('ansX').click();map.setView([lat,lng],Math.max(18,map.getZoom()));
    const marker=findMark=L.marker([lat,lng],{draggable:true,icon:L.divIcon({className:'rf-door',html:'<span>＋</span>',iconSize:[44,44],iconAnchor:[22,22]})}).addTo(map);
    const box=document.createElement('div');box.className='rf-confirm-door';box.textContent='اسحب العلامة إلى المدخل';
    function finish(ok){if(findMark!==marker)return;const ll=marker.getLatLng();map.removeLayer(marker);findMark=null;
      if(ok&&doorKey){
        const value=JSON.stringify([ll.lat,ll.lng]);
        if(!RafiqGuide.read(value,origin,hav))toast('اختر مدخلًا ضمن 500 متر من المكان');
        else if(!LS.set(doorKey,value))toast('تعذر حفظ المدخل');
        else toast('حُفظ المدخل على جهازك');
      }
      showFound(...(origin||[lat,lng]),name)}
    for(const [label,ok] of [['اعتماد المدخل',true],['إلغاء',false]]){const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>finish(ok);box.append(button)}
    const dismiss=()=>{if(findMark===marker){findMark=null;map.removeLayer(marker)}};
    const obs=new MutationObserver(()=>{if(document.body.dataset.view!=='home'||drv.on)dismiss()});
    obs.observe(document.body,{attributes:true,attributeFilter:['data-view','class']});
    $('q').addEventListener('focus',dismiss);marker.once('remove',()=>{box.remove();obs.disconnect();$('q').removeEventListener('focus',dismiss)});
    document.body.append(box);
  };
  $('q').blur();card.classList.remove('open');dirFill($('pDir'),lat,lng,name)}
// ================= البحث الذكي: يفهم السؤال ويجاوب =================
const nrm=s=>String(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[؟?!،,.]/g,' ').replace(/\s+/g,' ').trim();
const TIMEW=/\s*(الان|الحين|اليوم|هالحين|حاليا|الحاليه|بكره|بكرا|الليله|هذي الساعه)\s*/g;
const TIMES=new Set(['الان','الحين','اليوم','هالحين','حاليا','الحاليه','بكره','بكرا','الليله']);
function askPlace(q,drop){const D=new Set(drop.map(nrm));let t=String(q).replace(/[؟?!،,.]/g,' ').split(/\s+/).filter(Boolean).filter(w=>!D.has(nrm(w))&&!TIMES.has(nrm(w)));
  let i=t.findIndex(w=>/^(في|فى|عند|داخل|حول)$/.test(w));if(i>=0)return t.slice(i+1).join(' ');
  i=t.findIndex(w=>/^ب(ال|ٱل)/.test(w));if(i>=0)return[t[i].slice(1),...t.slice(i+1)].join(' ');
  return t.join(' ')}
async function geo1(q){q=String(q||'').trim();if(!q)return null;const h=cityHit(q);if(h)return h;const c=map.getCenter();
  const one=async qq=>{try{const j=await(await nomFetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=ar&countrycodes=sa&q=${encodeURIComponent(qq)}&viewbox=${c.lng-3},${c.lat+3},${c.lng+3},${c.lat-3}`)).json();
    if(!j[0])return null;const x=j[0],b=x.boundingbox.map(Number);return{lat:+x.lat,lng:+x.lon,n:String(x.display_name).split('،')[0],bb:[[b[0],b[2]],[b[1],b[3]]],type:x.type}}catch(e){return null}};
  let r=await one(q);if(!r&&/^ا/.test(q))r=await one('أ'+q.slice(1));
  if(!r){const t=await geoSearch(q);if(t[0])r={lat:t[0].ll[0],lng:t[0].ll[1],n:t[0].n,bb:[[t[0].ll[0]-.02,t[0].ll[1]-.02],[t[0].ll[0]+.02,t[0].ll[1]+.02]],type:'place'}}
  return r}
const askLayer=L.featureGroup().addTo(map);
function askFit(b,z){if(!b||!b.isValid||!b.isValid())return;const h=wide()?20:$('res').offsetHeight+80;map.fitBounds(b,{paddingTopLeft:[30,70],paddingBottomRight:[wide()?420:30,h],maxZoom:z||16})}
function ansHtml(title,sub,items,foot){return`<div class="ans"><div class="ansh"><b>${title}</b><button class="ib sm" id="ansX" aria-label="إغلاق">${ico('x')}</button></div>${sub?`<p class="anss">${sub}</p>`:''}${items&&items.length?`<ol class="ansl">${items.map((x,i)=>`<li><button data-ai="${i}"><span>${x.t}</span>${x.s?`<small>${x.s}</small>`:''}</button></li>`).join('')}</ol>`:''}${foot?`<p class="fine">${foot}</p>`:''}</div>`}
function askMode(on){document.body.classList.toggle('asking',on);document.documentElement.style.setProperty('--ch',(on||wide()?0:card.offsetHeight)+'px');if(!on)requestAnimationFrame(()=>document.documentElement.style.setProperty('--ch',(wide()?0:card.offsetHeight)+'px'))}
function ansShow(title,sub,items,foot){const R=$('res');R.hidden=false;R.innerHTML=ansHtml(title,sub,items,foot);askMode(true);
  $('ansX').onclick=()=>{R.hidden=true;askLayer.clearLayers();askMode(false)};
  R.querySelectorAll('[data-ai]').forEach(b=>b.onclick=()=>{const x=items[+b.dataset.ai];if(x.go)x.go()});$('q').blur();card.classList.remove('open')}
const flyTo=(bb,z)=>{if(Array.isArray(bb[0]))map.fitBounds(bb,{padding:[30,30],maxZoom:z||15});else map.setView(bb,z||14)};
const ASKS=[
 {k:'traffic',re:/(زحم|زحمه|ازحم|مزدحم|اختناق|الحركه المروريه|حركه السير)/,drop:['ازحم','اكثر','زحمه','الزحمه','زحمة','طريق','طرق','الطرق','شارع','شوارع','مزدحم','وين','ايش','وش','هي','هو','كيف'],run:askTraffic},
 {k:'bounds',re:/(حدود|مساحه|محيط|وين ينتهي|يحده)/,drop:['حدود','مساحه','محيط','وين','ينتهي','يحده','ايش','وش','هي','كم'],run:askBounds},
 {k:'route',re:/(?:^|\s)من\s+.+\s+(?:الي|الى|لين|لـ|ل)\s*.+/,run:askRoute},
 {k:'near',re:/(اقرب|قريب مني|حولي|جنبي|قريبه مني|قريبه$|قريب$|^(بنزين|وقود|محطات|محطات وقود|محطات بنزين|صيدليات|مساجد|جوامع|بقالات|صرافات|مطاعم|مقاهي|ورش|بناشر)$)/,run:askNear},
 {k:'pray',re:/(صلاه|اذان|مواقيت|الفجر|الظهر|العصر|المغرب|العشاء)/,drop:['متى','وقت','اوقات','مواقيت','صلاه','الصلاه','اذان','الاذان','الفجر','الظهر','العصر','المغرب','العشاء','كم'],run:askPray},
 {k:'wx',re:/(طقس|الجو|مطر|تمطر|امطار|حراره|غبار|برد|رياح)/,drop:['طقس','الطقس','الجو','جو','كيف','هل','بتمطر','تمطر','مطر','امطار','الحراره','حراره','غبار','برد','رياح','وش','ايش','فيه'],run:askWx},
 {k:'cams',re:/(كاميرا|كاميرات|ساهر)/,drop:['كاميرا','كاميرات','ساهر','وين','اماكن','مواقع','فيه'],run:q=>askLayerAt(q,'cams',['كاميرا','كاميرات','ساهر','وين','اماكن','مواقع','فيه'],'📷 كاميرات ساهر')},
 {k:'chk',re:/(تفتيش)/,run:q=>askLayerAt(q,'chk',['نقطه','نقاط','تفتيش','وين','اماكن','مواقع','فيه'],'🛂 نقاط التفتيش')},
 {k:'sand',re:/(رمال|تطعيس|نفود|كثبان|طعوس)/,run:q=>askLayerAt(q,'sand',['رمال','تطعيس','كثبان','طعوس','وين','اماكن','مكان','فيه','للتطعيس'],'🏜️ مناطق الرمال',10)},
];
async function smartAsk(q){const n=nrm(q);for(const a of ASKS){if(a.re.test(n)){const R=$('res');R.hidden=false;R.innerHTML='<p>لحظة، أدور لك الإجابة…</p>';try{return await a.run(q,a.drop||[])!==false}catch(e){ansShow('صار خطأ','ما قدرت أجيب الإجابة الحين، جرّب بعد شوي.');return true}}}return false}
async function askTraffic(q,drop){const p=askPlace(q,drop);let g=p?await geo1(p):null;const c=g?[g.lat,g.lng]:(myPos||await getFix(8000)||[map.getCenter().lat,map.getCenter().lng]),r=.22;
  const bb=[c[1]-r,c[0]-r*.9,c[1]+r,c[0]+r*.9].map(v=>v.toFixed(4)).join(',');
  if(!OV.traffic){OV.traffic=true;ovSave();ovApply()}map.setView(c,11);askLayer.clearLayers();
  const f=encodeURIComponent('{incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,events{description},from,to,length,delay,roadNumbers}}}');
  let inc=null;if(TT_KEY)try{const r2=await fetch(`https://api.tomtom.com/traffic/services/5/incidentDetails?key=${TT_KEY}&bbox=${bb}&fields=${f}&language=ar&timeValidityFilter=present`);if(r2.ok)inc=(await r2.json()).incidents}catch(e){}
  const where=g?g.n:'المنطقة الظاهرة';
  if(!inc){ansShow('🚦 الزحمة في '+esc(where),'شغّلت لك طبقة الزحمة على الخريطة: الأحمر زحمة شديدة، والأصفر متوسطة، والأخضر سالك. ما قدرت أجيب قائمة الطرق الحين.');return}
  const jams=inc.filter(x=>x.properties&&(x.properties.iconCategory===6||x.properties.delay>0)).sort((a,b)=>(b.properties.delay||0)-(a.properties.delay||0)||(b.properties.length||0)-(a.properties.length||0)).slice(0,6);
  if(!jams.length){ansShow('🚦 الزحمة في '+esc(where),'✅ ما فيه زحمة تُذكر الحين. الطرق سالكة غالباً، وطبقة الزحمة شغالة على الخريطة لو تبي تتأكد.');return}
  const col=m=>m>=3?'#b3001b':m===2?'#e5253a':'#f5aa28';
  const items=jams.map((x,i)=>{const P=x.properties,co=(x.geometry&&x.geometry.coordinates)||[],ll=(x.geometry.type==='Point'?[co]:co).map(v=>[v[1],v[0]]);
    if(ll.length>1)L.polyline(ll,{color:col(P.magnitudeOfDelay),weight:9,opacity:.85,lineCap:'round'}).bindTooltip(`${i+1}`,{permanent:true,direction:'center',className:'jamn'}).addTo(askLayer);
    const road=(P.roadNumbers&&P.roadNumbers[0])||P.from||'طريق',seg=P.from&&P.to?`من ${esc(P.from)} إلى ${esc(P.to)}`:'';
    return{t:`${i+1}. ${esc(road)}`,s:[seg,P.delay?'تأخير '+fmtT(P.delay):'',P.length?fmtD(P.length):''].filter(Boolean).join(' · '),go:()=>ll.length&&askFit(L.latLngBounds(ll).pad(.3))}});
  ansShow('🚦 أزحم الطرق في '+esc(where)+' الحين',`لقيت ${jams.length} مقاطع زحمة، مرتبة من الأكثر تأخيراً. اضغط أي واحد يوريك مكانه.`,items,'البيانات مباشرة من TomTom.');askFit(askLayer.getBounds(),14)}
function ringArea(r){let a=0;const R=6378137,rad=Math.PI/180;for(let i=0;i<r.length;i++){const[x1,y1]=r[i],[x2,y2]=r[(i+1)%r.length];a+=(x2-x1)*rad*(2+Math.sin(y1*rad)+Math.sin(y2*rad))}return Math.abs(a*R*R/2)}
async function askBounds(q,drop){let p=askPlace(q,drop).replace(/^حي\s+/,'');const c=map.getCenter();askLayer.clearLayers();
  let j=null;try{j=await(await nomFetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&polygon_geojson=1&polygon_threshold=0.0002&accept-language=ar&countrycodes=sa&q=${encodeURIComponent('حي '+p)}&viewbox=${c.lng-1},${c.lat+1},${c.lng+1},${c.lat-1}`)).json()}catch(e){}
  const x=(j||[]).find(v=>v.geojson&&/Polygon/.test(v.geojson.type));
  if(!x){const pt=(j||[])[0];if(pt){map.setView([+pt.lat,+pt.lon],15);ansShow('📍 '+esc(p),'لقيت مكان الحي، لكن حدوده مو مرسومة في الخرائط المفتوحة. حطيته لك على الخريطة.')}else ansShow('ما لقيت الحي','جرّب تكتب الاسم بشكل ثاني، أو قرّب الخريطة على المدينة اللي فيها الحي، مثل «حدود حي النرجس».');return}
  const rings=x.geojson.type==='Polygon'?[x.geojson.coordinates]:x.geojson.coordinates;
  const area=rings.reduce((s,pg)=>s+ringArea(pg[0])-pg.slice(1).reduce((t,h)=>t+ringArea(h),0),0),per=rings.reduce((s,pg)=>s+lineLen(pg[0].map(v=>[v[1],v[0]])),0);
  const lay=L.geoJSON(x.geojson,{style:{color:'#e8622a',weight:3,dashArray:'8 6',fillColor:'#e8622a',fillOpacity:.12}}).addTo(askLayer);
  const parts=String(x.display_name).split('،').map(s=>s.trim());
  ansShow('🗺️ حدود '+esc(parts[0]),`رسمت لك الحدود على الخريطة بالخط المنقط.<br>المساحة: <b>${area>=1e6?(area/1e6).toFixed(2)+' كم²':Math.round(area).toLocaleString('ar')+' م²'}</b> · المحيط: <b>${fmtD(per)}</b>${parts[1]?'<br>'+esc(parts.slice(1,3).join('، ')):''}`,null,'الحدود من خرائط OpenStreetMap، وممكن تختلف شوي عن الحدود الرسمية للأمانة.');askFit(lay.getBounds())}
async function askRoute(q){const t=String(q).replace(/[؟?!،,.]/g,' ').replace(/\s+/g,' ').trim().replace(/^(كم\s+)?(المسافة|المسافه|مسافة|مسافه|الطريق|طريق|كم يبعد|كم تبعد)?\s*/,'');const m=t.match(/من\s+(.+?)\s+(?:إلى|الى|إلي|الي|لين|لـ|ل)\s*(.+)$/);if(!m)return false;
  const[a,b]=await Promise.all([/موقعي|مكاني/.test(m[1])&&myPos?{lat:myPos[0],lng:myPos[1],n:'موقعي'}:geo1(m[1]),/موقعي|مكاني/.test(m[2])&&myPos?{lat:myPos[0],lng:myPos[1],n:'موقعي'}:geo1(m[2])]);
  if(!a||!b){ansShow('ما لقيت المكان',`ما عرفت ${!a?'«'+esc(m[1])+'»':'«'+esc(m[2])+'»'}. جرّب اسم أوضح.`);return}
  $('res').hidden=true;askMode(false);pts=[[a.lat,a.lng],[b.lat,b.lng]];ends={a:{ll:pts[0],n:a.n},b:{ll:pts[1],n:b.n}};mode='car';setView('measure',false);await update();map.fitBounds(L.latLngBounds(pts).pad(.25));card.classList.add('open')}
const NEAR=[[/محطه|بنزين|وقود|محطات/,'["amenity"="fuel"]','⛽ محطات الوقود','fuel'],[/مسجد|جامع|مصلى/,'["amenity"="place_of_worship"]','🕌 المساجد','mosque'],[/صيدليه|صيدليات/,'["amenity"="pharmacy"]','💊 الصيدليات','pharmacy'],
  [/مستشفى|مستوصف|طوارئ|اسعاف/,'["amenity"~"hospital|clinic"]','🏥 المستشفيات','hospital'],[/مطعم|مطاعم|اكل/,'["amenity"~"restaurant|fast_food"]','🍽️ المطاعم','restaurant'],[/كوفي|قهوه|كافيه|مقهى/,'["amenity"="cafe"]','☕ المقاهي','cafe'],
  [/بقاله|سوبرماركت|تموينات|ماركت/,'["shop"~"supermarket|convenience"]','🛒 البقالات','supermarket'],[/صراف|بنك/,'["amenity"~"atm|bank"]','🏧 الصرافات','atm'],[/ورشه|بنشر|كفرات|اطارات/,'["shop"~"car_repair|tyres"]','🔧 الورش والبناشر','car_repair'],
  [/فندق|شقق|سكن/,'["tourism"~"hotel|motel|apartment|guest_house"]','🏨 الفنادق','hotel'],[/دورات مياه|حمام|دوره مياه/,'["amenity"="toilets"]','🚻 دورات المياه'],[/حديقه|منتزه|ممشى/,'["leisure"~"park|garden"]','🌳 الحدائق']];
async function askNear(q){const n=nrm(q),k=NEAR.find(x=>x[0].test(n));if(!k)return false;if(!myPos)await getFix(8000);const c=myPos||[map.getCenter().lat,map.getCenter().lng],from=myPos?'منك':'من وسط الخريطة (موقعك ما تحدد)';askLayer.clearLayers();
  let els=null;for(const r of[3000,10000,30000]){els=await overpass(`[out:json][timeout:20];(node${k[1]}(around:${r},${c[0]},${c[1]});way${k[1]}(around:${r},${c[0]},${c[1]}););out center 60;`);if(els&&els.length>=3)break}
  const osm=(els||[]).map(e=>{const la=e.lat??e.center.lat,ln=e.lon??e.center.lon,t=e.tags||{};return{la,ln,d:hav(c,[la,ln]),n:t['name:ar']||t.name||NMK.ar[k[3]]||''}}),L0=(await nmMerge(c,k[3],osm)).slice(0,8);
  if(!L0.length){ansShow(k[2],'ما لقيت شي قريب خلال 30 كم.');return}
  nmDraw(L0,k[3]);
  ansShow('أقرب '+k[2],`مرتبة من الأقرب ${from}. اضغط أي رقم على الخريطة أو في القائمة.`,L0.map((x,i)=>({t:`${i+1}. ${esc(x.n)}`,s:fmtD(x.d)+' خط مستقيم',go:()=>myPos?routeTo(myPos,[x.la,x.ln],x.n):map.setView([x.la,x.ln],16)})));askFit(L.latLngBounds([c,...L0.slice(0,4).map(x=>[x.la,x.ln])]).pad(.1))}
async function askPray(q,drop){const p=askPlace(q,drop),g=p?await geo1(p):null,ll=g?[g.lat,g.lng]:(myPos||await getFix(8000)||[map.getCenter().lat,map.getCenter().lng]),P=prayers(ll[0],ll[1],Date.now()),now=Date.now();
  const nx=Object.keys(PRN).find(k=>P[k]>now),nq=nrm(q),ask=Object.keys(PRN).find(k=>nq.includes(nrm(PRN[k]))),at=ask&&(P[ask]>now?P[ask]:prayers(ll[0],ll[1],now+864e5)[ask]);
  ansShow('🕌 مواقيت الصلاة'+(g?' في '+esc(g.n):myPos?' عند موقعك':''),ask?`أذان <b>${PRN[ask]}</b> الساعة <b>${clock(at)}</b>${at-now<864e5?'، باقي '+fmtLeft(at-now):''}${P[ask]<=now?' (بكرة)':''}.`:nx?`الصلاة الجاية <b>${PRN[nx]}</b> الساعة <b>${clock(P[nx])}</b>، باقي ${fmtLeft(P[nx]-now)}.`:'خلصت صلوات اليوم.',
    [...Object.keys(PRN).map(k=>({t:PRN[k],s:clock(P[k])+(k===nx?' ← الجاية':'')})),{t:'الشروق',s:clock(P.sun)}],'حسب تقويم أم القرى، وتقريبية بفرق دقيقة أو دقيقتين.')}
async function askWx(q,drop){const p=askPlace(q,drop),g=p?await geo1(p):null,ll=g?[g.lat,g.lng]:(myPos||await getFix(8000)||[map.getCenter().lat,map.getCenter().lng]);const[w]=await wxGet([ll]);
  if(!w){ansShow('الطقس','ما قدرت أجيب الطقس الحين.');return}const now=Date.now(),x=wxAt(w,now),hs=[];for(let k=3;k<=24;k+=3){const y=wxAt(w,now+k*36e5);if(y)hs.push(y)}
  const rain=hs.find(y=>y.pp>=40);if(g)map.setView(ll,10);
  ansShow(`${wxIc(x)} الطقس ${g?'في '+esc(g.n):'عندك'}: ${Math.round(x.tmp)}°`,`${wxTx(x)} · يحس كأنه ${Math.round(x.feel)}° · رياح ${Math.round(x.wind)} كم/س<br>${rain?`🌧️ احتمال مطر ${rain.pp}% الساعة ${hr(rain.t)}`:'☀️ ما فيه مطر متوقع خلال 24 ساعة'}${wxDusty(x)?'<br>😷 فيه غبار الحين':''}`,
    hs.map(y=>({t:`${hr(y.t)} ${wxIc(y)} ${Math.round(y.tmp)}°`,s:(y.pp?'مطر '+y.pp+'%':'بدون مطر')+(wxDusty(y)?' · غبار':'')})),'المصدر Open-Meteo.')}
async function askLayerAt(q,key,drop,label,z){const p=askPlace(q,drop),g=p?await geo1(p):null;if(g)flyTo(g.bb,z||12);else if(map.getZoom()<(z||10))map.setZoom(z||10);
  if(!OV[key]){OV[key]=true;ovSave();ovApply()}else{ovNote.ptsk=null;paintPts();paintSand()}
  ansShow(label+(g?' في '+esc(g.n):''),'شغّلت الطبقة على الخريطة، وبيطلع لك العدد بعد التحميل. حرّك الخريطة أو قرّب عشان تشوف أكثر.')}
// أمثلة تظهر لما تضغط على خانة البحث
const ASK_EX=['أزحم طريق بالرياض الحين','حدود حي النرجس','طقس أبها','أقرب محطة بنزين','متى أذان المغرب','من الرياض إلى القصيم','كاميرات ساهر في جدة','رمال للتطعيس قرب الرياض'];
// ================= «رفيق» المساعد الذكي (Claude عبر وسيط Cloudflare) =================
// AI_URL is defined once in 00-ingest.js.
const ai={conv:[],busy:false,thread:[]};
const here=()=>myPos?{lat:myPos[0],lng:myPos[1],src:'موقع المستخدم'}:{lat:map.getCenter().lat,lng:map.getCenter().lng,src:'وسط الخريطة'};
// يجيب موقع الجوال الحين إذا ما كان محدد (بدل ما نرجع لوسط الخريطة)
function getFix(ms=15000){if(myPos)return Promise.resolve(myPos);if(!navigator.geolocation)return Promise.resolve(null);
  return new Promise(ok=>{let done=false;const fin=v=>{if(!done){done=true;ok(v)}};setTimeout(()=>fin(myPos||null),ms+500);
    try{navigator.geolocation.getCurrentPosition(q=>{setMyDot([q.coords.latitude,q.coords.longitude],q.coords.accuracy,q.timestamp);fin(myPos)},e=>{if(e.code===1)toast('اسمح للمتصفح باستخدام موقعك من الإعدادات',5000);fin(null)},{enableHighAccuracy:true,maximumAge:10000,timeout:ms})}catch(e){fin(null)}})}
// تحديد المكان لأدوات رفيق: إحداثيات صريحة، أو واحد من الربع/نقطة التجمّع، أو اسم مكان، أو موقع المستخدم الفعلي (نحاول نجيبه قبل ما نرجع لوسط الخريطة)
async function placeLL(a){if(a&&isFinite(a.lat)&&isFinite(a.lng))return{lat:+a.lat,lng:+a.lng,n:a.place||''};
  const q=a&&a.place?String(a.place).trim():'',k=normAr(q);
  const isMe=!q||/^(موقعي|مكاني|هنا|عندي|انا|حولي|قريب مني|موقعي الحالي|مكاني الحالي|موقعي الحين|مكاني الحين)$/.test(k);
  if(!isMe){const t=tripFind(q);if(t)return{lat:t.ll[0],lng:t.ll[1],n:t.n};const g=await geo1(q);if(g)return g;throw new Error('ما لقيت المكان: '+q)}
  if(!myPos)await getFix(10000);
  if(myPos)return{lat:myPos[0],lng:myPos[1],n:'موقعك'};
  const c=map.getCenter();return{lat:c.lat,lng:c.lng,n:'وسط الخريطة (موقع المستخدم ما تحدد، نبّهه يسمح بالموقع)'}}
const r1=v=>Math.round(v*10)/10;
const AI_TOOLS=[
 {name:'where_am_i',description:'موقع المستخدم الحالي (أو وسط الخريطة إذا الموقع مقفل) واسم المكان القريب، وهل هو في رحلة جماعية.',input_schema:{type:'object',properties:{}},
  run:async()=>{await getFix(12000);const h=here();return{...h,near:nearName([h.lat,h.lng])||null,map_zoom:map.getZoom(),in_group_trip:!!live.joined,...(myPos?{}:{note:'ما قدرت أحدد موقع الجوال (الموقع مقفل أو ما وصل)، هذا وسط الخريطة. لا تعتبره موقع المستخدم، وقل له يسمح بالموقع أو يضغط زر تحديد الموقع.'})}}},
 {name:'find_place',description:'يبحث عن مكان بالاسم في السعودية (مدينة، حي، معلم، جبل، وادي) ويرجع الإحداثيات.',input_schema:{type:'object',properties:{query:{type:'string'}},required:['query']},
  run:async a=>{{const t=tripFind(a.query);if(t)return[{name:t.n+' (من الربع في الرحلة)',lat:+t.ll[0].toFixed(5),lng:+t.ll[1].toFixed(5),type:'trip_member'}]}const h=cityHit(a.query);if(h)return[{name:h.n+'، السعودية',lat:h.lat,lng:h.lng,type:'city'}];const c=map.getCenter();let j=[];try{j=await(await nomFetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=ar&countrycodes=sa&q=${encodeURIComponent(a.query)}&viewbox=${c.lng-3},${c.lat+3},${c.lng+3},${c.lat-3}`)).json()}catch(e){}
    if(!j.length){const g=await geo1(a.query);return g?[{name:g.n,lat:+g.lat.toFixed(5),lng:+g.lng.toFixed(5),type:g.type}]:[]}
    return j.map(x=>({name:String(x.display_name).split('،').slice(0,3).join('، '),lat:+(+x.lat).toFixed(5),lng:+(+x.lon).toFixed(5),type:x.type}))}},
 {name:'show_on_map',description:'يحط علامة على الخريطة ويروح لها.',input_schema:{type:'object',properties:{lat:{type:'number'},lng:{type:'number'},label:{type:'string'},zoom:{type:'number'}},required:['lat','lng']},
  run:async a=>{ai.place={lat:+a.lat,lng:+a.lng,n:a.label||'المكان'};L.marker([a.lat,a.lng],{icon:L.divIcon({className:'',html:'<div class="nearmk">★</div>',iconSize:[26,26],iconAnchor:[13,13]})}).on('click',()=>showFound(+a.lat,+a.lng,a.label||'المكان')).bindTooltip(esc(a.label||''),{permanent:!!a.label,direction:'top'}).addTo(askLayer);map.setView([a.lat,a.lng],a.zoom||14);return{ok:true}}},
 {name:'traffic_now',description:'الزحمة المباشرة الحين حول مكان (نصف قطر تقريباً 25 كم): أزحم المقاطع مرتبة بالتأخير، وترسمها على الخريطة وتشغّل طبقة الزحمة.',input_schema:{type:'object',properties:{place:{type:'string'},lat:{type:'number'},lng:{type:'number'}}},
  run:async a=>{if(!TT_KEY){if(typeof trfOK==="function"&&trfOK()){if(!OV.traffic){OV.traffic=true;ovSave();ovApply()}return{ok:true,layer:"on",note:"شغّلت طبقة الزحمة على الخريطة (الأحمر زحمة شديدة والأصفر متوسطة والأخضر سالك). قائمة المقاطع بالتأخير غير متاحة الحين"}}return{error:"traffic_unavailable"}}const c=await placeLL(a),r=.22,bb=[c.lng-r,c.lat-r*.9,c.lng+r,c.lat+r*.9].map(v=>v.toFixed(4)).join(',');if(!OV.traffic){OV.traffic=true;ovSave();ovApply()}
    const f=encodeURIComponent('{incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,events{description},from,to,length,delay,roadNumbers}}}');
    const j=await(await fetch(`https://api.tomtom.com/traffic/services/5/incidentDetails?key=${TT_KEY}&bbox=${bb}&fields=${f}&language=ar&timeValidityFilter=present`)).json();
    const jams=(j.incidents||[]).filter(x=>x.properties&&(x.properties.iconCategory===6||x.properties.delay>0)).sort((x,y)=>(y.properties.delay||0)-(x.properties.delay||0)).slice(0,8);
    jams.forEach((x,i)=>{const co=x.geometry.coordinates,ll=(x.geometry.type==='Point'?[co]:co).map(v=>[v[1],v[0]]);if(ll.length>1)L.polyline(ll,{color:x.properties.magnitudeOfDelay>=3?'#b3001b':'#e5253a',weight:9,opacity:.85}).bindTooltip(`${i+1}`,{permanent:true,direction:'center',className:'jamn'}).addTo(askLayer)});
    if(askLayer.getLayers().length)askFit(askLayer.getBounds(),14);else map.setView([c.lat,c.lng],11);
    return{area:c.n,count:jams.length,jams:jams.map((x,i)=>{const P=x.properties;return{n:i+1,road:(P.roadNumbers||[])[0]||null,from:P.from,to:P.to,delay_min:Math.round((P.delay||0)/60),length_km:r1((P.length||0)/1000),severity:P.magnitudeOfDelay,note:(P.events||[]).map(e=>e.description).join('، ')||null}})}}},
 {name:'compare_routes',description:'يقارن طرق السيارة بين مكانين بالزحمة الحية: المسافة، الوقت، التأخير، الوقود باللتر والريال، والطرق البديلة، ويرسمها على الخريطة. استخدم "موقعي" للموقع الحالي.',input_schema:{type:'object',properties:{from:{type:'string'},to:{type:'string'}},required:['from','to']},
  run:async a=>{const A=await placeLL({place:a.from}),B=await placeLL({place:a.to}),rs=await ttRoutes([[A.lat,A.lng],[B.lat,B.lng]]);if(!rs||!rs.length)return{error:'ما لقيت طريق'};
    rs.forEach((r,i)=>L.polyline(r.geo,{color:i?'#7d8aa3':'#2a6cf0',weight:i?6:7,opacity:.85}).bindTooltip('طريق '+(i+1),{sticky:true}).addTo(askLayer));askFit(L.latLngBounds(rs[0].geo).pad(.05));
    ai.lastRoute=[[A.lat,A.lng],[B.lat,B.lng],A.n,B.n];const price=FUEL[jc.fuel];
    return{from:A.n,to:B.n,routes:rs.map((r,i)=>{const L0=r.dist/1000*jc.cons/100;return{n:i+1,km:r1(r.dist/1000),minutes:Math.round((r.dur||0)/60),traffic_delay_min:Math.round((r.delay||0)/60),avg_kmh:Math.round(r.dist/1000/((r.dur||1)/3600)),fuel_l:r1(L0),fuel_sar:Math.round(L0*price),arrive:clock(Date.now()+(r.dur||0)*1000)}}),fuel:{type:jc.fuel,cons_l_100km:jc.cons,price_sar:price}}}},
 {name:'app_action',description:'ينفّذ أمر في التطبيق نفسه بطلب المستخدم (صوتياً أو كتابةً): الرجوع على نفس الأثر (back_track)، تشغيل/إنهاء القيادة، الصوت، الوضع الليلي، اتجاه الخريطة، موقعي، التكبير، مشاركة الموقع، اللاسلكي، الطقس، الطبقات (مطر/سحب/زحمة/كاميرات/رمال)، نوع الخريطة، الشاشات. استخدمه بدل الشرح إذا المستخدم طلب ينفّذ شي.',input_schema:{type:'object',properties:{action:{type:'string',enum:["back_track", "drive_start", "panel_small", "mute", "night_on", "heading_up", "my_location", "share_location", "speaker_on", "weather", "clear_saved", "rain_on", "traffic_on", "sand_on", "map_satellite", "route_offroad", "share_app", "drive_end", "panel_big", "unmute", "night_off", "north_up", "zoom_in", "zoom_out", "walkie", "speaker_off", "route_screen", "offline_maps", "clear_search", "rain_off", "clouds_on", "clouds_off", "traffic_off", "cams_on", "cams_off", "sand_off", "map_normal", "close"]}},required:['action']},run:async a=>({ok:runAction(a.action)})},
 {name:'route_to_member',description:'يرسم الطريق من موقع المستخدم إلى واحد من الربع في الرحلة الجماعية (بالاسم) أو إلى نقطة التجمّع (اكتب «نقطة التجمع»). استخدمه لما يقول «ارسم/ودني/دلني الطريق بيني وبين فلان» أو «لنقطة التجمع».',
  input_schema:{type:'object',properties:{name:{type:'string'}},required:['name']},
  run:async a=>{const r=routeToMember(a.name);return r.ok?{ok:true,to:r.n,km:r.km}:{ok:false,error:r.err}}},
 {name:'invite_people',description:'يجهّز رحلة جماعية (إذا ما فيه رحلة) ويصنع رابط دعوة خاص لكل شخص، ويفتح قائمة الإرسال بواتساب. استخدمه لما يقول المستخدم «ارسل الرابط/المباشر/الدعوة لفلان وفلان». الأسماء كما قالها.',
  input_schema:{type:'object',properties:{names:{type:'array',items:{type:'string'}}},required:['names']},
  run:async a=>{const ok=await voiceInvite(a.names||[]);return ok?{ok:true,people:invq.list.map(x=>({name:x.n,has_phone:!!x.p})),note:'القائمة مفتوحة للمستخدم، يضغط «أرسل» عند كل اسم'}:{ok:false}}},
 {name:'save_contact',description:'يحفظ رقم جوال شخص من الربع في دفتر التطبيق عشان تنرسل له الدعوات بواتساب مباشرة.',
  input_schema:{type:'object',properties:{name:{type:'string'},phone:{type:'string'}},required:['name','phone']},
  run:async a=>crewSave(a.name,a.phone)?{ok:true}:{ok:false,error:'الرقم غير صحيح'}},
 {name:'places_in_area',description:'يجيب أسماء الهجر والقرى والتجمعات والآبار والمعالم المسماة داخل مربع على الخريطة (من خريطة OpenStreetMap). استخدمه لما يطلب المستخدم «الهجر» أو «القرى» أو «الآبار» في منطقة مثل الربع الخالي، أو لما find_place ما يلقى مكان صغير في البر. أعط حدود المربع بالدرجات، وأقصى حجم 8 درجات في كل اتجاه.',
  input_schema:{type:'object',properties:{south:{type:'number'},west:{type:'number'},north:{type:'number'},east:{type:'number'},kind:{type:'string',enum:['settlements','wells','all']}},required:['south','west','north','east']},
  run:async a=>{let S=+a.south,W=+a.west,N=+a.north,E=+a.east;if(![S,W,N,E].every(isFinite))return{ok:false,error:'حدود غير صالحة'};if(S>N)[S,N]=[N,S];if(W>E)[W,E]=[E,W];
    if(N-S>8){const m=(N+S)/2;S=m-4;N=m+4}if(E-W>8){const m=(E+W)/2;W=m-4;E=m+4}
    const box=[S,W,N,E].map(x=>x.toFixed(3)).join(','),k=a.kind||'all';
    const set=`node["place"~"^(city|town|village|hamlet|isolated_dwelling|locality|neighbourhood)$"]["name"](${box});way["place"~"^(village|hamlet|isolated_dwelling|locality)$"]["name"](${box});`;
    const wel=`node["man_made"="water_well"]["name"](${box});node["amenity"~"^(drinking_water|fuel)$"]["name"](${box});node["natural"="spring"]["name"](${box});`;
    const q=`[out:json][timeout:25];(${k==='wells'?wel:k==='settlements'?set:set+wel});out center 200;`;
    let els=null;try{els=await overpass(q)}catch(e){}
    if(!els)return{ok:false,error:'خدمة الخرائط ما ردّت، جرّب بعد شوي'};
    const out=[],seen=new Set();for(const e of els){const t=e.tags||{},la=e.lat??(e.center&&e.center.lat),ln=e.lon??(e.center&&e.center.lon);const nm=t['name:ar']||t.name;if(!nm||!isFinite(la)||seen.has(nm))continue;seen.add(nm);
      out.push({name:nm,lat:+(+la).toFixed(5),lng:+(+ln).toFixed(5),kind:t.place||t.man_made||t.amenity||t.natural||''})}
    return{ok:true,count:out.length,places:out.slice(0,80),note:out.length?undefined:'ما فيه أماكن مسماة في هذا المربع على الخريطة'}}},
 {name:'set_route_points',description:'يرسم مسار في شاشة «طريق ومسافة» من نقاط مرتبة: البداية، ونقاط المرور، والوصول. استخدمه لما يطلب المستخدم رسم مسار حسب وصف. حدّد إحداثيات كل مكان بـ find_place أولاً، ولا تخمّن إحداثيات. mode: bar للطرق البرية، line للخط المستقيم بين النقاط، car للمعبّد.',
  input_schema:{type:'object',properties:{points:{type:'array',minItems:2,maxItems:25,items:{type:'object',properties:{lat:{type:'number'},lng:{type:'number'},name:{type:'string'}},required:['lat','lng']}},mode:{type:'string',enum:['bar','line','car']}},required:['points']},
  run:async a=>{const P=(Array.isArray(a.points)?a.points:[]).map(p=>[+p.lat,+p.lng]).filter(p=>isFinite(p[0])&&isFinite(p[1])&&p[0]>10&&p[0]<35&&p[1]>30&&p[1]<62);
    if(P.length<2)return{ok:false,error:'نقاط غير صالحة'};const n=a.points;pts=P;
    ends={a:{ll:P[0],n:String(n[0].name||'البداية').slice(0,60)},b:{ll:P[P.length-1],n:String(n[n.length-1].name||'الوصول').slice(0,60)}};pendB=null;
    mname=mname||'مسار حسب الوصف';const md=['bar','line','car'].includes(a.mode)?a.mode:(mode==='walk'?'bar':mode);
    ai.drewOK=true;setView('measure',false);setMode(md);map.fitBounds(L.latLngBounds(P).pad(.2));return{ok:true,points:P.length,mode:md}}},
 {name:'open_route_screen',description:'يفتح شاشة «طريق ومسافة» على آخر طريق قارنته، عشان يبدأ القيادة أو يحفظه. استخدمه إذا طلب المستخدم يبدأ أو يفتح الطريق.',input_schema:{type:'object',properties:{}},
  run:async()=>{const L0=ai.lastRoute;if(!L0)return{error:'قارن طريق أول'};pts=[L0[0],L0[1]];ends={a:{ll:L0[0],n:L0[2]},b:{ll:L0[1],n:L0[3]}};mode='car';setTimeout(()=>{setView('measure',false);update()},1200);return{ok:true}}},
 {name:'weather',description:'الطقس الحين وكل 3 ساعات لمدة يومين لمكان: الحرارة، الإحساس، احتمال وكمية المطر، الرياح، الغبار، الرؤية، الأشعة، ومتى المغرب.',input_schema:{type:'object',properties:{place:{type:'string'},lat:{type:'number'},lng:{type:'number'}}},
  run:async a=>{const c=await placeLL(a),[w]=await wxGet([[c.lat,c.lng]]);if(!w)return{error:'تعذّر'};const now=Date.now(),f=y=>y&&{time:new Date(y.t).toLocaleString('ar-SA-u-nu-latn',{weekday:'short',hour:'numeric'}),temp:Math.round(y.tmp),feels:Math.round(y.feel),desc:wxTx(y),rain_pct:y.pp,rain_mm:y.pr,wind:Math.round(y.wind),gust:Math.round(y.gust),dust:wxDusty(y),visibility_km:y.vis!=null?r1(y.vis/1000):null,uv:y.uv};
    const hs=[];for(let k=3;k<=48;k+=3)hs.push(f(wxAt(w,now+k*36e5)));const P=prayers(c.lat,c.lng,now);return{place:c.n,now:f(wxAt(w,now)),next:hs.filter(Boolean),maghrib:clock(P.maghrib),sunrise:clock(P.sun)}}},
 {name:'nearby',description:'أقرب الأماكن من نوع معيّن حول مكان أو حول المستخدم، مرتبة بالمسافة، وترسمها مرقّمة على الخريطة. الأنواع: fuel, mosque, pharmacy, hospital, restaurant, cafe, supermarket, atm, car_repair, hotel, toilets, park, police, school, mall, camping, viewpoint.',input_schema:{type:'object',properties:{category:{type:'string'},place:{type:'string'},radius_km:{type:'number'}},required:['category']},
  run:async a=>{const T={fuel:'["amenity"="fuel"]',mosque:'["amenity"="place_of_worship"]',pharmacy:'["amenity"="pharmacy"]',hospital:'["amenity"~"hospital|clinic"]',restaurant:'["amenity"~"restaurant|fast_food"]',cafe:'["amenity"="cafe"]',supermarket:'["shop"~"supermarket|convenience"]',atm:'["amenity"~"atm|bank"]',car_repair:'["shop"~"car_repair|tyres"]',hotel:'["tourism"~"hotel|motel|apartment|guest_house"]',toilets:'["amenity"="toilets"]',park:'["leisure"~"park|garden"]',police:'["amenity"="police"]',school:'["amenity"~"school|university"]',mall:'["shop"="mall"]',camping:'["tourism"~"camp_site|picnic_site"]',viewpoint:'["tourism"="viewpoint"]'}[a.category];
    if(!T)return{error:'نوع غير معروف'};const c=await placeLL(a),R=Math.min(50,a.radius_km||10)*1000;const els=await overpass(`[out:json][timeout:20];(node${T}(around:${R},${c.lat},${c.lng});way${T}(around:${R},${c.lat},${c.lng}););out center 80;`);if(!els&&!NMK.fx[a.category])return{error:'تعذّر'};
    const cc=[c.lat,c.lng],osm=(els||[]).map(e=>{const la=e.lat??e.center.lat,ln=e.lon??e.center.lon,t=e.tags||{};return{la,ln,d:hav(cc,[la,ln]),n:t['name:ar']||t.name||'',brand:t.brand||null,h24:t.opening_hours==='24/7'}}),M=(await nmMerge(cc,a.category,osm)).slice(0,10);
    nmDraw(M,a.category);const L0=M.map(x=>({name:x.n||null,brand:x.brand||null,lat:+x.la.toFixed(5),lng:+x.ln.toFixed(5),km:r1(x.d/1000),open_24h:x.h24||undefined,source:x.src==='tt'?'TomTom':x.src==='g'?'Google':'OSM'}));
    if(L0.length)askFit(L.latLngBounds([[c.lat,c.lng],...L0.slice(0,5).map(x=>[x.lat,x.lng])]).pad(.1));return{around:c.n,results:L0}}},
 {name:'neighborhood_bounds',description:'حدود حي أو منطقة: يرسمها على الخريطة ويرجع المساحة والمحيط والمدينة.',input_schema:{type:'object',properties:{name:{type:'string'}},required:['name']},
  run:async a=>{const c=map.getCenter(),q=/^حي\s/.test(a.name)?a.name:'حي '+a.name;const j=await(await nomFetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&polygon_geojson=1&polygon_threshold=0.0002&accept-language=ar&countrycodes=sa&q=${encodeURIComponent(q)}&viewbox=${c.lng-1},${c.lat+1},${c.lng+1},${c.lat-1}`)).json();
    const x=j.find(v=>v.geojson&&/Polygon/.test(v.geojson.type));if(!x)return j[0]?{found:true,boundary:false,lat:+j[0].lat,lng:+j[0].lon,name:j[0].display_name}:{found:false};
    const rings=x.geojson.type==='Polygon'?[x.geojson.coordinates]:x.geojson.coordinates,area=rings.reduce((s,pg)=>s+ringArea(pg[0]),0),per=rings.reduce((s,pg)=>s+lineLen(pg[0].map(v=>[v[1],v[0]])),0);
    const lay=L.geoJSON(x.geojson,{style:{color:'#e8622a',weight:3,dashArray:'8 6',fillColor:'#e8622a',fillOpacity:.12}}).addTo(askLayer);askFit(lay.getBounds());const b=lay.getBounds();
    return{name:x.display_name,area_km2:r1(area/1e6),perimeter_km:r1(per/1000),bbox:{north:+b.getNorth().toFixed(4),south:+b.getSouth().toFixed(4),east:+b.getEast().toFixed(4),west:+b.getWest().toFixed(4)}}}},
 {name:'prayer_times',description:'مواقيت الصلاة (أم القرى) لمكان وليوم.',input_schema:{type:'object',properties:{place:{type:'string'},days_ahead:{type:'number'}}},
  run:async a=>{const c=await placeLL(a),P=prayers(c.lat,c.lng,Date.now()+(a.days_ahead||0)*864e5);return{place:c.n,fajr:clock(P.fajr),sunrise:clock(P.sun),dhuhr:clock(P.dhuhr),asr:clock(P.asr),maghrib:clock(P.maghrib),isha:clock(P.isha)}}},
 {name:'speed_cameras',description:'كاميرات ساهر المسجلة حول مكان (من الخرائط المفتوحة ومن اللي أضافها المستخدم)، ويشغّل طبقة الكاميرات.',input_schema:{type:'object',properties:{place:{type:'string'},radius_km:{type:'number'}}},
  run:async a=>{const c=await placeLL(a),r=Math.min(30,a.radius_km||8)/111;const cs=await fetchCams([c.lat-r,c.lng-r,c.lat+r,c.lng+r]);if(!OV.cams){OV.cams=true;ovSave();ovApply()}map.setView([c.lat,c.lng],12);
    return{around:c.n,count:cs?cs.length:null,note:'كثير من كاميرات ساهر غير مسجلة في الخرائط المفتوحة',cams:(cs||[]).slice(0,15).map(x=>({lat:+x.p[0].toFixed(5),lng:+x.p[1].toFixed(5),max_kmh:x.max||null,red_light:!!x.red}))}}},
 {name:'sand_areas',description:'مناطق الرمال والكثبان والنفود المسجلة حول مكان (للتطعيس والكشتات)، مع المسافة.',input_schema:{type:'object',properties:{place:{type:'string'},radius_km:{type:'number'}}},
  run:async a=>{const c=await placeLL(a),R=Math.min(150,a.radius_km||60)*1000;const els=await overpass(`[out:json][timeout:25];(way["natural"~"^(sand|dune)$"](around:${R},${c.lat},${c.lng});relation["natural"~"^(sand|dune)$"](around:${R},${c.lat},${c.lng}););out center tags 60;`);if(!els)return{error:'تعذّر'};
    const L0=els.filter(e=>e.center).map(e=>({name:(e.tags||{})['name:ar']||(e.tags||{}).name||null,lat:+e.center.lat.toFixed(4),lng:+e.center.lon.toFixed(4),km:r1(hav([c.lat,c.lng],[e.center.lat,e.center.lon])/1000)})).sort((x,y)=>(!!y.name-!!x.name)||x.km-y.km).slice(0,10);
    L0.forEach(x=>L.circleMarker([x.lat,x.lng],{radius:8,color:'#c98a2a',fillColor:'#f0bd62',fillOpacity:.85,weight:2}).bindTooltip('🏜️ '+esc(x.name||'رمال')).addTo(askLayer));if(L0.length)askFit(L.latLngBounds([[c.lat,c.lng],...L0.map(x=>[x.lat,x.lng])]));return{around:c.n,areas:L0}}},
 {name:'map_layers',description:'يشغّل أو يطفّي طبقات الخريطة: rain, cloud, traffic, cams, chk (نقاط التفتيش), relief (الجبال), sand. ويقدر يغيّر نوع الخريطة base: topo, ter, sat, gen.',input_schema:{type:'object',properties:{on:{type:'array',items:{type:'string'}},off:{type:'array',items:{type:'string'}},base:{type:'string'}}},
  run:async a=>{for(const k of a.on||[])if(k in OV)OV[k]=true;for(const k of a.off||[])if(k in OV)OV[k]=false;ovSave();ovApply();if(a.base&&bases[a.base])showBase(a.base);return{layers:Object.fromEntries(OVL.map(([k])=>[k,!!OV[k]])),base:LS.get('rafiq.base','topo')}}},
 {name:'group_trip',description:'حالة الرحلة الجماعية: أعضاء الربع بإحداثياتهم الفعلية (lat,lng) ومسافاتهم عن المستخدم ومتى آخر تحديث، ونقطة التجمّع بإحداثياتها. لأي مسار أو مسافة لعضو أو لنقطة التجمّع استخدم هذي الإحداثيات بالضبط، ولا تستخدم find_place لأسماء الربع.',input_schema:{type:'object',properties:{}},
  run:async()=>{if(!live.joined)return{in_trip:false};const me=myPos;return{in_trip:true,title:live.title||null,destination:live.dest?{name:live.dest.n,lat:live.dest.la,lng:live.dest.ln,km_from_me:me?r1(hav(me,[live.dest.la,live.dest.ln])/1000):null}:null,
    members:[...live.members.values()].map(m=>({name:m.n,lat:+(+m.la).toFixed(5),lng:+(+m.ln).toFixed(5),km_from_me:me?r1(hav(me,[m.la,m.ln])/1000):null,updated_min_ago:Math.round((Date.now()-m.t)/6e4),near:nearName([m.la,m.ln])||null})),points:[...live.pois.values()].map(p=>({type:POI_T[p.k][1],note:p.n,by:p.by,lat:+(+p.la).toFixed(5),lng:+(+p.ln).toFixed(5)}))}}},
];
const aiDefs=()=>AI_TOOLS.map(({name,description,input_schema})=>({name,description,input_schema}));
const TOOL_AR={where_am_i:'أحدد مكانك',find_place:'أدور المكان',invite_people:'أجهّز روابط الدعوة',save_contact:'أحفظ الرقم',places_in_area:'أجمع أسماء الهجر والأماكن',show_on_map:'أحطه على الخريطة',traffic_now:'أشوف الزحمة الحين',compare_routes:'أقارن الطرق',open_route_screen:'أفتح الطريق',weather:'أشوف الطقس',nearby:'أدور الأماكن القريبة',neighborhood_bounds:'أرسم حدود الحي',prayer_times:'أحسب مواقيت الصلاة',speed_cameras:'أدور الكاميرات',sand_areas:'أدور الرمال',map_layers:'أضبط الخريطة',group_trip:'أشوف الربع',web_search:'أبحث في الإنترنت'};
function mdLite(t){return esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^#{1,3}\s*(.+)$/gm,'<b>$1</b>').replace(/^\s*[-•]\s+(.+)$/gm,'<span class="li">• $1</span>').replace(/\n/g,'<br>').replace(/<\/span><br>/g,'</span>').replace(/(<br>){2,}/g,'<br>')}
function aiSpeakLast(){if(ai.busy||!(drv.on||ai.voice||VM.on))return;const last=[...ai.thread].reverse().find(x=>x.r==='a');if(!last||!last.t||ai.spoken===last)return;ai.spoken=last;ai.voice=false;
  let t=String(last.t).replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*#_`>|]/g,' ').replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim();if(t.length>320)t=t.slice(0,t.lastIndexOf(' ',320))+'…';if(t)speak(t,()=>{if(VM.on&&!document.hidden&&/[؟?]/.test(t.slice(-160))){const g=SPG;setTimeout(()=>{if(g===SPG)voiceOnce(true)},350)}})}
function aiPaint(){setTimeout(aiSpeakLast,0);if(ai.draw){// رسم المسار من الوصف: نشتغل بالخلفية بدون لوحة الأسئلة، ونعطي النتيجة بتنبيه
    if(!ai.busy){ai.draw=false;const ok=ai.drewOK;ai.drewOK=false;const last=[...ai.thread].reverse().find(x=>x.r==='a');const b=$('rDraw');if(b)b.disabled=false;
      const goDrv=ai.drive;ai.drive=false;if(ok){const R=$('res');R.hidden=true;askMode(false);ai.conv=[];ai.thread=[];if(view==='measure')render();if(goDrv)setTimeout(()=>{try{startDrive();toast('🚗 شغّلت القيادة',3000)}catch(e){}},900);
        const t=last&&last.t?String(last.t).replace(/[*#_`]/g,'').replace(/\s+/g,' ').trim():'';toast('✨ '+(t?(t.length>200?t.slice(0,t.lastIndexOf(' ',200))+'…':t):'رسمت المسار'),7000);return}
      // ما انرسم: نفتح محادثة رفيق كاملة عشان تشوف الخيارات وترد عليه
      if(!last){toast('ما قدرت أرسم المسار، جرّب توضّح الوصف أكثر',6000);return}
      ai.thread=ai.thread.filter(x=>x.r!=='u');ai.thread.unshift({r:'u',t:'📝 ارسم المسار من الوصف'});if(window.unMin)unMin($('res'));aiPaint();return}
    return}
  const R=$('res');R.hidden=false;askMode(true);
  R.innerHTML=`<div class="ans aich"><div class="ansh"><b>✨ رفيق</b><button class="ib sm" id="ansX" aria-label="إغلاق المحادثة">${ico('x')}</button></div>`+ai.thread.map(m=>m.r==='u'?`<div class="aiu">${esc(m.t)}</div>`:m.r==='s'?`<div class="ais">${esc(m.t)}</div>`:`<div class="aia">${mdLite(m.t)}</div>`).join('')+(ai.busy?'<div class="ais typing"><i></i><i></i><i></i></div>':'')+(!ai.busy&&ai.place?'<div class="pdir" id="pDir"></div>':'')+`</div>`;
  $('ansX').onclick=()=>{dirTok++;measHide(false);R.hidden=true;askLayer.clearLayers();askMode(false);ai.conv=[];ai.thread=[];ai.place=null};if(!ai.busy&&ai.place&&$('pDir'))dirFill($('pDir'),ai.place.lat,ai.place.lng,ai.place.n);R.scrollTop=R.scrollHeight}
function aiErrText(e){const m=String(e&&e.message||e);try{errLog('ai',m)}catch(_){}
  if(m==='daily'){const o=rqGet();o.n=RQ.max;LS.set('rafiq.rq',JSON.stringify(o));return RQ_DONE}
  if(m==='rate'||/^HTTP (429|529)/.test(m))return 'رفيق عليه ضغط الحين، جرّب بعد دقيقة.';
  if(m==='net')return 'ما وصلت لرفيق، تأكد من الإنترنت وجرّب مرة ثانية.';
  if(/credit|balance|billing/i.test(m))return 'رفيق متوقف مؤقتاً (رصيد الخدمة). بلّغ صاحب التطبيق.';
  if(/^HTTP 5/.test(m))return 'خادم رفيق تعطّل لحظياً، جرّب مرة ثانية.';
  return 'ما قدرت أكمل هالطلب ('+m.slice(0,80)+'). جرّب تكتبه بشكل أبسط.'}
// ===== الحد اليومي لرفيق: يحمي الفاتورة، والمزايا الثانية تشتغل عادي =====
// جوال صاحب التطبيق: يفتح الرابط الخاص مرة وحدة وينشال عنه حد التطبيق (حد الخادم الاحتياطي يبقى)
// رمز المالك سر في الخادم (OWNER_CODE). الرابط #owner=<الرمز> يتحقق منه الخادم قبل ما يرفع الحد
try{if(localStorage.getItem('rafiq.owner')==='1'&&!localStorage.getItem('rafiq.ownerCode'))localStorage.removeItem('rafiq.owner')}catch(e){}
(()=>{const m=/[#&]owner=([A-Za-z0-9_-]{8,64})/.exec(location.hash);if(!m)return;try{history.replaceState(null,'',location.pathname)}catch(e){}
  const code=m[1];setTimeout(async()=>{let ok=false;try{const r=await RafiqConfig.workerFetch('/status',{cache:'no-store',headers:{'X-Rafiq-Owner':code}});const j=await r.json();ok=!!j&&j.owner===true}catch(e){}
    try{if(ok){localStorage.setItem('rafiq.owner','1');localStorage.setItem('rafiq.ownerCode',code);RQ.max=100000;toast('👑 تم التحقق: هذا جوال صاحب التطبيق، بدون حد يومي',6000)}else{localStorage.removeItem('rafiq.owner');localStorage.removeItem('rafiq.ownerCode');toast('رمز المالك غير صحيح أو الخادم ما يرد',5000)}}catch(e){}},1500)})();
const RQ={max:LS.get('rafiq.owner','')==='1'?100000:50,dev:(()=>{let d=LS.get('rafiq.anon','');if(!/^[a-z0-9]{12}$/.test(d)){const A='abcdefghijkmnpqrstuvwxyz23456789',b=crypto.getRandomValues(new Uint8Array(12));d='';for(const x of b)d+=A[x%A.length];LS.set('rafiq.anon',d)}return d})()};
const rqDay=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function rqGet(){const o=LSj('rafiq.rq',{});return o.d===rqDay()?o:{d:rqDay(),n:0}}
function rqLeft(){return Math.max(0,RQ.max-rqGet().n)}
function rqUse(){const o=rqGet();o.n++;LS.set('rafiq.rq',JSON.stringify(o));return o.n}
const RQ_DONE='خلصت أسئلتك لرفيق اليوم ('+RQ.max+' سؤال). ترجع بكرة إن شاء الله. باقي التطبيق كله شغّال: الخرائط، والطلعة مع الربع، واللاسلكي، والبوصلة.';
async function aiAsk(q){if(!AI_URL)return toast("رفيق الذكي غير متاح في هذه البيئة");if(ai.busy)return;
  if(!rqLeft()){window.unMin&&unMin($('res'));ai.thread.push({r:'u',t:q},{r:'a',t:RQ_DONE});$('q').value='';aiPaint();use('ai_limit');return}
  rqUse();use('ai');if(rqLeft()===5)setTimeout(()=>toast('باقي لك 5 أسئلة لرفيق اليوم'),1500);window.unMin&&unMin($('res'));ai.busy=true;ai.place=null;dirTok++;askLayer.clearLayers();ai.thread.push({r:'u',t:q});
  const base=ai.conv.length;ai.conv.push({role:'user',content:q});$('q').value='';$('q').placeholder='اسأل رفيق سؤال ثاني…';aiPaint();let fresh=false,tries=0;
  // طلب واحد مع إعادة محاولة تلقائية للأعطال المؤقتة (الشبكة، الخادم مشغول)
  const call=async()=>{for(;;){let r;try{r=await RafiqConfig.workerFetch('',{method:'POST',headers:{'Content-Type':'application/json',...(LS.get('rafiq.ownerCode','')?{'X-Rafiq-Owner':LS.get('rafiq.ownerCode','')}:{})},body:JSON.stringify({messages:ai.conv,tools:aiDefs(),dev:RQ.dev})})}catch(e){if(tries++<2){await new Promise(z=>setTimeout(z,1500*tries));continue}throw new Error('net')}
      if(r.status===429){try{const j=await r.clone().json();if(j&&j.error==='daily')throw new Error('daily')}catch(e){if(e.message==='daily')throw e}}
      if((r.status===429||r.status===529||r.status>=500)&&tries++<2){await new Promise(z=>setTimeout(z,2000*tries));continue}return r}};
  try{for(let step=0;step<8;step++){const r=await call();
      if(r.status===429)throw new Error('rate');if(!r.ok){let m='';try{const t=await r.text();try{const j=JSON.parse(t);m=(j.error&&(j.error.message||j.error.type))||j.error||t}catch(e){m=t}}catch(e){}throw new Error('HTTP '+r.status+(m?': '+String(m).slice(0,140):''))}const j=await r.json();ai.conv.push({role:'assistant',content:j.content});
      for(const b of j.content)if(b.type==='server_tool_use')ai.thread.push({r:'s',t:'🔎 '+TOOL_AR.web_search+'…'});
      const uses=j.content.filter(b=>b.type==='tool_use');
      if(j.stop_reason==='pause_turn')continue;
      if(!uses.length){const txt=j.content.filter(b=>b.type==='text').map(b=>b.text).join('').trim();ai.thread.push({r:'a',t:txt||'ما عندي جواب واضح، جرّب تسأل بشكل ثاني.'});break}
      const results=[];for(const u of uses){ai.thread.push({r:'s',t:'🔧 '+(TOOL_AR[u.name]||u.name)+'…'});aiPaint();const T=AI_TOOLS.find(t=>t.name===u.name);let out;
        try{out=T?await T.run(u.input||{}):{error:'أداة غير معروفة'}}catch(e){out={error:String(e.message||e).slice(0,200)}}
        results.push({type:'tool_result',tool_use_id:u.id,content:JSON.stringify(out).slice(0,12000)})}
      ai.conv.push({role:'user',content:results})}
  }catch(e){
    // نرجّع المحادثة لحالتها قبل هالسؤال عشان ما تنكسر الأسئلة اللي بعده (كان يبقى طلب أداة بدون نتيجة فتفشل كل الأسئلة)
    ai.conv.length=base;
    // سؤال متابعة فشل بسبب المحادثة نفسها (400): نعيده مرة وحدة كبداية محادثة جديدة
    if(/^HTTP 400/.test(e.message)&&base>0&&!aiAsk.retrying){ai.conv=[];ai.thread=ai.thread.filter(m=>m.r!=='s');ai.thread.pop();ai.busy=false;aiAsk.retrying=true;try{await aiAsk(q)}finally{aiAsk.retrying=false}return}
    console.warn('AI',e);
    if(e.message!=='rate'&&ai.thread.filter(m=>m.r==='u').length===1){ai.thread=[];ai.busy=false;$('res').hidden=true;askMode(false);console.warn('AI',e);toast('رفيق ما اشتغل ('+String(e.message||e).slice(0,120)+')، جاوبتك بالبحث العادي',7000);if(await smartAsk(q))return;$('q').value=q;$('fSearch').dataset.noai='1';$('fSearch').requestSubmit();return}ai.thread.push({r:'a',t:aiErrText(e)})}
  // نخلي المحادثة قصيرة عشان التكلفة
  ai.thread=ai.thread.filter((m,i,a)=>m.r!=='s'||i>a.length-6);if(ai.conv.length>24){let k=ai.conv.length-16;while(k<ai.conv.length&&!(ai.conv[k].role==='user'&&typeof ai.conv[k].content==='string'))k++;ai.conv=ai.conv.slice(k)}
  ai.busy=false;aiPaint()}

// البحث بالصوت (عربي سعودي)
{const SR=window.SpeechRecognition||window.webkitSpeechRecognition,mic=$('bMic');let rec=null;
  if(!SR)mic.onclick=()=>toast('متصفحك ما يدعم الكلام. جرّب Chrome أو Safari الحديث');
  else mic.onclick=()=>{if(rec){rec.stop();return}vmStop();try{speechSynthesis.cancel()}catch(e){}rec=new SR();rec.lang='ar-SA';rec.interimResults=true;rec.maxAlternatives=1;const q=$('q'),ph=q.placeholder;let said='';
    rec.onstart=()=>{mic.classList.add('on');q.value='';q.placeholder='تكلّم الحين… 🎙️';buzz(30)};
    rec.onresult=e=>{said=[...e.results].map(r=>r[0].transcript).join(' ');q.value=said;q.dispatchEvent(new Event('input'))};
    rec.onerror=e=>{toast(e.error==='not-allowed'||e.error==='service-not-allowed'?'اسمح للمتصفح يستخدم المايكروفون من إعدادات الموقع':e.error==='no-speech'?'ما سمعت شي، جرّب مرة ثانية':'تعذّر التعرف على الصوت')};
    rec.onend=()=>{mic.classList.remove('on');q.placeholder=ph;rec=null;vmLater(1500);if(said.trim()){if(voiceCmd(said)){q.value='';q.blur()}else{ai.voice=true;$('fSearch').requestSubmit()}}};
    try{rec.start()}catch(e){rec=null;toast('تعذّر تشغيل المايكروفون')}}}

