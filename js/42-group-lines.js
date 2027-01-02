// رفيق المشوار: خطوط المسافات بين الربع ومدير الرحلة في الرحلة الجماعية
// كل واحد (وأنت معهم) ينرسم له خط لمدير الرحلة، ومكتوب على الخط كم بينهم.
// يشتغل حتى مع 20 وأكثر: لكل عضو خط واحد بس. إذا موقع المدير ما وصل، ما تنرسم خطوط.
(()=>{
'use strict';
if(typeof live==='undefined'||typeof map==='undefined'||typeof L==='undefined')return;
const FRESH=6e5,STALE=18e4; // أقدم من 10 دقايق ما ينرسم، وأقدم من 3 دقايق يصير متقطع
const GL={layer:L.layerGroup(),t:0,sig:''};
window.__gl=GL;
const on=()=>LS.get('rafiq.glines','1')!=='0';
function people(){
 const now=Date.now(),a=[];
 if(myPos)a.push({id:myId,n:'أنا',p:myPos,old:false});
 for(const m of live.members.values()){const age=now-m.t;if(!(age<FRESH))continue;a.push({id:m.id,n:m.n,p:[m.la,m.ln],old:age>STALE})}
 return a}
// مدير الرحلة: أنا إذا أنا اللي سويتها، وإلا صاحب live.oid
function ownerId(){return live.owner?myId:String(live.oid||'')}
function pairs(a,oid){
 const o=a.find(x=>x.id===oid);if(!o)return[];
 return a.filter(x=>x!==o).map(x=>({a:o,b:x,d:hav(o.p,x.p)}))}
function clear(){GL.layer.clearLayers();GL.sig='';if(map.hasLayer(GL.layer))map.removeLayer(GL.layer)}
function draw(){
 if(!live.room||!on()){clear();return}
 const a=people();if(a.length<2){clear();return}
 const P=pairs(a,ownerId());if(!P.length){clear();return}
 // نرسم من جديد بس إذا تغيّر شي يبان (المسافة بالعشرات)
 const z=map.getZoom(),sig=z+':'+P.map(q=>q.a.id+q.b.id+Math.round(q.d/10)+(q.a.old||q.b.old?'o':'')).join(',');
 if(sig===GL.sig&&map.hasLayer(GL.layer))return;GL.sig=sig;
 GL.layer.clearLayers();
 for(const q of P){const old=q.a.old||q.b.old;
  L.polyline([q.a.p,q.b.p],{color:'#0E1116',weight:5,opacity:.35,interactive:false}).addTo(GL.layer);
  // الضغط على الخط يقول المسافة، حتى لو الرقم مخفي لأن الخط قصير
  const txt=q.b.n+' ← '+(q.a.id===myId?'أنت (المدير)':q.a.n+' (المدير)')+': '+fmtD(q.d)+(old?' (موقع قديم)':'');
  L.polyline([q.a.p,q.b.p],{color:'#FFD23F',weight:2.5,opacity:old?.6:.95,dashArray:old?'4 6':null}).on('click',()=>toast(txt,4000)).addTo(GL.layer);
  L.polyline([q.a.p,q.b.p],{opacity:0,weight:18}).on('click',()=>toast(txt,4000)).addTo(GL.layer);
  // الرقم يطلع بس إذا الخط طويل كفاية على الشاشة، عشان ما يغطي صور الربع لما يكونون متلاصقين. والضغط على الخط يقول المسافة دايم
  // الرقم قريب من العضو (مو في النص)، عشان الأرقام ما تتكدّس عند المدير
  const A=map.latLngToLayerPoint(q.a.p),B=map.latLngToLayerPoint(q.b.p),px=A.distanceTo(B);if(px<95)continue;
  const mid=map.layerPointToLatLng(B.subtract(B.subtract(A).multiplyBy(48/px)));
  L.marker(mid,{interactive:false,keyboard:false,zIndexOffset:900,icon:L.divIcon({className:'',iconSize:null,
   html:`<div class="gld${old?' old':''}" >${esc(fmtD(q.d))}</div>`})}).addTo(GL.layer)}
 if(!map.hasLayer(GL.layer))GL.layer.addTo(map)}
function soon(){clearTimeout(GL.t);GL.t=setTimeout(()=>{try{draw()}catch(_){}},300)}
window.rfGroupLines=soon;
// نحدّث لما يوصل موقع أحد، أو يطلع أحد، أو يتغيّر موقعي
for(const fn of ['upsertMember','removeMember']){const o=window[fn];if(typeof o!=='function')continue;
 window[fn]=function(){const r=o.apply(this,arguments);soon();return r}}
setInterval(()=>{if(!document.hidden&&live.joined)soon()},5000);
map.on('zoomend',soon);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon()});
})();
