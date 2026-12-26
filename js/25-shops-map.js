// رفيق المشوار: المحلات على الخريطة (من ملفات Overture Maps المحفوظة مع التطبيق). تطلع لما تقرّب الخريطة
const SHM={lay:L.layerGroup(),key:'',seq:0,mk:new Map()};
OVL.push(['shops','flag','المحلات']);if(OV.shops===undefined)OV.shops=true;
function shIcon(p,lab){return L.divIcon({className:'',html:`<div class="shmk k-${p[3]}"><i>${(PNEAR[p[3]]||PNEAR.store).e}</i>${lab?`<b>${esc(p[2].slice(0,22))}</b>`:''}</div>`,iconSize:[26,26],iconAnchor:[13,13]})}
function shShow(p){const ll=[p[0],p[1]],me=myPos,lab=OVC[p[4]]||OVKL[p[3]];
  qkShow(`<div class="qkp"><b>${(PNEAR[p[3]]||PNEAR.store).e} ${esc(p[2])}</b><span>${esc(lab)}${me?' · يبعد عنك '+fmtD(hav(me,ll)):''}</span><div class="shpBtns"><button type="button" id="shGo">توجّه</button><button type="button" class="g" id="shSv">احفظ في أماكني</button></div><span class="src">المصدر: Overture Maps (بيانات مفتوحة)، وقد يكون المحل تغيّر</span></div>`);
  $('shGo').onclick=()=>{$('qkInfo').hidden=true;bsTarget(ll,p[2],'pt')};
  $('shSv').onclick=()=>{try{BS.pts.unshift({id:rnd(8),n:p[2].slice(0,40),ll,c:p[3]==='fuel'?'fuel':'pin',t:Date.now()});bsSave();ptMarks();toast('📌 حفظته في أماكني')}catch(e){toast('ما قدرت أحفظه')}$('qkInfo').hidden=true}}
function shEnabled(){return OV.shops&&map.getZoom()>=15&&!document.hidden&&!document.body.classList.contains('driving')&&!/^(measure|rul)$/.test(document.body.dataset.view)}
function shReset(){SHM.seq++;SHM.lay.clearLayers();SHM.mk.clear();SHM.key='';map.removeLayer(SHM.lay)}
async function shDraw(){const z=map.getZoom();if(!shEnabled()){shReset();return}
  const b=map.getBounds(),la0=Math.floor(b.getSouth()*10),la1=Math.floor(b.getNorth()*10),lo0=Math.floor(b.getWest()*10),lo1=Math.floor(b.getEast()*10);
  if((la1-la0+1)*(lo1-lo0+1)>9){shReset();return}
  const key=[la0,la1,lo0,lo1,z,b.getCenter().lat.toFixed(3),b.getCenter().lng.toFixed(3)].join();if(key===SHM.key)return;SHM.key=key;const s=++SHM.seq;
  const ks=[];for(let a=la0;a<=la1;a++)for(let o=lo0;o<=lo1;o++)ks.push(a+'_'+o);const ts=await OVT.get(ks);if(s!==SHM.seq||!shEnabled())return;if(ts.some(t=>t===null))SHM.key='';
  const c=b.getCenter(),cc=[c.lat,c.lng];let pts=[];for(const t of ts)for(const p of t||[])if(b.contains([p[0],p[1]]))pts.push(p);
  if(z<16)pts=pts.filter(p=>p[3]==='fuel');else if(z<17)pts=pts.filter(p=>/^(fuel|pharm|shop|bank)$/.test(p[3]));
  pts=pts.map(p=>({p,d:hav(cc,[p[0],p[1]])})).sort((x,y)=>x.d-y.d).slice(0,z>=17?220:z>=16?140:60).map(x=>x.p);
  const boxes=[],labOk=p=>{if(z<17)return false;const q=map.latLngToContainerPoint([p[0],p[1]]),w=Math.min(22,p[2].length)*6.5+34,r=[q.x-13,q.y-10,q.x+13+w,q.y+10];if(boxes.some(o=>!(r[2]<o[0]||r[0]>o[2]||r[3]<o[1]||r[1]>o[3])))return false;boxes.push(r);return true};
  const PR={fuel:0,pharm:1,shop:2,bank:3,fix:4,food:5,mosque:6,store:7},labs=new Set([...pts].sort((x,y)=>(PR[x[3]]??9)-(PR[y[3]]??9)).filter(labOk));
  // نحدّث بالفرق بس: الأيقونة اللي باقية ما نعيد رسمها، عشان الضغط عليها ما يضيع لو الخريطة تحركت مع موقعك
  const want=new Map(pts.map(p=>[p[0]+','+p[1]+','+p[2],p]));
  for(const [k,o] of SHM.mk){const p=want.get(k);if(!p||o.lab!==labs.has(p)){SHM.lay.removeLayer(o.m);SHM.mk.delete(k)}}
  for(const [k,p] of want){if(SHM.mk.has(k))continue;const lab=labs.has(p);const m=L.marker([p[0],p[1]],{icon:shIcon(p,lab),title:p[2],zIndexOffset:-100,keyboard:false,bubblingMouseEvents:false}).on('click',()=>shShow(p));m.addTo(SHM.lay);SHM.mk.set(k,{m,lab})}
  if(!map.hasLayer(SHM.lay))SHM.lay.addTo(map)}
let shT=0;map.on('moveend zoomend',()=>{clearTimeout(shT);shT=setTimeout(shDraw,250)});
window.shApply=()=>{SHM.key='';shDraw()};
let shPrev=shEnabled();function shVisibility(){const next=shEnabled();if(next===shPrev)return;shPrev=next;window.shApply()}
document.addEventListener('visibilitychange',shVisibility);window.addEventListener('online',()=>{if(shEnabled())window.shApply()});
new MutationObserver(shVisibility).observe(document.body,{attributes:true,attributeFilter:['class','data-view']});
setTimeout(shDraw,1200);
