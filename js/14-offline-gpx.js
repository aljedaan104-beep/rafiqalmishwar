// رفيق المشوار: الخرائط بدون نت، GPX، نقاط وتنبيهات الربع
// ================= خرائط بدون إنترنت =================
const TILES='rafiq-tiles-v1',TILE_MAX=9000;
const OFF_URL={gen:[ESRI+'World_Street_Map/MapServer/tile/{z}/{y}/{x}'],topo:[ESRI+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}'],sat:[ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}',ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}']};
const OFF_KB={gen:16,topo:20,sat:30};
let offAreas=LSj('rafiq.offAreas',[]);if(!Array.isArray(offAreas))offAreas=[];
const off={busy:false,done:0,total:0,fail:0,stop:false,layer:null,est:null};
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update();return r}).catch(()=>{});
const tX=(lng,z)=>Math.floor((lng+180)/360*2**z),tY=(lat,z)=>{const r=lat*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z)};
const tMeters=(lat,z)=>40075016*Math.cos(lat*Math.PI/180)/2**z;
function tilesBox(b,z0,z1){const s=new Set();for(let z=z0;z<=z1;z++){const x0=tX(b[1],z),x1=tX(b[3],z),y0=tY(b[2],z),y1=tY(b[0],z);
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)s.add(z+'/'+x+'/'+y)}return s}
function tilesRoute(geo,z0,z1){const s=new Set();for(let z=z0;z<=z1;z++){const n=2**z;
  for(let i=0;i<geo.length;i++){const a=geo[i],b=geo[i+1]||a,d=hav(a,b),step=tMeters(a[0],z)/3,k=Math.max(1,Math.ceil(d/step));
    for(let j=0;j<k;j++){const la=a[0]+(b[0]-a[0])*j/k,ln=a[1]+(b[1]-a[1])*j/k,x=tX(ln,z),y=tY(la,z);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const xx=x+dx,yy=y+dy;if(yy>=0&&yy<n)s.add(z+'/'+((xx%n+n)%n)+'/'+yy)}}}}return s}
const tileUrls=(keys,layer)=>{const out=[];for(const k of keys){const[z,x,y]=k.split('/');for(const t of OFF_URL[layer])out.push(t.replace('{z}',z).replace('{x}',x).replace('{y}',y))}return out};
const curBase=()=>{const b=LS.get('rafiq.base','vec');return OFF_URL[b]?b:'gen'};
function offPlan(kind){const layer=off.layer||curBase(),per=OFF_URL[layer].length;
  if(kind==='route'){const r=jRoute(),g=r?r.geo:(poly?poly.getLatLngs().map(l=>[l.lat,l.lng]):null);if(!g||g.length<2)return null;
    const geo=thin(g,600);for(let z1=15;z1>=10;z1--){const k=tilesRoute(geo,8,z1);if(k.size*per<=TILE_MAX)return{kind,layer,keys:k,z1,geo,name:'طريق '+(endName('a')||'')+' ← '+(endName('b')||'')}}return null}
  const B=map.getBounds(),b=[B.getSouth(),B.getWest(),B.getNorth(),B.getEast()],z=Math.round(map.getZoom()),z0=Math.max(5,z-2);
  for(let z1=Math.min(16,z+4);z1>=z;z1--){const k=tilesBox(b,z0,z1);if(k.size*per<=TILE_MAX)return{kind,layer,keys:k,z0,z1,box:b,name:nearName([map.getCenter().lat,map.getCenter().lng])||'منطقة '+new Date().toLocaleDateString('ar-SA-u-nu-latn')}}
  return{kind,layer,keys:null,z1:z,box:b}}
