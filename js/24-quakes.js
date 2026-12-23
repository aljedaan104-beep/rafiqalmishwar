// رفيق المشوار: الزلازل (هيئة المساحة الجيولوجية الأمريكية USGS، بيانات مفتوحة) والبراكين (برنامج البراكين العالمي، مؤسسة سميثسونيان)
// بطاقة التفاصيل تطلع تحت فوق الشريط، فوق كل شي، عشان ما يغطيها البحث ولا الساعة
function qkShow(html){let b=$('qkInfo');if(!b){b=document.createElement('div');b.id='qkInfo';b.setAttribute('role','dialog');document.body.appendChild(b)}
  b.innerHTML=`<button class="ib sm" id="qkX" aria-label="إغلاق">${ico('x')}</button>`+html;b.hidden=false;$('qkX').onclick=()=>{b.hidden=true}}
map.on('click',()=>{const b=$('qkInfo');if(b)b.hidden=true});
const QK={lay:L.layerGroup(),vl:L.layerGroup(),at:0,key:'',data:null,busy:false,last:0};
const QKP=[['day','آخر يوم'],['week','آخر أسبوع'],['month','آخر شهر']],QKM=[['all','كل القوى'],['2.5','2.5 وفوق'],['4.5','4.5 وفوق']];
function qkFeed(){const p=QKP.some(x=>x[0]===OV.qp)?OV.qp:'week';let m=QKM.some(x=>x[0]===OV.qm)?OV.qm:'2.5';if(p==='month'&&m==='all')m='2.5';return m+'_'+p}
const qkCol=m=>m>=6?'#7f0000':m>=4.5?'#d7191c':m>=3?'#f07d1a':m>=2?'#f5c518':'#9acd32';
function qkAgo(t){const m=Math.max(1,Math.round((Date.now()-t)/60000));return m<60?'قبل '+m+' دقيقة':m<1440?'قبل '+Math.round(m/60)+' ساعة':'قبل '+Math.round(m/1440)+' يوم'}
async function qkFetch(feed){try{const r=await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/'+feed+'.geojson');if(!r.ok)return null;const j=await r.json();
  return(j.features||[]).filter(x=>x&&x.geometry&&x.properties&&x.properties.mag!=null&&Array.isArray(x.geometry.coordinates)).map(x=>({id:String(x.id),m:+x.properties.mag,t:+x.properties.time,pl:String(x.properties.place||''),u:String(x.properties.url||''),ll:[+x.geometry.coordinates[1],+x.geometry.coordinates[0]],d:+x.geometry.coordinates[2]||0}))}catch(e){return null}}
async function qkLoad(force){const f=qkFeed();if(QK.busy)return;if(!force&&QK.key===f&&QK.data&&Date.now()-QK.at<5*60000)return qkDraw();
  QK.busy=true;const d=await qkFetch(f);QK.busy=false;if(d){QK.data=d;QK.at=Date.now();QK.key=f;use('quake_load')}else if(!QK.data||QK.key!==f)toast('🌍 ما قدرت أجيب الزلازل، تأكد من النت وجرّب بعدين');
  qkDraw();ovPaint()}
function qkPop(q){const me=myPos;return`<div class="qkp"><b>🌍 زلزال بقوة ${q.m.toFixed(1)}</b><small>مقياس رختر/العزم</small><div>${esc(q.pl)}</div>
  <div>العمق ${Math.round(q.d)} كم · ${qkAgo(q.t)}</div><div>${new Date(q.t).toLocaleString('ar-SA-u-nu-latn',{dateStyle:'medium',timeStyle:'short'})}</div>
  ${me?`<div>يبعد عنك ${esc(fmtD(hav(me,q.ll)))}</div>`:''}${/^https:\/\/earthquake\.usgs\.gov\//.test(q.u)?`<a href="${esc(q.u)}" target="_blank" rel="noopener">التفاصيل في موقع USGS</a>`:''}</div>`}
function qkDraw(){QK.lay.clearLayers();if(!OV.quake||!QK.data)return;
  QK.data.slice().sort((a,b)=>a.m-b.m).slice(-3000).forEach(q=>{const r=Math.max(3,Math.min(26,2+Math.pow(Math.max(q.m,0),1.7))),age=(Date.now()-q.t)/864e5;
    QK.lay.addLayer(L.circleMarker(q.ll,{radius:r,color:'#1b1b1b',weight:1,fillColor:qkCol(q.m),fillOpacity:age<1?.85:age<7?.6:.4}).on('click',e=>{L.DomEvent.stopPropagation(e);qkShow(qkPop(q))}))})}
