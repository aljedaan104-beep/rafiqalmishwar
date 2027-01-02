// رفيق المشوار: الموقع، البوصلة، تنبيهات الطلعة، تسجيل المسار والرجوع، القياس، الطريق البري
// ================= الموقع (متابعة واحدة لكل شي) =================
let meMark=null,accCircle=null,myPos=null,myAcc=null,geoWatch=null,locWatch=null,locStop=null,bestAcc=Infinity,firstFix=true;
let rfFixStamp=0;function setMyDot(ll,acc,stamp=Date.now()){rfFixStamp=stamp;myPos=ll;myAcc=acc;window.__me=ll;
  if(!meMark){meMark=L.marker(ll,{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[20,20],iconAnchor:[10,10]}),zIndexOffset:900}).addTo(map);accCircle=L.circle(ll,{radius:acc,color:'#2a8cff',weight:1,fillOpacity:.1,interactive:false}).addTo(map);
    meMark.on('click',()=>L.popup().setLatLng(myPos).setContent(`<div class="pop"><b>أنت هنا</b><br>الدقة: ±${Math.round(myAcc)} م</div>`).openOn(map))}
  else{meMark.setLatLng(ll);accCircle.setLatLng(ll).setRadius(acc)}meCar()}
// وقت السير تصير النقطة الزرقاء سيارة سيدان صغيرة تتجه مع سيرك، وإذا وقفت ترجع نقطة
const ME_CAR='<svg viewBox="0 0 26 44" width="26" height="44" aria-hidden="true"><defs><linearGradient id="meCarB" x1="0" x2="1"><stop offset="0" stop-color="#1b1f27"/><stop offset=".5" stop-color="#4a5260"/><stop offset="1" stop-color="#1b1f27"/></linearGradient></defs><rect x="2" y="1.5" width="22" height="41" rx="9" fill="url(#meCarB)" stroke="#fff" stroke-width="1.6"/><path d="M6 12.5q7-4 14 0l-1.6 6.5H7.6z" fill="#9fc3e6"/><path d="M7.4 32h11.2l1.4 4.6q-7 3-14 0z" fill="#9fc3e6" opacity=".85"/><rect x="7.2" y="19.5" width="11.6" height="12" rx="2.4" fill="#2b313b"/><circle cx="6.4" cy="4.4" r="1.5" fill="#fff6c8"/><circle cx="19.6" cy="4.4" r="1.5" fill="#fff6c8"/><rect x="4.6" y="40" width="3.4" height="1.4" rx=".7" fill="#ff4a4a"/><rect x="18" y="40" width="3.4" height="1.4" rx=".7" fill="#ff4a4a"/></svg>';
let meCarOn=null;
function meCar(){if(!meMark)return;const el=meMark.getElement();if(!el)return;
  const sp=Math.max(+window.mySpd||0,typeof mv!=='undefined'?mv.spd/3.6:0),head=typeof drv!=='undefined'?drv.head:null;
  // في وضع القيادة تبان سيارة دايم (حتى قبل ما نعرف اتجاهك)
  const dOn=typeof drv!=='undefined'&&drv.on,on=dOn||(head!=null&&isFinite(head)&&(sp>1.5||(typeof mv!=='undefined'&&mv.on)));
  const box=el.firstElementChild;
  if(on!==meCarOn){meCarOn=on;if(box){box.className=on?'mecar':'me';box.innerHTML=on?ME_CAR:''}}
  if(on&&box)box.style.transform='rotate('+Math.round(head!=null&&isFinite(head)?head:0)+'deg)'}