const offMB=p=>p&&p.keys?Math.max(1,Math.round(p.keys.size*OFF_URL[p.layer].length*OFF_KB[p.layer]/1024)):0;
function areaKeys(a){return a.kind==='route'?tilesRoute(a.geo,8,a.z1):tilesBox(a.box,a.z0,a.z1)}
async function offSave(p){if(off.busy||!p||!p.keys)return;if(!('caches' in window))return toast('متصفحك ما يدعم حفظ الخرائط');
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  const urls=tileUrls(p.keys,p.layer),c=await caches.open(TILES);Object.assign(off,{busy:true,done:0,total:urls.length,fail:0,stop:false});render();
  let i=0;const worker=async()=>{while(i<urls.length&&!off.stop){const u=urls[i++];
      try{if(!await c.match(u)){const r=await fetch(u,{mode:'cors'});if(!r.ok)throw 0;await c.put(u,r)}}catch(e){off.fail++}
      off.done++;if(off.done%25===0)offPaint()}};
  await Promise.all(Array.from({length:6},worker));
  const ok=!off.stop;off.busy=false;
  if(ok){const a={id:rnd(6),kind:p.kind,layer:p.layer,name:p.name,z0:p.kind==='route'?8:p.z0,z1:p.z1,n:urls.length,d:new Date().toLocaleDateString('ar-SA-u-nu-latn')};
    if(p.box)a.box=p.box.map(v=>+v.toFixed(5));if(p.geo)a.geo=thin(p.geo,300).map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)]);
    offAreas.unshift(a);LS.set('rafiq.offAreas',JSON.stringify(offAreas));
    if(LS.get('rafiq.esri','')!=='1'){LS.set('rafiq.esri','1');useEsri()}
    toast(off.fail>urls.length*.2?'انحفظ جزء من الخريطة فقط، جرّب مرة ثانية والشبكة أقوى':'انحفظت الخريطة ✅ تشتغل الحين بدون نت',5000)}
  else toast('وقفت الحفظ');render()}
async function offDelete(a){const keep=new Set();offAreas.filter(x=>x!==a&&x.layer===a.layer).forEach(x=>areaKeys(x).forEach(k=>keep.add(k)));
  const c=await caches.open(TILES),ks=[...areaKeys(a)].filter(k=>!keep.has(k));for(const u of tileUrls(ks,a.layer))await c.delete(u);
  offAreas=offAreas.filter(x=>x!==a);LS.set('rafiq.offAreas',JSON.stringify(offAreas));render();toast('حذفت «'+a.name+'»')}
function offPaint(){const b=$('ofBar');if(b){b.style.width=(off.total?off.done/off.total*100:0)+'%';S('ofTxt',off.done+' من '+off.total)}}
function useEsri(){const swap=(old,url)=>{const on=map.hasLayer(old),l=L.tileLayer(url,{maxZoom:19,attribution:'&copy; Esri'});if(on){map.removeLayer(old);l.addTo(map).bringToBack()}return l};
  generic=swap(generic,OFF_URL.gen[0]);topo=swap(topo,OFF_URL.topo[0])}
if(LS.get('rafiq.esri','')==='1')useEsri();
// ===== الخرائط بدون نت: نبدّل للخريطة المحفوظة تلقائياً، وننبه إذا طلعت من المنطقة المحفوظة =====
var offCov={sets:new Map(),warned:0,outT:0};
function offHas(a,ll){if(a.box){const b=a.box,m=.02;if(ll[0]>=b[0]-m&&ll[0]<=b[2]+m&&ll[1]>=b[1]-m&&ll[1]<=b[3]+m)return true;return false}
  let st=offCov.sets.get(a.id);if(!st){st=tilesRoute(a.geo,a.z1,a.z1);offCov.sets.set(a.id,st)}return st.has(a.z1+'/'+tX(ll[1],a.z1)+'/'+tY(ll[0],a.z1))}
const offCovered=ll=>offAreas.some(a=>offHas(a,ll));
var netDown=false;const isOff=()=>!navigator.onLine||netDown;
function offAuto(){if(!isOff()||!offAreas.length)return;const b=LS.get('rafiq.base','vec');
  const here=myPos||[map.getCenter().lat,map.getCenter().lng],a=offAreas.find(x=>offHas(x,here))||offAreas[0];if(b===a.layer)return;
  if(LS.get('rafiq.esri','')!=='1'){LS.set('rafiq.esri','1');useEsri()}showBase(a.layer);toast('🗺 انقطع النت، فتحت لك الخريطة المحفوظة على جوالك',5000)}