// البراكين في المملكة: من قاعدة بيانات برنامج البراكين العالمي (سميثسونيان)
const VOLC=[{n:'حرة رهط',e:'Harrat Rahat',ll:[23.08,39.78],last:'1256م (وقبلها 641م)',note:'أكبر حقل بركاني في المملكة، تمتد جنوب المدينة المنورة'},
  {n:'حرة خيبر',e:'Harrat Khaybar',ll:[25.5,40.0],last:'حوالي 650م'},
  {n:'حرة لونير',e:'Harrat Lunayyir',ll:[25.17,37.75],last:'حوالي 1000م أو قبلها',note:'في 2009 صار فيها آلاف الهزات الصغيرة وأكبرها 5.4، وانخلى العيص احتياطاً، وما صار ثوران'},
  {n:'حرة عويرض',e:"Harrat 'Uwayrid",ll:[27.08,37.25],last:'حوالي 640م (من روايات البادية، غير مؤكد)'},
  {n:'جبل يار',e:'Jabal Yar',ll:[17.05,42.83],last:'1810م',note:'قرب جازان'}];
function volcDraw(){QK.vl.clearLayers();if(!OV.volc)return;const ic=L.divIcon({className:'',html:'<div class="vlmk">🌋</div>',iconSize:[30,30],iconAnchor:[15,26]});
  VOLC.forEach(v=>QK.vl.addLayer(L.marker(v.ll,{icon:ic,title:v.n,zIndexOffset:300}).on('click',e=>{L.DomEvent.stopPropagation(e);qkShow(`<div class="qkp"><b>🌋 ${esc(v.n)}</b><small>${esc(v.e)}</small><div>آخر ثوران معروف: <b>${esc(v.last)}</b></div>${v.note?`<div>${esc(v.note)}</div>`:''}${myPos?`<div>يبعد عنك ${esc(fmtD(hav(myPos,v.ll)))}</div>`:''}<div class="src">المصدر: برنامج البراكين العالمي (سميثسونيان). ما فيه ثوران حالياً.</div></div>`)})))}
function qkApply(){if(OV.quake){if(!map.hasLayer(QK.lay))QK.lay.addTo(map);qkLoad()}else{map.removeLayer(QK.lay)}
  if(OV.volc){volcDraw();if(!map.hasLayer(QK.vl))QK.vl.addTo(map);if(qkApply.vt!==1){qkApply.vt=1;if(map.getZoom()>7)toast('🌋 البراكين في غرب المملكة، بعّد الخريطة تشوفها')}}else map.removeLayer(QK.vl)}
function qkBarHtml(){if(!OV.quake)return'';const f=qkFeed(),p=f.split('_')[1],m=f.split('_')[0];return`<button class="ovc tm" id="qkP">🕒 ${QKP.find(x=>x[0]===p)[1]}</button><button class="ovc tm" id="qkM">${QKM.find(x=>x[0]===m)[1]}</button>`
  +`<span class="ovlg" aria-label="قوة الزلزال"><i style="background:#9acd32"></i><i style="background:#f5c518"></i><i style="background:#f07d1a"></i><i style="background:#d7191c"></i><i style="background:#7f0000"></i><small>أقل من 2 ← 6 وفوق${QK.data?' · '+QK.data.length+' زلزال':''}</small></span>`}
function qkBarBind(){const cyc=(arr,v)=>arr[(arr.findIndex(x=>x[0]===v)+1)%arr.length][0];
  if($('qkP'))$('qkP').onclick=()=>{OV.qp=cyc(QKP,qkFeed().split('_')[1]);ovSave();qkLoad(true);ovPaint()};
  if($('qkM'))$('qkM').onclick=()=>{let m=cyc(QKM,qkFeed().split('_')[0]);if(qkFeed().split('_')[1]==='month'&&m==='all')m='2.5';OV.qm=m;ovSave();qkLoad(true);ovPaint()}}
// تنبيه: زلزال قوته 4.5 أو أكثر صار خلال ساعتين على بعد 300 كم منك (والتطبيق مفتوح)
async function qkAlert(){if(document.hidden||!myPos||LS.get('rafiq.qkal','1')!=='1')return;if(Date.now()-QK.last<15*60000)return;QK.last=Date.now();
  const d=await qkFetch('4.5_day');if(!d)return;const seen=LSj('rafiq.qkseen',{});let ch=false;
  for(const q of d){if(seen[q.id]||Date.now()-q.t>2*36e5)continue;const km=hav(myPos,q.ll)/1000;if(km>300)continue;seen[q.id]=Date.now();ch=true;
    const msg='🌍 زلزال بقوة '+q.m.toFixed(1)+' على بعد '+Math.round(km)+' كم منك، '+qkAgo(q.t);toast(msg,9000);try{speakQ(msg.replace('🌍 ',''))}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}use('quake_alert')}
  if(ch){for(const k in seen)if(Date.now()-seen[k]>7*864e5)delete seen[k];LS.set('rafiq.qkseen',JSON.stringify(seen))}}
setInterval(qkAlert,5*60000);setTimeout(qkAlert,20000);setInterval(()=>{if(OV.quake&&!document.hidden)qkLoad()},5*60000);
qkApply();ovPaint();
