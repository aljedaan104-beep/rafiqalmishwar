// رفيق المشوار: الخرائط بدون نت، GPX، نقاط وتنبيهات الربع
// ================= خرائط بدون إنترنت =================
const TILES='rafiq-tiles-v1',TILE_MAX=9000;
const OFF_URL={gen:[ESRI+'World_Street_Map/MapServer/tile/{z}/{y}/{x}'],topo:[ESRI+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}'],sat:[ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}',ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
  // البحرية: أساس المحيطات وأسماؤه (أقصى دقة 13). علامات OpenSeaMap ما تنحفظ احتراماً لسيرفرهم التطوعي
  sea:[ESRI+'Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}',ESRI+'Ocean/World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}']};
const OFF_KB={gen:16,topo:20,sat:30,sea:14};const OFF_ZMAX={sea:13};
let offAreas=LSj('rafiq.offAreas',[]);if(!Array.isArray(offAreas))offAreas=[];
const off={busy:false,mutating:false,done:0,total:0,fail:0,layer:null,est:null};
const offLocked=()=>off.busy||off.mutating;
RafiqPWA.start();
const OFF_META='rafiq-offline-meta-v1';
const offCov={sets:new Map(),warned:0,outT:0};
const curBase=()=>{const b=LS.get('rafiq.base','vec');return OFF_URL[b]?b:'gen'};
const tileUrls=(keys,layer)=>RafiqTiles.urls(keys,OFF_URL[layer],TILE_MAX);
function offPlan(kind){
  const layer=off.layer||curBase(),per=OFF_URL[layer].length,limit=Math.floor(TILE_MAX/per);
  if(kind==='route'){
    const r=jRoute(),geo=r?r.geo:(poly?poly.getLatLngs().map(l=>[l.lat,l.lng]):null);
    if(!geo||geo.length<2)return null;
    for(let z1=Math.min(15,OFF_ZMAX[layer]||15);z1>=10;z1--){const keys=RafiqTiles.route(geo,8,z1,limit);if(keys)return{kind,layer,keys,z0:8,z1,geo,name:'طريق '+(endName('a')||'')+' ← '+(endName('b')||'')}}
    return {kind,layer,keys:null};
  }
  const zc=OFF_ZMAX[layer]||16,B=map.getBounds(),box=[B.getSouth(),B.getWest(),B.getNorth(),B.getEast()],z=Math.round(map.getZoom()),z0=Math.max(5,Math.min(OFF_ZMAX[layer]?zc-3:zc,z-2));
  for(let z1=Math.min(zc,z+4);z1>=Math.max(z0,Math.min(zc,z));z1--){
    const keys=RafiqTiles.box(box,z0,z1,limit);if(keys)return{kind,layer,keys,z0,z1,box,name:nearName([map.getCenter().lat,map.getCenter().lng])||'منطقة '+new Date().toLocaleDateString('ar-SA-u-nu-latn')};
  }
  return{kind,layer,keys:null,box};
}
const offMB=p=>p&&p.keys?Math.max(1,Math.round(p.keys.size*OFF_URL[p.layer].length*OFF_KB[p.layer]/1024)):0;
const metaURL=id=>new URL('__rafiq_offline__/'+encodeURIComponent(id),location.origin+'/').href;
const validArea=a=>a&&typeof a.id==='string'&&/^[a-z0-9]{6}$/.test(a.id)&&Object.hasOwn(OFF_URL,a.layer)&&Number.isSafeInteger(a.n)&&a.n>0&&a.n<=TILE_MAX&&Number.isInteger(a.z1)&&a.z1>=0&&a.z1<=22;
offAreas=offAreas.filter(validArea).map(a=>({...a,saved:Number.isSafeInteger(a.saved)&&a.saved>=0&&a.saved<=a.n?a.saved:0,state:a.format===2?'unverified':undefined}));
const saveAreas=()=>LS.set('rafiq.offAreas',JSON.stringify(offAreas));
async function readAreaKeys(a){
  if(!validArea(a))return null;
  if(a.format===2){
    try{
      const cache=await caches.open(OFF_META),res=await cache.match(metaURL(a.id)),data=res?await res.json():null;
      if(!data||data.layer!==a.layer||!Array.isArray(data.keys)||data.keys.length>TILE_MAX||!data.keys.every(RafiqTiles.validKey))return null;
      const keys=new Set(data.keys),urls=tileUrls(keys,a.layer);
      return urls&&urls.length===a.n?keys:null;
    }catch(_){return null}
  }
  // Legacy route metadata was thinned after the download; exact ownership is unknown.
  // Leave these tiles intact on individual deletion, and offer a fresh plan.
  return null;
}
async function storeManifest(a,keys){
  const c=await caches.open(OFF_META);
  await c.put(metaURL(a.id),new Response(JSON.stringify({layer:a.layer,keys:[...keys]}),{headers:{'Content-Type':'application/json'}}));
}
async function verifyAreas(){
  if(!('caches' in window)||offLocked())return;
  off.mutating=true;
  try{
    const cache=await caches.open(TILES),present=new Set((await cache.keys()).map(r=>r.url));
    for(const a of offAreas){
      if(a.format!==2)continue;
      const keys=await readAreaKeys(a),urls=keys&&tileUrls(keys,a.layer);
      if(!urls){a.state='unverified';offCov.sets.delete(a.id);continue}
      const saved=urls.filter(u=>present.has(u)).length;
      a.saved=saved;a.state=saved===urls.length?'complete':'partial';
      if(a.state==='complete')offCov.sets.set(a.id,keys);else offCov.sets.delete(a.id);
    }
    saveAreas();
  }catch(_){}
  finally{off.mutating=false;if(view==='offline')render()}
}
// الحفظ بدون نت موقوف مؤقتاً: شروط Esri تمنع تنزيل خرائطها، ونرجّعه إذا لقينا مصدر مرخّص (تذكير 5 يناير 2027). المحفوظ قبل يبقى
const OFF_PAUSED=true;
async function offSave(p,existing=null){
  if(OFF_PAUSED){toast('حفظ الخرائط بدون نت متوقف مؤقتاً',4000);return}
  if(offLocked()||!p||!p.keys)return;if(!('caches' in window))return toast('متصفحك ما يدعم حفظ الخرائط');
  const urls=tileUrls(p.keys,p.layer);if(!urls||!urls.length)return toast('المنطقة كبيرة، صغّرها وجرّب مرة ثانية');
  Object.assign(off,{busy:true,done:0,total:urls.length,fail:0,saved:0,abort:new AbortController()});render();
  let a=existing;
  try{
    try{navigator.storage?.persist?.().catch(()=>{})}catch(_){}
    if(!a){
      let id;do{id=rnd(6)}while(offAreas.some(x=>x.id===id));
      a={id,format:2,kind:p.kind,layer:p.layer,name:p.name,z0:p.kind==='route'?8:p.z0,z1:p.z1,n:urls.length,saved:0,state:'partial',d:new Date().toLocaleDateString('ar-SA-u-nu-latn')};
      if(p.box)a.box=p.box.map(v=>+v.toFixed(5));
      if(p.geo)a.geo=thin(p.geo,300).map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)]);
      await storeManifest(a,p.keys);offAreas.unshift(a);
      if(!saveAreas()){offAreas=offAreas.filter(x=>x!==a);try{await(await caches.open(OFF_META)).delete(metaURL(a.id))}catch(_){}throw Error('storage')}
    }
    const cache=await caches.open(TILES);
    const result=await RafiqTiles.download({urls,cache,signal:off.abort.signal,onProgress:r=>{
      off.done=r.done;off.fail=r.failed;off.saved=r.saved;if(r.done%10===0||r.done===r.total)offPaint();
    }});
    a.saved=result.saved;a.state=result.complete?'complete':'partial';
    if(result.complete)offCov.sets.set(a.id,p.keys);else offCov.sets.delete(a.id);
    if(!saveAreas())toast('تعذّر تحديث سجل الخريطة. سنعيد التحقق من الصور المحفوظة عند الفتح.',5000);
    else if(result.complete)toast('اكتمل حفظ صور هذه المنطقة ✅ افتحها وجربها قبل الطلعة',5000);
    else toast('حُفظت '+result.saved+' من '+result.total+' صورة فقط. أكمل الحفظ عند توفر الشبكة.',6000);
    if(result.saved>0&&!LS.get('rafiq.esri','')){LS.set('rafiq.esri','1');useEsri()}
  }catch(_){toast('تعذّر إكمال الحفظ. تحقّق من مساحة التخزين والشبكة.',5000)}
  finally{off.busy=false;off.abort=null;render()}
}
function offStop(){off.abort?.abort()}
async function offRetry(a){
  if(offLocked()||!validArea(a))return;
  const keys=await readAreaKeys(a);if(!offAreas.includes(a)||offLocked())return;if(!keys)return toast('سجل الصور غير متاح. احفظ المنطقة مرة ثانية.');
  return offSave({...a,keys},a);
}
async function offDelete(a){
  if(offLocked()||!validArea(a)||!offAreas.includes(a))return;
  off.mutating=true;render();
  try{
    const keys=await readAreaKeys(a);
    const others=offAreas.filter(x=>x!==a), protectedUrls=new Set();
    let safe=!!keys;
    // Do not delete ambiguous shared images if any remaining area's manifest is unknown.
    for(const other of others){
      const ok=await readAreaKeys(other);
      if(!ok){safe=false;break}
      const urls=tileUrls(ok,other.layer);
      if(!urls){safe=false;break}
      for(const u of urls)protectedUrls.add(u);
    }
    const old=offAreas;offAreas=others;if(!saveAreas()){offAreas=old;throw Error('storage')}
    offCov.sets.delete(a.id);
    if(safe){
      try{const c=await caches.open(TILES);
        for(const u of tileUrls(keys,a.layer))if(!protectedUrls.has(u))await c.delete(u);
      }catch(_){safe=false}
    }
    try{await(await caches.open(OFF_META)).delete(metaURL(a.id))}catch(_){}
    toast(safe?'حذفت «'+a.name+'»':'حذفت سجل المنطقة وتركت الصور المشتركة حفاظاً على الخرائط الأخرى.');
  }catch(_){toast('ما قدرت أحذف المنطقة. جرّب مرة ثانية.')}
  finally{off.mutating=false;render()}
}
async function offClearAll(){
  if(offLocked())return false;
  off.mutating=true;
  try{
    const old=offAreas;offAreas=[];if(!saveAreas()){offAreas=old;return false}
    offCov.sets.clear();
    await caches.delete(TILES);await caches.delete(OFF_META);return true
  }catch(_){return false}
  finally{off.mutating=false}
}
function offPaint(){const b=$('ofBar');if(b){b.style.width=(off.total?off.done/off.total*100:0)+'%';S('ofTxt','حُفظت '+(off.saved||0)+' من '+off.total+' · تعذّر '+off.fail)}}
function useEsri(){if(generic.rafiqProvider!=='esri')replaceRaster('gen','esri');if(topo.rafiqProvider!=='esri')replaceRaster('topo','esri')}
if(LS.get('rafiq.esri','')==='1')useEsri();
// ===== الخرائط بدون نت: نبدّل للخريطة المحفوظة تلقائياً، وننبه إذا طلعت من المنطقة المحفوظة =====
function offHas(a,ll){
  const keys=offCov.sets.get(a.id);
  if(a.state!=='complete'||!keys||!ll||ll.length<2)return false;
  return keys.has(RafiqTiles.tile(ll[0],ll[1],a.z1));
}
const offCovered=ll=>offAreas.some(a=>offHas(a,ll));
var netDown=false;const isOff=()=>!navigator.onLine||netDown;
function offAuto(){if(!isOff()||!offAreas.length)return;const b=LS.get('rafiq.base','vec');
  const here=myPos||[map.getCenter().lat,map.getCenter().lng],a=offAreas.find(x=>offHas(x,here))||offAreas[0];if(b===a.layer)return;
  if(LS.get('rafiq.esri','')!=='1'){LS.set('rafiq.esri','1');useEsri()}showBase(a.layer);toast(a.state==='complete'?'🗺 فتحت نوع الخريطة المحفوظة':'🗺 فتحت نوع الخريطة المحفوظة؛ قد تكون الصور غير مكتملة',5000)}