setInterval(()=>{if(!document.hidden&&myPos)meCar()},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)meCar()});
// ================= البوصلة: سهم يأشر لنقطة مع المسافة، يشتغل بدون نت (GPS + بوصلة الجوال) =================
const cmp={on:false,t:null,n:'',mid:null,head:null,src:'',line:null,mk:null,arr:false,raf:0,wake:null};
function cmpOpen(ll,name,mid){try{if(!mid){BS.t={ll:[+ll[0],+ll[1]],n:String(name||'نقطة').slice(0,40),k:'map',at:Date.now()};bsSave()}}catch(e){}if(view!=='home'&&window.minEl)minEl(card);cmp.on=true;cmp.t=[+ll[0],+ll[1]];cmp.n=String(name||'النقطة').slice(0,40);cmp.mid=mid||null;cmp.arr=false;
  startGeo();cmpSensor();$('cmp').hidden=false;document.body.classList.add('cmpon');
  if(cmp.mk)map.removeLayer(cmp.mk);cmp.mk=L.marker(cmp.t,{icon:L.divIcon({className:'',html:'<div class="cmpmk">🎯</div>',iconSize:[30,30],iconAnchor:[15,15]}),zIndexOffset:900}).addTo(map);
  try{if('wakeLock' in navigator)navigator.wakeLock.request('screen').then(w=>cmp.wake=w).catch(()=>{})}catch(e){}
  if(myPos)map.fitBounds(L.latLngBounds([myPos,cmp.t]).pad(.3),{maxZoom:16});cmpPaint();toast('🧭 البوصلة تأشر على «'+cmp.n+'»')}
function cmpClose(){cmp.on=false;$('cmp').hidden=true;document.body.classList.remove('cmpon');if(cmp.line){map.removeLayer(cmp.line);cmp.line=null}if(cmp.mk){map.removeLayer(cmp.mk);cmp.mk=null}
  if(cmp.wake){cmp.wake.release().catch(()=>{});cmp.wake=null}}
function cmpOnOri(e){let h=null;if(typeof e.webkitCompassHeading==='number'&&!isNaN(e.webkitCompassHeading)){h=e.webkitCompassHeading;cmp.src='mag'}
  else if(e.absolute&&typeof e.alpha==='number'){h=(360-e.alpha)%360;cmp.src='mag'}
  if(h==null)return;const so=(screen.orientation&&screen.orientation.angle)||window.orientation||0;cmp.head=(h+so+360)%360;
  if(cmp.on&&!document.hidden&&!cmp.raf)cmp.raf=requestAnimationFrame(()=>{cmp.raf=0;cmpPaint()})}
let cmpSens=false,cmpL=false;
// نسمع للبوصلة على طول (أندرويد يعطيها بدون إذن). الآيفون يحتاج إذن من لمسة المستخدم
function cmpListen(){if(cmpL)return;cmpL=true;if('ondeviceorientationabsolute' in window)addEventListener('deviceorientationabsolute',cmpOnOri);addEventListener('deviceorientation',cmpOnOri)}
async function cmpSensor(){if(cmpSens)return;cmpListen();let denied=false;
  try{const D=window.DeviceOrientationEvent;if(D&&typeof D.requestPermission==='function'){const r=await D.requestPermission();if(r==='denied'){denied=true;if(!cmpSensor.told&&cmp.on&&permTold('cmp')){cmpSensor.told=1;toast('البوصلة مقفلة: اسمح بـ«الحركة والاتجاه» للمتصفح من إعدادات الجوال، وإلا بتتعدّل لما تمشي',7000)}}}}catch(e){}
  if(!denied)cmpSens=true}
// للساعة (سكربت منفصل ما يشوف متغيرات هذا القسم)
window.__cmp={start:()=>cmpSensor(),listen:()=>cmpListen(),on:()=>cmpSens,get:()=>cmp,geo:()=>startGeo()};
function cmpPos(p){if(!cmp.on)return;const c=p.coords;if(cmp.src!=='mag'&&c.heading!=null&&!isNaN(c.heading)&&c.speed>1.5){cmp.head=c.heading;cmp.src='gps'}cmp.spd=c.speed||0;cmp.acc=c.accuracy||0;cmpPaint()}
function cmpPaint(){if(!cmp.on)return;const B=$('cmp');if(!B)return;
  if(cmp.mid){const m=live.members.get(cmp.mid);if(m){cmp.t=[m.la,m.ln];if(cmp.mk)cmp.mk.setLatLng(cmp.t)}}
  if(!myPos){$('cmpD').textContent='…';$('cmpS').textContent='جاري تحديد موقعك…';return}
  const d=hav(myPos,cmp.t),b=brg(myPos,cmp.t),rot=cmp.head==null?b:b-cmp.head;
  $('cmpA').style.transform='rotate('+rot+'deg)';$('cmpN').style.transform='rotate('+(cmp.head==null?0:-cmp.head)+'deg)';
  $('cmpD').textContent=fmtD(d);$('cmpT').textContent=cmp.n;
  const dir=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'][Math.round(b/45)%8];
  let sub=Math.round(b)+'° '+dir;if(cmp.spd>1.5)sub+=' · توصل بعد '+fmtT(d/cmp.spd);
  if(cmp.head==null)sub+=' · السهم من الشمال (ما فيه بوصلة، امشِ شوي يتعدّل)';if(cmp.acc>60)sub+=' · دقة الموقع ضعيفة ('+Math.round(cmp.acc)+' م)';
  $('cmpS').textContent=sub;
  if(cmp.line)cmp.line.setLatLngs([myPos,cmp.t]);else cmp.line=L.polyline([myPos,cmp.t],{color:'#A8832C',weight:3,opacity:.9,dashArray:'2 8'}).addTo(map);
  if(d<25&&!cmp.arr){cmp.arr=true;try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}toast('🎯 وصلت «'+cmp.n+'»',5000);speak('وصلت')}else if(d>60)cmp.arr=false;
  B.classList.toggle('near',d<100)}
