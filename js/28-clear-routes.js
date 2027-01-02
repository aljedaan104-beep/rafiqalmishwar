// رفيق المشوار: زر «امسح المسارات» يطلع لما يكون فيه مسار مرسوم على الخريطة (اتجاهات، طريق، أثر معروض) ويمسحها كلها بضغطة
function crHas(){try{return askLayer.getLayers().length>0||!!poly||altLayer.getLayers().length>0||!!shownTrack}catch(e){return false}}
function crClear(){try{askLayer.clearLayers();askMode(false)}catch(e){}try{dirLines=[]}catch(e){}
  try{const q=$('q');if(q&&q.value){q.value=''}const r=$('res');if(r)r.hidden=true}catch(e){}
  try{altLayer.clearLayers()}catch(e){}try{if(pts.length)clearRoute();if(poly){map.removeLayer(poly);poly=null}}catch(e){}
  try{if(shownTrack){map.removeLayer(shownTrack);shownTrack=null}}catch(e){}
  crPaint();try{if(view==='home')render()}catch(e){}toast('🧹 مسحت المسارات من الخريطة')}
function crPaint(){const b=$('crBtn');if(!b)return;const on=crHas()&&!document.body.classList.contains('driving')&&!document.body.classList.contains('touring')&&(view==='home'||document.body.classList.contains('asking'));b.hidden=!on;
  b.classList.toggle('up',!!($('sndBar')&&!$('sndBar').hidden))}
{const b=document.createElement('button');b.id='crBtn';b.type='button';b.hidden=true;b.innerHTML='<span aria-hidden="true">🧹</span> امسح المسارات';b.onclick=e=>{e.stopPropagation();crClear()};document.body.appendChild(b);setInterval(()=>{if(!document.hidden)crPaint()},1500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)crPaint()})}