function offWatch(){if(!isOff()||!myPos||!offAreas.length)return;const inside=offCovered(myPos),now=Date.now();
  if(inside){offCov.outT=0;return}if(!offCov.outT)offCov.outT=now;
  if(now-offCov.outT>20000&&now-offCov.warned>10*60000){offCov.warned=now;beep('near');toast('⚠️ طلعت من المنطقة المحفوظة على جوالك. الخريطة ممكن ما تظهر، لكن موقعك والبوصلة وأثر الرجوع شغالين',8000)}}
// تذكير قبل الطلعة: إذا فيه نقطة تجمّع أو مسار بري ومنطقته مو محفوظة
var offTipT=0;function offTip(ll){if(!ll||Date.now()-offTipT<30*60000||offCovered(ll))return;offTipT=Date.now();
  setTimeout(()=>toast('💡 قبل تطلع: احفظ خريطة الطريق من «خرائط بدون نت» عشان تظهر لك في البر بدون شبكة',7000),2500)}
window.addEventListener('offline',()=>{toast('انقطع الإنترنت. تحقق من الخرائط المحفوظة؛ تحديد الموقع يعتمد على توفر GPS.',5000);setTimeout(offAuto,1200)});
setTimeout(()=>{verifyAreas().then(offAuto)},2500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verifyAreas().then(offAuto)});
// فحص النت الفعلي: في البر الجوال ممكن يبين شبكة بدون بيانات، فنجرّب طلب صغير كل دقيقة وأنت تتحرك
let netFails=0,netBase=null,netBusy=false;
async function netProbe(){if(netBusy)return;netBusy=true;try{if(!navigator.onLine){netFails=2}else{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),6000);
    try{const u=new URL('favicon-32.png',location.href);u.searchParams.set('rafiq-net',String(Date.now()));const r=await fetch(u.href,{cache:'no-store',redirect:'error',signal:ac.signal});netFails=r.ok&&/^image\/png(?:;|$)/i.test(r.headers.get('content-type')||'')?0:netFails+1}catch(e){netFails++}clearTimeout(tm)}
  const down=netFails>=2;if(down&&!netDown){netDown=true;netBase=LS.get('rafiq.base','vec');toast('📶 تعذّر الاتصال بخادم رفيق. تحقّق من الخرائط المحفوظة واتصال GPS',6000);setTimeout(offAuto,300)}
  else if(!down&&netDown){netDown=false;toast('📶 رجع النت');if(netBase&&LS.get('rafiq.base','')!==netBase){showBase(netBase)}netBase=null}}finally{netBusy=false}}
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
function upsertPoi(id,d){if(!d||!RafiqData.ll([d.la,d.ln])||!Object.hasOwn(POI_T,d.k))return;const la=d.la,ln=d.ln;const prev=live.pois.get(id);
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