// ================= تنبيهات الطلعة: قبل الغروب، وغبار/مطر/رياح قادمة على مكانك (أثناء الرحلة أو القيادة) =================
const tal={on:LS.get('rafiq.talert','1')==='1',done:{},last:0};
function talActive(){return tal.on&&(live.joined||drv.on||cmp.on)}
function talFire(k,msg){if(tal.done[k])return;tal.done[k]=Date.now();const wait=Math.max(0,(tal.busyT||0)-Date.now());tal.busyT=Date.now()+wait+9500;setTimeout(()=>talShow(k,msg),wait)}
function talShow(k,msg){toast(msg,9000);speak(msg.replace(/[^\u0600-\u06FF0-9\s،.]/g,''));try{navigator.vibrate&&navigator.vibrate([150,80,150])}catch(e){}
  try{if('Notification' in window&&Notification.permission==='granted'&&document.visibilityState!=='visible')new Notification('رفيق المشوار',{body:msg,icon:'/icon-192.png',tag:k})}catch(e){}}
async function talCheck(){if(!talActive()||!myPos)return;const now=Date.now();
  // الغروب
  try{const p=prayers(myPos[0],myPos[1],now),ss=p.maghrib,day=new Date(now).toDateString(),m=(ss-now)/6e4;
    if(m>0&&m<=60&&m>15)talFire('ss60'+day,'🌅 باقي '+(m>50?'ساعة تقريباً':Math.round(m)+' دقيقة')+' على الغروب ('+clock(ss)+'). إذا أنت في البر جهّز للظلام أو ارجع للطريق');
    else if(m>0&&m<=15)talFire('ss15'+day,'🌇 باقي '+Math.max(1,Math.round(m))+' دقيقة على الغروب. الظلام قريب')}catch(e){}
  // الطقس: كل ٢٠ دقيقة نشوف الساعات الثلاث الجاية
  if(now-tal.last<1200000)return;tal.last=now;
  try{const[w]=await wxGet([myPos]);if(!w)return;
    for(let h=0;h<=3;h++){const x=wxAt(w,now+h*3600000);if(!x)continue;const when=h===0?'الحين':h===1?'خلال ساعة':'خلال '+h+' ساعات',hk=new Date(x.t).getHours();
      if(wxStorm(x)){talFire('storm'+hk,'🌪️ عاصفة ترابية متوقعة '+when+' عند مكانك. خفّف السرعة وشغّل الأنوار، ولا تدخل الرمل');break}
      if(wxDusty(x)){talFire('dust'+hk,'🌫️ غبار متوقع '+when+' عند مكانك، والرؤية بتقل');break}
      if((x.pp>=60&&x.pr>=1)||x.pr>=3){talFire('rain'+hk,'🌧️ مطر متوقع '+when+' عند مكانك. انتبه من الأودية والشعاب، لا تقطع وادي جاري');break}
      if(x.gust>=55){talFire('wind'+hk,'💨 رياح قوية '+Math.round(x.gust)+' كم/س '+when+'. ثبّت الخيام والأغراض');break}}}catch(e){}}
