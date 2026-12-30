// رفيق المشوار: الطبقات فوق الخريطة وطبقة الربيع
// ================= طبقات فوق الخريطة: مطر، سحب، زحمة، تضاريس، رمال =================
const OV=Object.assign({quake:false,volc:false,qp:'week',qm:'2.5',ndvi:false,rain:false,cloud:false,traffic:false,relief:false,sand:false,cams:false,chk:false,h:0},LSj('rafiq.ovl',{}));
// الزحمة الحية: مفتاح مباشر إن وُجد، وإلا عن طريق الخادم (/trf) بدون ما يطلع المفتاح
function trfOK(){return !!TT_KEY||!!RafiqConfig.workerUrl}
if(!trfOK())OV.traffic=false;
const ovSave=()=>LS.set('rafiq.ovl',JSON.stringify(OV));
for(const[n,z]of[['relief',260],['sandp',380],['wxp',390]]){const p=map.createPane(n);p.style.zIndex=z;if(n!=='sandp')p.style.pointerEvents='none';p.classList.add('pn-'+n)}
const wxGrid=L.layerGroup().addTo(map),sandL=L.layerGroup().addTo(map);
const reliefL=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',{pane:'relief',maxNativeZoom:15,maxZoom:19,opacity:.6,attribution:'Hillshade &copy; Esri'});
const trafficL=L.tileLayer(TT_KEY?`https://api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?key=${TT_KEY}`:RafiqConfig.workerUrl+'/trf?z={z}&x={x}&y={y}&t={t}',{t:()=>Math.floor(Date.now()/18e4),crossOrigin:TT_KEY?undefined:'anonymous',pane:'overlayPane',maxZoom:22,minZoom:6,opacity:.9,zIndex:450,attribution:'Traffic &copy; TomTom'});
// الزحمة تتغير: نحدّث الصور كل 3 دقايق، ونقول مرة وحدة لو ما تحمّلت
setInterval(()=>{if(map.hasLayer(trafficL)&&!document.hidden)trafficL.redraw()},18e4);
trafficL.on('tileerror',()=>{if(trafficL._errSaid)return;trafficL._errSaid=1;toast('🚦 تعذّر تحميل الزحمة الحين')});
let ovTok=0,ovTimer=null,ovNote={};
const GC=RafiqRuntime.createBatchCache({maxEntries:512,maxPending:512,batchSize:80,maxConcurrent:2,load:async part=>{
  const la=part.map(k=>k.split(',')[0]).join(','),lo=part.map(k=>k.split(',')[1]).join(',');
  const j0=await wxJSON(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=precipitation,precipitation_probability,cloud_cover&timeformat=unixtime&forecast_days=2`),j=Array.isArray(j0)?j0:[j0];
  return part.map((k,i)=>j.length===part.length&&j[i]?.hourly?.time?.length?{h:j[i].hourly}:null)
}});
const gridGet=pts=>GC.get(pts.map(wxKey));
function gridAt(g,t){if(!g)return null;const T=g.h.time,i=Math.round((t/1000-T[0])/3600);if(i<0||i>=T.length)return null;const v=k=>(g.h[k]||[])[i]||0;return{pr:v('precipitation'),pp:v('precipitation_probability'),cc:v('cloud_cover')}}
async function paintGrid(){const my=++ovTok;if(document.hidden||!OV.rain&&!OV.cloud){wxGrid.clearLayers();ovBusy(false);return}wxGrid.clearLayers();const b=map.getBounds(),S0=b.getSouth(),N0=b.getNorth(),W0=b.getWest(),E0=b.getEast();
  const sz=map.getSize(),nx=Math.max(6,Math.min(13,Math.round(sz.x/80))),ny=Math.max(5,Math.min(13,Math.round(sz.y/80))),dla=(N0-S0)/ny,dln=(E0-W0)/nx,cells=[];
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)cells.push([S0+dla*(y+.5),W0+dln*(x+.5)]);
  ovBusy(true);const gs=await gridGet(cells);if(my!==ovTok)return;ovBusy(false);if(document.hidden)return;wxGrid.clearLayers();
  const t=Date.now()+OV.h*3600000,dark=matchMedia('(prefers-color-scheme:dark)').matches;let wet=0,cl=0,ok=0;
  cells.forEach((c,i)=>{const v=gridAt(gs[i],t);if(!v)return;ok++;const bb=[[c[0]-dla*.62,c[1]-dln*.62],[c[0]+dla*.62,c[1]+dln*.62]];
    if(OV.cloud&&v.cc>=15){cl++;L.rectangle(bb,{pane:'wxp',stroke:false,fillColor:dark?'#c9d2df':'#ffffff',fillOpacity:Math.min(.75,v.cc/100*.8),interactive:false}).addTo(wxGrid)}
    if(OV.rain&&(v.pp>=20||v.pr>=.1)){wet++;const col=v.pr>=4?'#7a2fe0':v.pr>=1?'#1662d8':v.pr>=.1?'#3d9bff':'#7cc0ff';
      L.rectangle(bb,{pane:'wxp',stroke:false,fillColor:col,fillOpacity:Math.min(.7,.18+v.pp/100*.5+Math.min(v.pr,5)/20),interactive:false}).addTo(wxGrid)}});
  const when=OV.h?'بعد '+OV.h+' ساعات':'الحين',k=OV.rain+'|'+OV.cloud+'|'+OV.h;
  if(!ok)toast('ما قدرت أجيب بيانات الطقس للمنطقة، تأكد من الإنترنت');
  else if(ovNote.k!==k||ok<cells.length){ovNote.k=k;if(ok<cells.length){toast('⚠️ بيانات الطقس غير مكتملة في المنطقة الظاهرة')}else if(OV.rain&&!wet)toast('🌤️ ما فيه أمطار متوقعة في المنطقة الظاهرة '+when);else if(OV.rain)toast('🌧️ فيه احتمال أمطار في '+Math.round(wet/ok*100)+'% من المنطقة الظاهرة '+when)}}
async function paintSand(){sandL.clearLayers();if(!OV.sand)return;if(map.getZoom()<9){if(ovNote.sand!==1){ovNote.sand=1;toast('🏜️ قرّب الخريطة شوي عشان تظهر مناطق الرمال')}return}ovNote.sand=0;
  const b=map.getBounds().pad(.1),box=[b.getSouth(),b.getWest(),b.getNorth(),b.getEast()].map(x=>x.toFixed(3)).join(','),my=++paintSand.t;
  // الشكل يُقص على حدود الشاشة (out geom(bbox)) عشان النفود الكبيرة ما تنزل كاملة
  const q=`[out:json][timeout:25][maxsize:32000000];(way["natural"~"^(sand|dune|desert)$"](${box});relation["natural"~"^(sand|dune|desert)$"](${box});way["landcover"="sand"](${box});node["natural"="dune"](${box}););out geom(${box}) 400;`;
  ovBusy(true);const els=await overpass(q);
  ovBusy(false);if(my!==paintSand.t||!OV.sand)return;sandL.clearLayers();if(!els)return toast('تعذّر تحميل الرمال الحين، حرّك الخريطة وبحاول مرة ثانية');
  const st={pane:'sandp',color:'#c98a2a',weight:1.5,dashArray:'4 5',fillColor:'#f0bd62',fillOpacity:.38,className:'sandpoly'};let n=0;
  for(const e of els){const nm=e.tags&&(e.tags['name:ar']||e.tags.name),tip='🏜️ '+(nm?esc(nm)+' · ':'')+'رمال، انتبه للتغريز ونزّل هواء الكفرات';
    const G=g=>(g||[]).filter(p=>p&&p.lat!=null).map(p=>[p.lat,p.lon]);
    if(e.type==='way'&&G(e.geometry).length>2){L.polygon(G(e.geometry),st).bindTooltip(tip,{sticky:true}).addTo(sandL);n++}
    else if(e.type==='relation'&&e.members){const rings=e.members.filter(m=>m.role!=='inner'&&m.geometry).map(m=>G(m.geometry)).filter(r=>r.length>1);if(rings.length){L.polygon(rings,st).bindTooltip(tip,{sticky:true}).addTo(sandL);n++}}
    else if(e.type==='node'){L.circleMarker([e.lat,e.lon],{pane:'sandp',radius:7,color:'#c98a2a',fillColor:'#f0bd62',fillOpacity:.8,weight:2}).bindTooltip(tip).addTo(sandL);n++}}
  if(!n&&ovNote.sand0!==box){ovNote.sand0=box;toast('ما فيه مناطق رمال مسجّلة في المنطقة الظاهرة')}}
paintSand.t=0;
// الكاميرات ونقاط التفتيش في المنطقة الظاهرة
const camsL=L.layerGroup().addTo(map),chkL=L.layerGroup().addTo(map);
const chkIcon=(b)=>L.divIcon({className:'',html:`<div class="ckp${b?' bd':''}"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>${b?'<path d="M8 12h8"/>':'<path d="M9 12l2 2 4-4"/>'}</svg></div>`,iconSize:[30,30],iconAnchor:[15,15]});
async function paintPts(){const want=OV.cams||OV.chk;if(!want){camsL.clearLayers();chkL.clearLayers();return}
  if(map.getZoom()<9){camsL.clearLayers();chkL.clearLayers();if(ovNote.pts!==1){ovNote.pts=1;toast((OV.cams?'📷 ':'🛂 ')+'قرّب الخريطة عشان تظهر '+(OV.cams&&OV.chk?'الكاميرات ونقاط التفتيش':OV.cams?'الكاميرات':'نقاط التفتيش'))}return}ovNote.pts=0;
  const b=map.getBounds().pad(.1),box=[b.getSouth(),b.getWest(),b.getNorth(),b.getEast()],bs=box.map(x=>x.toFixed(4)).join(','),my=++paintPts.t;ovBusy(true);
  const[cams,chk]=await Promise.all([OV.cams?fetchCams(box):null,OV.chk?Promise.all([overpass(`[out:json][timeout:25];(node["barrier"~"^(checkpoint|border_control)$"](${bs});node["police"="checkpoint"](${bs});node["military"="checkpoint"](${bs});way["barrier"~"^(checkpoint|border_control)$"](${bs});way["police"="checkpoint"](${bs}););out center 300;`),gisPts()]).then(([o,g])=>{const x=(g||[]).filter(q=>q.k==='chk'&&inBox(q.p,box)).map(q=>({lat:q.p[0],lon:q.p[1],tags:{name:q.n,note:q.note,gis:1}}));if(!o)return x.length?x:null;return o.filter(e=>{const la=e.lat??(e.center&&e.center.lat),ln=e.lon??(e.center&&e.center.lon);return !x.some(q=>la!=null&&hav([q.lat,q.lon],[la,ln])<60)}).concat(x)}):null]);
  ovBusy(false);if(my!==paintPts.t)return;
  camsL.clearLayers();chkL.clearLayers();
  if(OV.cams&&cams)cams.forEach(c=>L.marker(c.p,{icon:camIcon,zIndexOffset:450}).bindTooltip((c.red?'🚦 كاميرا إشارة':'📷 كاميرا ساهر')+(c.max?' · السرعة '+c.max+' كم/س':'')+(c.gis?(c.n?' · '+esc(c.n):'')+(c.note?' · '+esc(c.note):'')+' (من طبقتك)':'')+(c.mine?' (أضفتها أنت، اضغطها مرتين لحذفها)':''),{direction:'top'}).on('click',()=>{if(c.mine)confirmDel(c)}).addTo(camsL));
  if(OV.chk&&chk)chk.forEach(e=>{const la=e.lat??(e.center&&e.center.lat),ln=e.lon??(e.center&&e.center.lon);if(la==null)return;const t=e.tags||{},bd=t.barrier==='border_control',nm=t['name:ar']||t.name;
    L.marker([la,ln],{icon:chkIcon(bd),zIndexOffset:460}).bindTooltip((bd?'🛂 منفذ حدودي':'🛑 نقطة تفتيش')+(nm?' · '+esc(nm):'')+(t.note?' · '+esc(t.note):'')+(bd?'':' · خفّف السرعة وجهّز الهوية')+(t.gis?' (من طبقتك)':''),{direction:'top'}).addTo(chkL)});
  const k=bs+OV.cams+OV.chk;if(ovNote.ptsk!==k){ovNote.ptsk=k;const parts=[];if(OV.cams)parts.push(cams?(cams.length?'📷 '+cams.length+' كاميرا':'📷 ما فيه كاميرات مسجّلة هنا، أضف اللي تعرفها بزر «＋ كاميرا»'):'تعذّر تحميل الكاميرات، حرّك الخريطة وبحاول مرة ثانية');if(OV.chk)parts.push(chk?'🛂 '+chk.length+' نقطة تفتيش':'تعذّر تحميل نقاط التفتيش');toast(parts.join(' · ')+' في المنطقة الظاهرة')}}
paintPts.t=0;
function confirmDel(c){if(confirmDel.id!==c.id){confirmDel.id=c.id;toast('اضغط الكاميرا مرة ثانية عشان تحذفها');setTimeout(()=>confirmDel.id=null,4000);return}
  confirmDel.id=null;LS.set('rafiq.mycams',JSON.stringify(myCams().filter(x=>x.id!==c.id)));if(drv.cams)drv.cams=drv.cams.filter(x=>x.id!==c.id);ovNote.ptsk=null;paintPts();toast('حذفت الكاميرا')}
// سحب شريط الطبقات يمين ويسار (احتياط لسفاري الآيفون، وبالماوس على الكمبيوتر)
(function(){const b=document.getElementById('ovBar');if(!b)return;let st=null,moved=false;
  b.addEventListener('pointerdown',e=>{if(b.scrollWidth<=b.clientWidth+2)return;st={x:e.clientX,y:e.clientY,sl:b.scrollLeft,t:e.pointerType,manual:e.pointerType==='mouse',id:e.pointerId};moved=false},{passive:true});
  b.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;const dx=e.clientX-st.x;if(Math.abs(dx)<6)return;moved=true;
    if(!st.manual&&Math.abs(b.scrollLeft-st.sl)<1&&Math.abs(dx)>10)st.manual=true;if(st.manual)b.scrollLeft=st.sl-dx},{passive:true});
  const end=()=>{st=null};b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
  b.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true)})();
function ovBusy(on){const b=$('ovBar');if(b)b.classList.toggle('busy',on)}
function ovApply(){if(!trfOK())OV.traffic=false;ndviApply();if(window.qkApply)qkApply();if(window.shApply)shApply();reliefL[OV.relief?'addTo':'remove'](map);if(!OV.relief)map.removeLayer(reliefL);
  if(OV.traffic){if(!map.hasLayer(trafficL))trafficL.addTo(map)}else map.removeLayer(trafficL);
  paintGrid();paintSand();paintPts();ovPaint()}

// ===== طبقة الربيع: الغطاء النباتي (NDVI) من صور القمر الصناعي MODIS عبر خدمة NASA GIBS المفتوحة، دقة 250 م، كل 8 أيام =====
const ndvi={back:0,lay:null,err:0,ok:0};
function ndviDate(){const d=new Date(Date.now()-(12+ndvi.back*8)*864e5),y=d.getUTCFullYear(),doy=Math.floor((d-Date.UTC(y,0,1))/864e5)+1,s=Math.floor((doy-1)/8)*8+1;return new Date(Date.UTC(y,0,s))}
const ndviLabel=()=>ndviDate().toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'long',timeZone:'UTC'});
function ndviUrl(){return`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/${ndviDate().toISOString().slice(0,10)}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`}
function ndviApply(){if(!OV.ndvi){if(ndvi.lay)map.removeLayer(ndvi.lay);return}
  if(!ndvi.lay){map.createPane('ndvip').style.zIndex=255;
    ndvi.lay=L.tileLayer(ndviUrl(),{pane:'ndvip',maxNativeZoom:9,maxZoom:19,opacity:.72,attribution:'الربيع: NASA GIBS / MODIS'});
    ndvi.lay.on('tileload',()=>{ndvi.ok++});ndvi.lay.on('tileerror',()=>{ndvi.err++;if(!ndvi.ok&&ndvi.err>=4&&ndvi.back<4){ndvi.back++;ndvi.err=0;ndvi.lay.setUrl(ndviUrl());ovPaint()}})}
  if(!map.hasLayer(ndvi.lay))ndvi.lay.addTo(map);if(map.getZoom()>11&&ndviApply.told!==1){ndviApply.told=1;toast('🌱 طبقة الربيع أوضح لما تبعّد الخريطة شوي (دقتها 250 م)')}}
const OVL=[['ndvi','leaf','الربيع'],['rain','rain','المطر'],['cloud','cloud','السحب'],['traffic','traffic','الزحمة'],['cams','cam','الكاميرات'],['chk','shield','التفتيش'],['relief','mount','الجبال'],['sand','dune','الرمال'],['quake','quake','الزلازل'],['volc','volcano','البراكين']];
// كل الطبقات صارت داخل زر «نوع الخريطة»، والشريط فوق يعرض بس الشغّال منها عشان تطفيه بلمسة
function ovPaint(){const b=$('ovBar');if(!b)return;const any=OV.rain||OV.cloud,btn=([k,e,n])=>`<button class="ovc${OV[k]?' on':''}" data-ov="${k}" aria-pressed="${!!OV[k]}">${ico(e)}${n}</button>`;
  const g=$('layOv');if(g){g.innerHTML=OVL.map(btn).join('');}
  b.innerHTML=OVL.filter(([k])=>OV[k]).map(btn).join('')+(any?`<button class="ovc tm" id="ovH">🕒 ${OV.h?'بعد '+OV.h+' س':'الحين'}</button>`:'')
    +(OV.cams?`<button class="ovc add" id="ovCamAdd">＋ كاميرا</button>`:'')
    +(OV.rain?'<span class="ovlg" aria-label="شدة المطر"><i style="background:#7cc0ff"></i><i style="background:#3d9bff"></i><i style="background:#1662d8"></i><i style="background:#7a2fe0"></i><small>خفيف ← غزير</small></span>':'')
    +(OV.ndvi?`<span class="ovlg" aria-label="الغطاء النباتي"><i style="background:#c8a46e"></i><i style="background:#d9d98a"></i><i style="background:#8fc35a"></i><i style="background:#2f8a3a"></i><small>ناشف ← مخضر · صورة ${ndviLabel()}</small></span>`:'')+(window.qkBarHtml?qkBarHtml():'')+(OV.traffic?'<span class="ovlg"><i style="background:#1fae5b"></i><i style="background:#f5aa28"></i><i style="background:#e5253a"></i><small>سالك ← زحمة</small></span>':'');
  document.querySelectorAll('#ovBar [data-ov],#layOv [data-ov]').forEach(x=>x.onclick=()=>{const k=x.dataset.ov;if(k==='traffic'&&!trfOK())return toast('الزحمة الحية غير متاحة في هذه البيئة');OV[k]=!OV[k];ovSave();ovNote.k=null;
    if(k==='traffic'&&OV.traffic&&map.getZoom()<7)toast('🚦 قرّب على مدينة عشان تشوف الزحمة');if(k==='relief'&&OV.relief&&LS.get('rafiq.base','topo')==='topo')toast('⛰️ أوضح شي على الخريطة العامة أو الفضائية');ovApply()});
  if($('ovCamAdd'))$('ovCamAdd').onclick=()=>{live.pickCam=true;pickHintTx('📷 اضغط على مكان الكاميرا في الخريطة');$('pickHint').hidden=false;if(!wide())card.classList.remove('open')};
  if(window.qkBarBind)qkBarBind();
  if($('ovH'))$('ovH').onclick=()=>{OV.h=OV.h===0?3:OV.h===3?6:OV.h===6?12:0;ovSave();ovNote.k=null;paintGrid();ovPaint()}}
map.on('moveend',()=>{clearTimeout(ovTimer);if(document.hidden)return;ovTimer=setTimeout(()=>{if(!document.hidden){paintGrid();paintSand();paintPts()}},700)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(OV.rain||OV.cloud))paintGrid()});
ovApply();

