// علامات «أقرب ...» من البحث: قابلة للضغط، وتبدأ بنتائج TomTom ثم الخرائط المفتوحة
const NMK={
  // فئة البحث ← فئة الخادم
  fx:{fuel:'fuel',mosque:'mosque',pharmacy:'pharm',restaurant:'food',cafe:'food',supermarket:'shop',atm:'bank',car_repair:'fix'},
  ar:{fuel:'محطة وقود',mosque:'مسجد',pharmacy:'صيدلية',hospital:'مستشفى',restaurant:'مطعم',cafe:'مقهى',supermarket:'بقالة',atm:'صراف',car_repair:'ورشة',hotel:'فندق',toilets:'دورة مياه',park:'حديقة',police:'شرطة',school:'مدرسة',mall:'مول',camping:'مخيم',viewpoint:'مطل'},
  em:{fuel:'⛽',mosque:'🕌',pharmacy:'💊',hospital:'🏥',restaurant:'🍽️',cafe:'☕',supermarket:'🛒',atm:'🏧',car_repair:'🔧',hotel:'🏨'}
};
// يدمج نتائج الخادم (TomTom/قوقل) قبل نتائج OSM ويحذف المكرر خلال 60 م
async function nmMerge(c,cat,osm){const f=NMK.fx[cat];let tt=[];try{if(f&&window.gpNear)tt=await gpNear(c,f)}catch(e){}
  const a=tt.map(p=>({la:p.ll[0],ln:p.ll[1],n:p.n,src:p.src,lab:p.lab,d:hav(c,p.ll)}));
  osm.forEach(o=>{if(!a.some(x=>hav([x.la,x.ln],[o.la,o.ln])<60))a.push(o)});return a.sort((x,y)=>x.d-y.d)}
function nmCard(x,cat){const ll=[x.la,x.ln],me=myPos,lab=x.lab||NMK.ar[cat]||'مكان',nm=x.n||lab,src=x.src==='tt'?'© TomTom':x.src==='g'?'Google Maps':'OpenStreetMap (بيانات مفتوحة)';
  qkShow(`<div class="qkp"><b>${NMK.em[cat]||'📍'} ${esc(nm)}</b><span>${esc(lab)}${me?' · يبعد عنك '+fmtD(hav(me,ll)):''}</span><div class="shpBtns"><button type="button" id="shGo">توجّه</button><button type="button" class="g" id="shSv">احفظ في أماكني</button></div><span class="src">المصدر: ${src}</span></div>`);
  $('shGo').onclick=()=>{$('qkInfo').hidden=true;askLayer.clearLayers();myPos?routeTo(myPos,ll,nm):bsTarget(ll,nm,'pt')};
  $('shSv').onclick=()=>{try{BS.pts.unshift({id:rnd(8),n:String(nm).slice(0,40),ll,c:cat==='fuel'?'fuel':'pin',t:Date.now()});bsSave();ptMarks();toast('📌 حفظته في أماكني')}catch(e){toast('ما قدرت أحفظه')}$('qkInfo').hidden=true}}
function nmDraw(list,cat){list.forEach((x,i)=>L.marker([x.la,x.ln],{icon:L.divIcon({className:'',html:`<div class="nmhit"><div class="nearmk">${i+1}</div></div>`,iconSize:[44,44],iconAnchor:[22,22]}),zIndexOffset:900,bubblingMouseEvents:false})
  .bindTooltip(esc(x.n||NMK.ar[cat]||''),{direction:'top',offset:[0,-14]}).on('click',e=>{L.DomEvent.stopPropagation(e);nmCard(x,cat)}).addTo(askLayer))}