setInterval(talCheck,60000);
function geoMsg(){return GEO.err===1?(isIOS?'📍 سفاري مانع الموقع: الإعدادات ← التطبيقات ← Safari ← الموقع':'📍 الموقع مقفل: اسمح له من إعدادات المتصفح'):GEO.err&&Date.now()-GEO.start>15000?'📡 الإشارة ضعيفة، أعيد المحاولة… جرّب مكان مكشوف':'جاري تحديد موقعك…'}
function drvPaintGeo(){const e=$('dvRoad');if(e&&!myPos)e.textContent=geoMsg()}
function onPos(p){window.mySpd=p.coords.speed>0?p.coords.speed:0;window.__alt=p.coords.altitude!=null&&!isNaN(p.coords.altitude)?p.coords.altitude:window.__alt;if(talActive()&&!tal.first){tal.first=1;setTimeout(talCheck,3000)}if(drv.on)drvPos(p);else mvPos(p);if(cmp.on)cmpPos(p);setMyDot([p.coords.latitude,p.coords.longitude],p.coords.accuracy,p.timestamp);
  if(firstFix){firstFix=false;if(!live.dest&&!pts.length)map.setView(myPos,Math.max(map.getZoom(),14))}
  autoTrackCheck();recordTrack();if(bt.on)btPos();offWatch();maybeSend();refresh()}
// تحديد الموقع: نراقب إن الإشارة توصل، وإذا وقفت (يصير في الآيفون بعد ما يروح التطبيق للخلفية) نعيد تشغيلها لحالنا
const GEO={last:0,err:0,start:0,restarts:0,wanted:false,generation:0,stamp:-Infinity,focusUntil:0};
function geoOk(p){const c=p&&p.coords,t=Number(p&&p.timestamp);if(!c||!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude)||!Number.isFinite(c.accuracy)||c.accuracy<0||!Number.isFinite(t)||t<=GEO.stamp)return;
  GEO.stamp=t;GEO.last=Date.now();GEO.err=0;GEO.restarts=0;onPos(p);if(GEO.focusUntil>=Date.now()){GEO.focusUntil=0;map.setView(myPos,Math.max(map.getZoom(),16))}try{const e=$('dvRoad');if(drv.on&&e&&/جاري تحديد|الإشارة|مقفل/.test(e.textContent))e.textContent=drv.road||''}catch(_){}}
function geoStop(){GEO.generation++;if(geoWatch!==null){try{navigator.geolocation.clearWatch(geoWatch)}catch(e){}geoWatch=null}}
function geoErr(e){GEO.err=e&&e.code||2;if(GEO.err===1){GEO.focusUntil=0;geoStop();if(permTold('geo'))toast(isIOS?'📍 سفاري مانع الموقع عن رفيق: الإعدادات ← التطبيقات ← Safari ← الموقع ← «اسأل» أو «سماح»':'📍 الموقع مقفل لهذا الموقع: اضغط القفل جنب العنوان ← الأذونات ← الموقع ← سماح',9000)}try{if(view==='home'||drv.on)drvPaintGeo()}catch(_){}}
function geoActive(){return drv.on||track.on||live.joined||cmp.on||bt.on||(typeof mv!=='undefined'&&mv.on)||!!window.rafiqAnchor?.state().on}
function geoBegin(){GEO.start=Date.now();const g=++GEO.generation;
  try{const id=navigator.geolocation.watchPosition(p=>{if(g===GEO.generation)geoOk(p)},e=>{if(g===GEO.generation)geoErr(e)},{enableHighAccuracy:true,maximumAge:3000,timeout:30000});if(g===GEO.generation)geoWatch=id;else navigator.geolocation.clearWatch(id)}catch(_){geoErr({code:2})}}
function startGeo(explicit=false){if(!navigator.geolocation)return toast('المتصفح لا يدعم تحديد الموقع');GEO.wanted=true;
  if(GEO.err===1){if(!explicit)return;GEO.err=0;GEO.restarts=0}
  if(geoWatch!==null||document.hidden&&!geoActive())return;geoBegin()}
function geoTick(){if(document.hidden){if(geoWatch!==null&&!geoActive())geoStop();return}if(!GEO.wanted||GEO.err===1)return;
  if(geoWatch===null){if(Date.now()-GEO.start>=45000)geoBegin();return}
  // لا نعيد تشغيل GPS لمجرد ثبات المستخدم أو عودة الشاشة؛ ننتظر ضعف الإشارة في نشاط يحتاج الموقع.
  if(!geoActive()&&myPos)return;const wait=Math.min(300000,45000*2**Math.min(GEO.restarts,3));
  if(Date.now()-Math.max(GEO.last,GEO.start)>wait){geoStop();GEO.restarts++;geoBegin()}}
