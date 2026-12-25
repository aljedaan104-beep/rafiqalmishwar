// اضغط أي مكان في الخريطة: بطاقة فيها توجّه / احفظ / بوصلة (بدون ما تنادي رفيق)
const MP={pin:null,t:0};
function mpClear(){if(MP.pin){map.removeLayer(MP.pin);MP.pin=null}clearInterval(MP.t)}
function mpCard(ll){mpClear();const nm=nearName(ll)||'نقطة على الخريطة',me=myPos;
  MP.pin=L.marker(ll,{icon:L.divIcon({className:'',html:'<div class="mppin">📍</div>',iconSize:[34,34],iconAnchor:[17,32]}),interactive:false,zIndexOffset:950}).addTo(map);
  qkShow(`<div class="qkp"><b>📍 ${esc(nm)}</b><span>${me?'يبعد عنك '+fmtD(hav(me,ll))+' خط مستقيم':'موقعك ما تحدد للحين'}</span><div class="shpBtns"><button type="button" id="shGo">توجّه</button><button type="button" class="g" id="shSv">احفظ في أماكني</button></div><div class="shpBtns"><button type="button" class="g" id="mpCmp">🧭 بوصلة لهنا</button></div></div>`);
  const close=()=>{$('qkInfo').hidden=true;mpClear()};
  $('shGo').onclick=async()=>{close();const a=myPos||await getFix(8000);if(a)routeTo(a,ll,nm);else{toast('ما قدرت أحدد موقعك، رسمت لك النقطة بس',4000);bsTarget(ll,nm,'pt')}};
  $('shSv').onclick=()=>{try{BS.pts.unshift({id:rnd(8),n:String(nm).slice(0,40),ll,c:'pin',t:Date.now()});bsSave();ptMarks();toast('📌 حفظتها في أماكني')}catch(e){toast('ما قدرت أحفظها')}close()};
  $('mpCmp').onclick=()=>{close();cmpOpen(ll,nm)};
  // نشيل الدبوس إذا انقفلت البطاقة بأي طريقة
  MP.t=setInterval(()=>{const b=$('qkInfo');if(!b||b.hidden)mpClear()},400)}