function offWatch(){if(!isOff()||!myPos||!offAreas.length)return;const inside=offCovered(myPos),now=Date.now();
  if(inside){offCov.outT=0;return}if(!offCov.outT)offCov.outT=now;
  if(now-offCov.outT>20000&&now-offCov.warned>10*60000){offCov.warned=now;beep('near');toast('⚠️ طلعت من المنطقة المحفوظة على جوالك. الخريطة ممكن ما تظهر، لكن موقعك والبوصلة وأثر الرجوع شغالين',8000)}}
// تذكير قبل الطلعة: إذا فيه نقطة تجمّع أو مسار بري ومنطقته مو محفوظة
var offTipT=0;function offTip(ll){if(!ll||Date.now()-offTipT<30*60000||offCovered(ll))return;offTipT=Date.now();
  setTimeout(()=>toast('💡 قبل تطلع: احفظ خريطة الطريق من «خرائط بدون نت» عشان تظهر لك في البر بدون شبكة',7000),2500)}
window.addEventListener('offline',()=>{toast('انقطع الإنترنت. موقعك والتسجيل والخرائط المحفوظة شغالة',5000);setTimeout(offAuto,1200)});
setTimeout(offAuto,2500);
// فحص النت الفعلي: في البر الجوال ممكن يبين شبكة بدون بيانات، فنجرّب طلب صغير كل دقيقة وأنت تتحرك
let netFails=0,netBase=null;
async function netProbe(){if(!navigator.onLine){netFails=2}else{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),6000);
    try{const r=await fetch('https://tiles.openfreemap.org/styles/liberty?_='+Date.now(),{cache:'no-store',signal:ac.signal});netFails=r.ok?0:netFails+1}catch(e){netFails++}clearTimeout(tm)}
  const down=netFails>=2;if(down&&!netDown){netDown=true;netBase=LS.get('rafiq.base','vec');toast('📶 الشبكة ضعيفة ما فيها بيانات. موقعك والبوصلة وأثر الرجوع شغالين',6000);setTimeout(offAuto,300)}
  else if(!down&&netDown){netDown=false;toast('📶 رجع النت');if(netBase&&LS.get('rafiq.base','')!==netBase){showBase(netBase)}netBase=null}}
window.netProbe=netProbe;
setInterval(()=>{if(document.visibilityState==='visible'&&(drv.on||(typeof mv!=='undefined'&&mv.on)||live.joined||track.on||netDown))netProbe()},60000);
wtUI();
window.addEventListener('online',()=>{toast('رجع الإنترنت');if(live.room&&!live.cli)connect()});

// ================= ملف GPX =================
function gpxStr(name,trk,wpts){const x=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])),f=v=>(+v).toFixed(6);
  return'<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Rafiq Almishwar - rafiqalmishwar.com" xmlns="http://www.topografix.com/GPX/1/1">\n'
    +`<metadata><name>${x(name)}</name><time>${new Date().toISOString()}</time></metadata>\n`
    +(wpts||[]).map(w=>`<wpt lat="${f(w[0])}" lon="${f(w[1])}"><name>${x(w[2])}</name>${w[3]?`<desc>${x(w[3])}</desc>`:''}</wpt>\n`).join('')
    +(trk&&trk.length>1?`<trk><name>${x(name)}</name><trkseg>\n`+trk.map(p=>`<trkpt lat="${f(p[0])}" lon="${f(p[1])}">${p[2]?`<time>${new Date(p[2]).toISOString()}</time>`:''}</trkpt>`).join('\n')+'\n</trkseg></trk>\n':'')+'</gpx>\n'}