setInterval(geoTick,10000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!geoActive())geoStop()}else if(GEO.wanted||geoActive()){startGeo();geoTick()}});
function stopGeoIfIdle(){if(!geoActive()){GEO.wanted=false;geoStop()}}
let rfFixEpoch=0;
function stopLoc(){
 rfFixEpoch++;
 const id=locWatch;locWatch=null;clearTimeout(locStop);
 if(id!==null)try{navigator.geolocation.clearWatch(id)}catch{}
 $('fLoc').classList.remove('busy');if(myPos)$('fLoc').classList.add('on')
}
function rfPauseFix(){if(locWatch!==null)stopLoc()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)rfPauseFix()});
window.addEventListener('pagehide',rfPauseFix);
function locate(){
 if(!navigator.geolocation)return toast('المتصفح لا يدعم تحديد الموقع');
 stopLoc();
 if(GEO.err===1)startGeo(true);
 if(geoWatch!==null){
  if(myPos&&Date.now()-GEO.last<15000){map.setView(myPos,Math.max(map.getZoom(),16));return}
  GEO.focusUntil=Date.now()+25000;return toast('جاري تحديد موقعك بدقة…')
 }
 const token=rfFixEpoch,started=Date.now();
 bestAcc=Infinity;$('fLoc').classList.add('busy');toast('جاري تحديد موقعك بدقة…');
 const finish=msg=>{if(token!==rfFixEpoch)return;stopLoc();toast(msg)};
 const timeout=()=>finish(Number.isFinite(bestAcc)?'أفضل دقة تقريبية ±'+Math.ceil(bestAcc)+' م':'لم تصل قراءة جديدة. جرّب في مكان مفتوح.');
 const receive=p=>{
  if(token!==rfFixEpoch||!p?.coords)return;
  const {latitude:lat,longitude:lng,accuracy:acc}=p.coords;
  if(![lat,lng,acc,p.timestamp].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lng)>180||acc<=0||
   acc>=bestAcc||p.timestamp<started||p.timestamp>Date.now()||Date.now()-p.timestamp>15000)return;
  const first=!Number.isFinite(bestAcc);bestAcc=acc;
  setMyDot([lat,lng],acc,p.timestamp);
  if(first)map.setView(myPos,Math.max(map.getZoom(),16));else map.panTo(myPos);
  if(acc<=10)finish('دقة الموقع التقريبية ±'+Math.ceil(acc)+' م');
  refresh()
 };
 try{
  const id=navigator.geolocation.watchPosition(receive,e=>{
   if(e.code===1)finish('اسمح للمتصفح باستخدام موقعك من الإعدادات');else timeout()
  },{enableHighAccuracy:true,maximumAge:0,timeout:20000});
  if(token!==rfFixEpoch){navigator.geolocation.clearWatch(id);return}
  locWatch=id;locStop=setTimeout(timeout,25000)
 }catch{finish('تعذر تشغيل تحديد الموقع. تحقق من إذن الموقع.')}
}
$('fLoc').onclick=locate;

// ================= تسجيل المسار للرجوع الآمن =================
let track=LSj('rafiq.track',{on:false,pts:[]});if(!Array.isArray(track.pts))track={on:false,pts:[]};
// زر «سجّل مساري» انشال: نوقف أي تسجيل شغّال من قبل مرة وحدة بس
var NEWUSER=false;try{NEWUSER=!localStorage.getItem('rafiq.trk0')}catch(e){}
try{if(!localStorage.getItem('rafiq.trk0')){localStorage.setItem('rafiq.trk0','1');if(track.on){track.on=false;localStorage.setItem('rafiq.track',JSON.stringify(track))}}}catch(e){}
let trackLine=null,startMk=null,trackSaveT=0;
const homeIcon=()=>L.divIcon({className:'',html:'<div class="homemk"><span>البداية</span><b><svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg></b></div>',iconSize:null,iconAnchor:[0,0]});
function drawTrack(){const ll=track.pts.map(p=>[p[0],p[1]]);
  if(!ll.length){if(trackLine){map.removeLayer(trackLine);trackLine=null}if(startMk){map.removeLayer(startMk);startMk=null}return}
  if(!trackLine)trackLine=L.polyline(ll,{color:'#ff7a3d',weight:6,opacity:.9,dashArray:'1 10',lineCap:'round',interactive:false}).addTo(map);else trackLine.setLatLngs(ll);
  if(!startMk)startMk=L.marker(ll[0],{icon:homeIcon(),zIndexOffset:700}).addTo(map);else startMk.setLatLng(ll[0])}
function saveTrack(force){const now=Date.now();if(!force&&now-trackSaveT<4000)return;trackSaveT=now;LS.set('rafiq.track',JSON.stringify(track))}
function recordTrack(){if(!track.on||!myPos||myAcc>60)return;const last=track.pts[track.pts.length-1];if(last&&hav(last,myPos)<8)return;
  track.pts.push([+myPos[0].toFixed(6),+myPos[1].toFixed(6),Date.now()]);
  if(track.pts.length>6000)track.pts=track.pts.filter((p,i)=>i%2===0||i===track.pts.length-1);
  saveTrack();drawTrack()}
function startTrack(silent){if(!track.on){track.on=true;saveTrack(true)}startGeo();if(myPos)recordTrack();if(!silent)toast('بدأ تسجيل مسارك للرجوع الآمن')}
function clearRoute(){pts=[];mname='';mnote='';LS.del('rafiq.mnote');ends={a:null,b:null};pendB=null;update();LS.del('rafiq.draft')}
function stopTrack(){track.on=false;saveTrack(true);stopGeoIfIdle();toast('وقف تسجيل المسار، والمسار المسجل محفوظ')}
function clearTrack(){track={on:track.on,pts:[]};saveTrack(true);drawTrack();if(track.on&&myPos)recordTrack()}
const trackLen=()=>lineLen(track.pts);
// ===== أثر الرجوع التلقائي: يبدأ لحاله لما تمشي بالسيارة في طلعة جماعية أو مسار بري أو بدون نت. محفوظ في جوالك بس =====
const autoTrk=()=>LS.get('rafiq.autotrk','1')==='1';
function autoTrackCheck(){if(track.on||!autoTrk()||!myPos)return;const moving=drv.on||(typeof mv!=='undefined'&&mv.on);
  if(!moving||!(live.joined||mode==='bar'||!navigator.onLine))return;
  const L0=track.pts[track.pts.length-1];if(L0&&Date.now()-(L0[2]||0)>6*3600e3)track.pts=[];
  startTrack(true);toast('👣 بدأ حفظ أثرك تلقائياً عشان ترجع على نفس طريقك. توقفه من «الرجوع الآمن»',5500)}
// ===== ارجع على أثري: البوصلة تأشر على نقطة قدامك على نفس الخط اللي جيت منه، وتتقدم معك لين البداية (بدون نت) =====
const bt={on:false,i:0};
function btTarget(){const P=track.pts;if(!myPos||P.length<2)return null;let bi=bt.i,bd=Infinity;
  for(let k=0,hi=Math.min(P.length-1,bt.i+60);k<=hi;k++){const d=hav(myPos,P[k]);if(d<bd){bd=d;bi=k}}bt.i=bi;
  let acc=0,j=bi;while(j>0&&acc<120){acc+=hav(P[j],P[j-1]);j--}
  let rest=0;for(let k=bi;k>0;k--)rest+=hav(P[k],P[k-1]);return{t:P[j],j,off:bd,rest:rest+bd}}
const btName=r=>'أثرك · باقي '+fmtD(r.rest)+(r.off>80?' · بعدت عن الأثر '+fmtD(r.off):'');
function btStart(){use('backtrack');if(track.pts.length<2)return toast('ما فيه أثر محفوظ للحين. الأثر ينحفظ لما تمشي');bt.on=true;bt.i=track.pts.length-1;startGeo();
  const go=n=>{if(!bt.on)return;const r=btTarget();if(!r){if(n<10){if(n===0)toast('📍 أحدد موقعك…');setTimeout(()=>go(n+1),1500)}else{bt.on=false;toast('ما قدرت أحدد موقعك')}return}
    cmpOpen([r.t[0],r.t[1]],btName(r));if(trackLine)trackLine.setStyle({color:'#0F1630',dashArray:null,weight:7,opacity:.85});
    toast('↩ ارجع على نفس أثرك: اتبع السهم والخط الكحلي، ويشتغل بدون نت',5500)};go(0)}