async function saveGpx(name,trk,wpts){if((!trk||trk.length<2)&&!(wpts&&wpts.length))return toast('ما فيه مسار أو نقاط أصدّرها');
  const fn=(String(name||'rafiq').replace(/[\\/:*?"<>|#&'%]/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'rafiq')+'.gpx',type='application/gpx+xml',blob=new Blob([gpxStr(name,trk,wpts)],{type});
  try{const fl=new File([blob],fn,{type});if(isPhone&&navigator.canShare&&navigator.canShare({files:[fl]})){await navigator.share({files:[fl],title:fn});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);toast('نزّلت الملف '+fn)}
function curGeo(){const r=jRoute();if(r)return r.geo;if(poly&&mode!=='line')return poly.getLatLngs().map(l=>[l.lat,l.lng]);return pts}
const ptsWpts=()=>pts.length?[[pts[0][0],pts[0][1],endName('a')||'البداية'],...pts.slice(1,-1).map((p,i)=>[p[0],p[1],'نقطة '+(i+1)]),...(pts.length>1?[[pts[pts.length-1][0],pts[pts.length-1][1],endName('b')||'الوجهة']]:[])]:[];

// ================= نقاط الربع =================
const POI_T={camp:['⛺','مخيم'],sand:['🏜️','تغريز / رمل ناعم'],water:['💧','ماء'],fuel:['⛽','محطة وقود'],danger:['⚠️','خطر'],view:['📸','منظر حلو'],pin:['📍','نقطة']};
const poiDraft={k:'camp',n:''};
const poiIcon=p=>L.divIcon({className:'',html:`<div class="poimk ${p.k}"><b><i>${POI_T[p.k][0]}</i></b>${p.n?`<span>${esc(p.n)}</span>`:''}</div>`,iconSize:null,iconAnchor:[17,36]});
function upsertPoi(id,d){const la=+d.la,ln=+d.ln;if(!isFinite(la)||!isFinite(ln)||!POI_T[d.k])return;const prev=live.pois.get(id);
  const p={id,k:d.k,n:String(d.n||'').slice(0,60),la,ln,by:String(d.by||'').slice(0,24),from:String(d.from||''),t:+d.t||Date.now(),mk:prev&&prev.mk};
  if(!p.mk){p.mk=L.marker([la,ln],{icon:poiIcon(p),zIndexOffset:700}).addTo(map);p.mk.on('click',()=>poiPop(id))}else{p.mk.setLatLng([la,ln]);p.mk.setIcon(poiIcon(p))}
  live.pois.set(id,p);if(!prev&&p.from!==myId&&live.joined&&Date.now()-p.t<6e5)toast((p.by||'أحد الربع')+' أضاف: '+POI_T[p.k][0]+' '+(p.n||POI_T[p.k][1]),5000);refresh(true)}
function removePoi(id){const p=live.pois.get(id);if(p){map.removeLayer(p.mk);live.pois.delete(id);refresh(true)}}
function poiPop(id){const p=live.pois.get(id);if(!p)return;const box=document.createElement('div');box.className='pop';
  box.innerHTML=`<b>${POI_T[p.k][0]} ${esc(POI_T[p.k][1])}</b>${p.n?'<br>'+esc(p.n):''}<br><small>${esc(p.by||'')} · ${ago(p.t)}${myPos?' · '+esc(fmtD(hav(myPos,[p.la,p.ln]))):''}</small>`;
  if(myPos){const g=document.createElement('button');g.textContent='دلّني';g.onclick=()=>{map.closePopup();routeTo(myPos,[p.la,p.ln],POI_T[p.k][1]+(p.n?' · '+p.n:''))};box.appendChild(g)}
  if(p.from===myId||live.owner){const x=document.createElement('button');x.textContent='احذفها';x.onclick=()=>{map.closePopup();removePoi(id);pub('p/'+id,null);toast('حذفت النقطة')};box.appendChild(x)}
  L.popup().setLatLng([p.la,p.ln]).setContent(box).openOn(map)}
function addPoi(ll){const id=rnd(8),d={k:poiDraft.k,n:poiDraft.n.trim().slice(0,60),la:+ll[0].toFixed(6),ln:+ll[1].toFixed(6),by:myName(),from:myId,t:Date.now()};
  upsertPoi(id,d);pub('p/'+id,d);poiDraft.n='';setView('trip');toast('أضفت '+POI_T[d.k][0]+' '+(d.n||POI_T[d.k][1])+' وبيشوفها الربع')}
function pickHintTx(t){const h=$('pickHint');if(h)h.lastChild.textContent=t}

// ================= تنبيهات الربع: الابتعاد والتوقف وانقطاع الإرسال =================
const gal={far:0,stop:0};// خيارا «نبّهني إذا ابتعد / وقف» انشالوا بطلب المستخدم، فالتنبيهين متوقفة
const me={anchor:null,mvT:Date.now(),far:false};
function trackMove(o,p,t){if(!o.anchor||hav(o.anchor,p)>60){o.anchor=p.slice();o.mvT=t}}
function galert(msg){toast(msg,8000);buzz([250,100,250]);if(drv.on)say(msg)}
function groupCheck(){if(!live.joined)return;const now=Date.now();if(myPos)trackMove(me,myPos,now);
  const ppl=[...live.members.values()].filter(m=>now-m.t<6e5).map(m=>({o:m,p:[m.la,m.ln],n:m.n}));if(myPos)ppl.push({o:me,p:myPos,n:null});
  for(const m of live.members.values()){const stale=now-m.t>6e5;if(stale&&!m.lost&&!m.s){m.lost=true;galert('انقطع إرسال موقع '+m.n+' من '+fmtLeft(now-m.t)+'. آخر مكان له '+(nearName([m.la,m.ln])||'على الخريطة'))}else if(!stale)m.lost=false}
  if(gal.far&&ppl.length>=2)for(const x of ppl){let dn=Infinity;for(const y of ppl)if(y!==x)dn=Math.min(dn,hav(x.p,y.p));
    if(!x.o.far&&dn>gal.far){x.o.far=true;galert(x.n?x.n+' ابتعد عن الربع، أقرب واحد له على بعد '+fmtD(dn):'انتبه! ابتعدت عن الربع، أقربهم لك على بعد '+fmtD(dn))}else if(x.o.far&&dn<gal.far*.7)x.o.far=false}
  if(gal.stop){const someMoving=ppl.some(x=>now-(x.o.mvT||now)<3e5);
    for(const m of live.members.values()){if(now-m.t>6e5||!m.mvT)continue;const st=now-m.mvT>=gal.stop*6e4,away=!myPos||hav(myPos,[m.la,m.ln])>500;
      if(st&&away&&someMoving&&!m.stopA){m.stopA=true;galert(m.n+' واقف من '+fmtLeft(now-m.mvT)+(myPos?' وبعيد عنك '+fmtD(hav(myPos,[m.la,m.ln])):'')+'. تطمّن عليه')}else if(!st)m.stopA=false}}}
function memBadge(m){const now=Date.now();if(now-m.t>6e5)return'<em class="mb lost">انقطع</em>';if(m.far)return'<em class="mb far">بعيد</em>';if(m.mvT&&now-m.mvT>=Math.max(10,gal.stop||15)*6e4)return'<em class="mb stop">واقف '+fmtLeft(now-m.mvT)+'</em>';return''}

// ================= طوارئ =================
const sosLink=()=>myPos?'https://maps.google.com/?q='+myPos[0].toFixed(6)+','+myPos[1].toFixed(6):'';
const sosMsg=()=>`🆘 ${myName()?myName()+' ':''}يحتاج مساعدة!\nموقعي: ${sosLink()}${myAcc?'\nالدقة تقريباً '+Math.round(myAcc)+' م':''}${nearName(myPos)?'\nقرب: '+nearName(myPos):''}\n(من رفيق المشوار)`;
function sosOn(){}

// ================= القيادة الليلية =================