function btStop(){bt.on=false;if(trackLine)trackLine.setStyle({color:'#ff7a3d',dashArray:'1 10',weight:6,opacity:.9})}
function btPos(){if(!cmp.on){btStop();return}const r=btTarget();if(!r)return;
  if(hav(myPos,track.pts[0])<40){btStop();cmpClose();beep('near');toast('🏁 وصلت نقطة البداية، الحمدلله على السلامة',6000);return}
  cmp.t=[r.t[0],r.t[1]];cmp.n=btName(r);if(cmp.mk)cmp.mk.setLatLng(cmp.t);cmpPaint()}
window.addEventListener('pagehide',()=>saveTrack(true));
drawTrack();

// ================= القياس (مسار يدوي) =================
let pts=[],marks=[],poly=null,mode='walk',tok=0,cur={dist:0,line:0};
function icon(i,n){const c=i===0?'s':i===n-1?'e':'m',l=i===0?'أ':i===n-1&&n>1?'ب':String(i);return L.divIcon({className:'',html:`<div class="pin ${c}"><i>${l}</i></div>`,iconSize:[30,30],iconAnchor:[15,30]})}
function drawMarks(){marks.forEach(m=>map.removeLayer(m));marks=pts.map((p,i)=>{const m=L.marker(p,{icon:icon(i,pts.length),draggable:true}).addTo(map);m.on('dragend',e=>{const ll=e.target.getLatLng();pts[i]=[ll.lat,ll.lng];update();if(i===0)revName('a',pts[0]);else if(i===pts.length-1)revName('b',pts[i])});m.on('click',()=>{pts.splice(i,1);update();toast('حذفت النقطة')});return m})}
const S=(id,h)=>{const e=$(id);if(e)e.innerHTML=h};
async function update(){
  if(drv.guide)resetGuide();
  drawMarks();{const mh=document.querySelector('.mhero');if(mh)mh.classList.toggle('empty0',pts.length<2);const mv=document.querySelector('.v.meas');if(mv)mv.classList.toggle('np',pts.length<2)}{const k=pts.length?wxKey(pts[0]):'';if(k!==update.wk){update.wk=k;paintWx()}}S('sPts',pts.length);{const fa=$('fromIn'),fb=$('toIn');if(fa&&document.activeElement!==fa)fa.value=endName('a');if(fb&&document.activeElement!==fb)fb.value=endName('b')}
  S('hint',pts.length===0?'اضغط على الخريطة لنقطة البداية':pts.length===1?'الحين اضغط نقطة الوصول':'اسحب النقطة أو اضغطها لحذفها');
  if(poly){map.removeLayer(poly);poly=null}
  const line=lineLen(pts);cur={dist:0,line};
  camLayer.clearLayers();if(!drv.on)drv.routeCams=null;
  if(pts.length<2){++tok;altLayer.clearLayers();paintRoutes();if(trfLayer){map.removeLayer(trfLayer);trfLayer=null}S('dist','—');S('sWalk','—');S('sLine','—');S('sCam','—');paintTrf();return}
  S('sLine',fmtD(line));let geo=pts,dist=line;const my=++tok;
  let dur=0;
  if(trfLayer){map.removeLayer(trfLayer);trfLayer=null}altLayer.clearLayers();
  if(mode==='car'){S('dist','…');cur={dist:0,line,trfBusy:true,routes:null};paintTrf();paintRoutes();
    let rs=await ttRoutes(pts);if(my!==tok)return;
    if(!rs){rs=await osrmCar(pts);if(my!==tok)return}
    if(!rs||!rs.length){toast('ما لقيت طريق سيارة هنا، عرضت الخط المستقيم');rs=[{dist:line,dur:0,geo:pts,secs:[],live:false}]}
    const ws=Math.min(wantSel||0,rs.length-1);wantSel=0;cur={dist:0,line,routes:rs,sel:ws};await selRoute(ws,my);if(rs.length>1)nameRoutes(rs,my);routesCams(rs,my);return}
  cur={dist:0,line};paintRoutes();
  if(mode==='walk'){S('dist','…');
    try{const c=pts.map(p=>p[1].toFixed(6)+','+p[0].toFixed(6)).join(';');
      const j=await(await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${c}?overview=full&geometries=geojson`)).json();if(my!==tok)return;
      if(j.code!=='Ok'||!j.routes||!j.routes[0])throw 0;dist=j.routes[0].distance;dur=j.routes[0].duration;geo=j.routes[0].geometry.coordinates.map(x=>[x[1],x[0]]);
    }catch(e){if(my!==tok)return;toast('ما فيه طريق مشي معروف هنا، عرضت الخط المستقيم')}}
  if(mode==='bar'){S('dist','…');const r=await barRoute(pts);if(my!==tok)return;
    if(r){dist=r.dist;dur=r.dur;geo=r.geo;
      // إذا البداية أو الوصول بعيدين عن أقرب مسار مرسوم: جزء بدون طريق (خط متقطع) بالاتجاه
      const offA=map.distance(pts[0],geo[0]),offB=map.distance(pts[pts.length-1],geo[geo.length-1]);
      if(offA>300){L.polyline([pts[0],geo[0]],{color:'#8B5A2B',weight:4,opacity:.85,dashArray:'3 9'}).addTo(altLayer);dist+=offA;dur+=offA/8}
      if(offB>300){L.polyline([geo[geo.length-1],pts[pts.length-1]],{color:'#8B5A2B',weight:4,opacity:.85,dashArray:'3 9'}).addTo(altLayer);dist+=offB;dur+=offB/8}
      if(offA>300||offB>300)toast('🏜️ '+(offA>300?'أول '+fmtD(offA)+' بدون مسار مرسوم':'')+(offA>300&&offB>300?' · ':'')+(offB>300?'آخر '+fmtD(offB)+' بدون مسار مرسوم':'')+' (الخط المتقطع)',6000)}
    else toast('ما لقيت مسار مرسوم يوصل بين النقطتين، عرضت الخط المستقيم مع الاتجاه',5000)}
  cur={dist,line,dur};saveDraft();paintTrf();
  poly=L.polyline(geo,{color:mode==='walk'?'#0f9f86':mode==='bar'?'#8B5A2B':'#e8622a',weight:6,opacity:.9,lineCap:'round',dashArray:mode==='line'?'2 12':null}).addTo(map);
  S('dist',fmtDh(dist));S('sWalk',mode==='bar'?(dur?fmtT(dur):'—'):fmtT(dist/WALK));fuPaint();{const bc=$('sBrg');if(bc){const on=(mode==='bar'||mode==='line')&&pts.length>1;bc.parentNode.hidden=!on;if(on)bc.textContent=brgTxt(pts[0],pts[pts.length-1])}}}
function brgTxt(a,b){const r=Math.PI/180,f1=a[0]*r,f2=b[0]*r,dl=(b[1]-a[1])*r;let t=Math.atan2(Math.sin(dl)*Math.cos(f2),Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))/r;t=(t+360)%360;
  const n=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'][Math.round(t/45)%8];return Math.round(t)+'° '+n}
// ===== الطريق البري: توجيه سيارة يفضّل الطرق الترابية والمسارات البرية (بيانات OpenStreetMap عبر خادم Valhalla المفتوح) =====
function dec6(str){let i=0,lat=0,lng=0;const out=[];while(i<str.length){for(const k of[0,1]){let b,sh=0,r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32);const d=(r&1)?~(r>>1):(r>>1);if(k)lng+=d;else lat+=d}out.push([lat/1e6,lng/1e6])}return out}
async function barRoute(p){const body={locations:p.map(x=>({lat:+x[0].toFixed(6),lon:+x[1].toFixed(6),search_cutoff:100000})),costing:'auto',
    costing_options:{auto:{use_tracks:1,exclude_unpaved:false,use_highways:0.2,use_living_streets:0.5,shortest:false}},directions_options:{units:'kilometers',language:'ar-SA'},directions_type:'none'};
  for(const u of['https://valhalla1.openstreetmap.de/route']){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),20000);
    try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ac.signal});clearTimeout(tm);if(!r.ok)continue;const j=await r.json();
      const t=j.trip;if(!t||!t.legs||!t.legs.length)continue;const geo=t.legs.flatMap(l=>dec6(l.shape||''));if(geo.length<2)continue;
      return{dist:(t.summary.length||0)*1000,dur:t.summary.time||0,geo}}catch(e){clearTimeout(tm)}}return null}
const altLayer=L.layerGroup().addTo(map);
