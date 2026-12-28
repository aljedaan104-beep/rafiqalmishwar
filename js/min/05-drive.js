const camLayer=L.layerGroup().addTo(map),camIcon=L.divIcon({className:"",html:'<div class="cam"><svg viewBox="0 0 24 24"><path d="M3 8h11l2 3h3a2 2 0 0 1 2 2v4H3z"/><circle cx="9" cy="13" r="2.4"/></svg></div>',iconSize:[28,28],iconAnchor:[14,14]}),myCams=()=>LSj("rafiq.mycams",[]),toRad=e=>e*Math.PI/180;function brg(e,t){const n=Math.sin(toRad(t[1]-e[1]))*Math.cos(toRad(t[0])),a=Math.cos(toRad(e[0]))*Math.sin(toRad(t[0]))-Math.sin(toRad(e[0]))*Math.cos(toRad(t[0]))*Math.cos(toRad(t[1]-e[1]));return(180*Math.atan2(n,a)/Math.PI+360)%360}const adiff=(e,t)=>{const n=Math.abs(e-t)%360;return n>180?360-n:n};function segDist(e,t,n){const a=111320*Math.cos(toRad(e[0])),i=110540,r=(t[1]-e[1])*a,o=(t[0]-e[0])*i,d=(n[1]-e[1])*a-r,s=(n[0]-e[0])*i-o,c=d*d+s*s;let l=c?-(r*d+o*s)/c:0;return l=Math.max(0,Math.min(1,l)),Math.hypot(r+l*d,o+l*s)}const parseMax=e=>{const t=String(e||"").match(/\d+/);if(!t)return null;let n=+t[0];return/mph/i.test(e)&&(n=Math.round(1.609*n)),n>4&&n<200?n:null};let ovq=Promise.resolve();const wait=e=>new Promise(t=>setTimeout(t,e));function overpass(e){const t=async()=>{for(const t of[...OVERPASS])for(let n=0;n<2;n++){const a=new AbortController,i=setTimeout(()=>a.abort(),22e3);try{const r=await fetch(t,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"data="+encodeURIComponent(e),signal:a.signal});if(clearTimeout(i),429===r.status||504===r.status){await wait(1200*(n+1));continue}if(!r.ok)break;const o=await r.json();if(o.remark&&/runtime error|out of memory|timed out/i.test(o.remark)&&!(o.elements||[]).length)break;return OVERPASS[0]!==t&&(OVERPASS=[t,...OVERPASS.filter(e=>e!==t)],LS.set("rafiq.ovp",t)),o.elements||[]}catch(e){clearTimeout(i);break}}try{errLog("net","overpass: كل الخوادم فشلت")}catch(e){}return null},n=ovq.then(t,t);return ovq=n.catch(()=>{}),n}const gisPts=async()=>{if(!AI_URL)return[];const e=Date.now();return gisPts.v&&e-gisPts.at<3e5?gisPts.v:(gisPts.p||(gisPts.p=(async()=>{try{const e=await RafiqConfig.workerFetch("/gis",{cache:"no-cache"});if(!e.ok)throw 0;const t=await e.json();gisPts.v=t.points||[],gisPts.at=Date.now(),LS.set("rafiq.gis",JSON.stringify(gisPts.v))}catch(e){gisPts.v||(gisPts.v=LSj("rafiq.gis",[]),gisPts.at=Date.now()-24e4)}return gisPts.p=null,gisPts.v})()),gisPts.p)};async function shareCam(e,t){if(!AI_URL)return toast("حُفظ البلاغ محليًا فقط");try{const n=await RafiqConfig.workerFetch("/gis",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k:t||"cam",p:e.p,s:e.max||null})}),a=await n.json().catch(()=>({}));n.ok?(gisPts.at=0,toast(a.dup?"الكاميرا مسجّلة عند الربع من قبل 👍":"📡 وصلت الكاميرا للربع، وبتظهر لهم خلال دقائق")):429===n.status&&toast("أرسلت بلاغات كثيرة، حفظتها في جوالك وتقدر ترسل بعد ساعة")}catch(e){}}const inBox=(e,t)=>e[0]>=t[0]&&e[0]<=t[2]&&e[1]>=t[1]&&e[1]<=t[3];async function fetchCams(e){const[t,n]=await Promise.all([fetchCamsOSM(e),gisPts()]),a=(n||[]).filter(t=>"cam"===t.k&&inBox(t.p,e)).map(e=>({id:"g"+e.id,p:e.p,max:e.s,dir:null,gis:!0,n:e.n,note:e.note}));return t?t.filter(e=>!a.some(t=>hav(t.p,e.p)<40)).concat(a):a.length?a:null}async function fetchCamsOSM(e){const t=e.map(e=>e.toFixed(4)).join(","),n=await overpass(`[out:json][timeout:25];(node["highway"="speed_camera"](${t});node["enforcement"~"^(maxspeed|traffic_signals|average_speed|mindistance)$"](${t});node["highway"="traffic_signals"]["enforcement"](${t});node["man_made"="surveillance"]["surveillance:zone"="traffic"](${t});node["man_made"="surveillance"]["surveillance:type"="ALPR"](${t});)->.a;relation["type"="enforcement"](${t})->.r;node(r.r:"device")->.d;(.a;.d;);out 800;.r out tags;`);if(!n)return null;const a={};n.filter(e=>"relation"===e.type).forEach(e=>{const t=e.tags||{},n=(e.members||[]).find(e=>"device"===e.role);n&&(a[n.ref]={max:parseMax(t.maxspeed),kind:t.enforcement})});const i=[],r=[];for(const e of n){if("node"!==e.type||null==e.lat)continue;const t=e.tags||{},n=a[e.id]||{},o=[e.lat,e.lon];if(i.some(e=>hav(e,o)<25))continue;i.push(o);const d=n.kind||t.enforcement||("traffic_signals"===t.highway?"traffic_signals":"maxspeed");r.push({id:"o"+e.id,p:o,max:parseMax(t.maxspeed)||n.max||null,dir:/^\d+(\.\d+)?$/.test(t.direction||"")?+t.direction:null,red:"traffic_signals"===d})}return r.concat(myCams().filter(t=>t.p[0]>=e[0]&&t.p[0]<=e[2]&&t.p[1]>=e[1]&&t.p[1]<=e[3]))}function drawCams(e){camLayer.clearLayers(),(e||[]).forEach(e=>L.marker(e.p,{icon:camIcon,zIndexOffset:500,interactive:!0}).bindTooltip("كاميرا ساهر"+(e.max?" · "+e.max+" كم/س":"")+(e.mine?" (أضفتها أنت)":""),{direction:"top"}).addTo(camLayer))}async function camsOnRoute(e){if(e.length<2)return[];let t=90,n=180,a=-90,i=-180;if(e.forEach(e=>{t=Math.min(t,e[0]),a=Math.max(a,e[0]),n=Math.min(n,e[1]),i=Math.max(i,e[1])}),(a-t)*(i-n)>4)return null;const r=await fetchCams([t-.005,n-.005,a+.005,i+.005]);return r?r.filter(t=>{for(let n=1;n<e.length;n++)if(segDist(t.p,e[n-1],e[n])<40)return!0;return!1}):null}window.__drvRef=()=>drv;const drv={on:!1,mute:"1"===LS.get("rafiq.mute","0"),spd:0,head:null,last:null,cams:[],camBox:null,ways:[],wayBox:null,loadingW:!1,loadingC:!1,limit:null,road:"",warned:{},overT:0,follow:0,wake:null,ac:null},drvEl=()=>$("drive");function beep(e){if(!drv.mute)try{drv.ac=drv.ac||new(window.AudioContext||window.webkitAudioContext);const t=drv.ac,n=t.currentTime;("over"===e?[[880,0],[880,.22]]:"near"===e?[[988,0],[1319,.16],[988,.32]]:[[784,0],[1047,.18]]).forEach(([e,a])=>{const i=t.createOscillator(),r=t.createGain();i.type="sine",i.frequency.value=e,r.gain.setValueAtTime(1e-4,n+a),r.gain.exponentialRampToValueAtTime(.35,n+a+.02),r.gain.exponentialRampToValueAtTime(1e-4,n+a+.18),i.connect(r).connect(t.destination),i.start(n+a),i.stop(n+a+.2)})}catch(e){}}function say(e){if(!drv.mute&&"speechSynthesis"in window)try{window.vmStop&&vmStop(),speechSynthesis.cancel();const t=new SpeechSynthesisUtterance(e);t.lang="ar-SA",t.rate=1.02,t.onend=t.onerror=()=>{window.vmLater&&vmLater(700)};const n=speechSynthesis.getVoices().find(e=>/^ar/i.test(e.lang));n&&(t.voice=n),speechSynthesis.speak(t)}catch(e){}}function buzz(e){try{navigator.vibrate&&navigator.vibrate(e)}catch(e){}}async function needWays(e){const t=drv.wayBox;if(t&&e[0]>t[0]+.003&&e[0]<t[2]-.003&&e[1]>t[1]+.003&&e[1]<t[3]-.003)return;if(drv.loadingW)return;drv.loadingW=!0;const n=.008,a=[e[0]-n,e[1]-n,e[0]+n,e[1]+n],i=await overpass(`[out:json][timeout:25];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link|living_street|service)$"](${a.map(e=>e.toFixed(4)).join(",")});out tags geom;`);drv.loadingW=!1,i&&(drv.wayBox=a,drv.ways=i.filter(e=>e.geometry&&e.geometry.length>1).map(e=>{const t=e.tags||{};return{g:e.geometry.map(e=>[e.lat,e.lon]),max:parseMax(t["maxspeed:forward"]||t.maxspeed),name:t["name:ar"]||t.name||t.ref||"",hw:t.highway,ow:"yes"===t.oneway}}))}async function needCams(e){const t=drv.camBox;if(t&&e[0]>t[0]+.03&&e[0]<t[2]-.03&&e[1]>t[1]+.03&&e[1]<t[3]-.03)return;if(drv.loadingC)return;drv.loadingC=!0;const n=.12,a=[e[0]-n,e[1]-n,e[0]+n,e[1]+n],i=await fetchCams(a);drv.loadingC=!1,i&&(drv.camBox=a,drv.cams=i,drawCams(i),paint())}function matchRoad(e){let t=null,n=1e9;for(const a of drv.ways)for(let i=1;i<a.g.length;i++){const r=segDist(e,a.g[i-1],a.g[i]);if(r>40)continue;let o=r;if(null!=drv.head&&drv.spd>12){const e=brg(a.g[i-1],a.g[i]),t=adiff(e,drv.head);o+=Math.min(t,180-t)/4,a.ow&&t>100&&(o+=30)}"service"===a.hw&&(o+=12),o<n&&(n=o,t=a)}drv.limit=t?t.max:null,drv.road=t?t.name:""}function nextCam(e){let t=null;for(const n of drv.cams){const a=hav(e,n.p);if(!(a>2500)){if(null!=drv.head&&drv.spd>8){if(adiff(brg(e,n.p),drv.head)>(a<120?70:35))continue;if(null!=n.dir&&adiff(n.dir,drv.head)>75&&adiff((n.dir+180)%360,drv.head)>75)continue}(!t||a<t.d)&&(t={c:n,d:a})}}return t}function drvPos(e){const t=e.coords,n=[t.latitude,t.longitude],a=e.timestamp||Date.now();guideDrive(n,t,e.timestamp);let i=null!=t.speed&&t.speed>=0&&!isNaN(t.speed)?3.6*t.speed:null;const r=drv.hist=(drv.hist||[]).filter(e=>a-e.t<6e3);r.push({p:n,t:a});const o=r.find(e=>a-e.t>=1e3);if(o){let e=0;for(let t=r.indexOf(o)+1;t<r.length;t++)e+=hav(r[t-1].p,r[t].p);null==i&&(i=e/((a-o.t)/1e3)*3.6),hav(o.p,n)>8&&(drv.head=null!=t.heading&&!isNaN(t.heading)&&t.speed>2?t.heading:brg(o.p,n))}else null!=t.heading&&!isNaN(t.heading)&&t.speed>2&&(drv.head=t.heading);drv.spd=null==i?drv.spd:.35*drv.spd+.65*i,drv.spd<3&&(drv.spd=0),needWays(n),needCams(n),matchRoad(n);const d=nextCam(n);if(drv.nc=d,d){const e=d.c.id,t=drv.warned[e]||0,n=d.d,a=d.c.max||drv.limit,i=a?"، السرعة "+a:"";n<900&&t<1?(drv.warned[e]=1,beep("cam"),buzz([120,80,120]),say("كاميرا ساهر بعد "+(n>650?"ثمانمية":"خمسمية")+" متر"+i)):n<350&&t<2?(drv.warned[e]=2,beep("cam"),buzz([150,90,150]),say("كاميرا ساهر بعد ثلاثمية متر"+i)):n<120&&t<3&&(drv.warned[e]=3,beep("near"),buzz([300,100,300]),a&&drv.spd>a+2&&say("خفّف السرعة الحين"))}for(const e in drv.warned){const t=drv.cams.find(t=>t.id===e);(!t||hav(n,t.p)>1500)&&delete drv.warned[e]}const s=drv.limit;drv.over=!!(s&&drv.spd>s+3),drv.over&&a-drv.overT>15e3&&(drv.overT=a,beep("over"),buzz([200,100,200]),say("انتبه، تجاوزت حد السرعة "+s)),Date.now()>drv.follow&&map.setView(n,Math.max(map.getZoom(),16),{animate:!0}),hupApply(),paint()}function paint(){const e=drvEl();if(!e||!drv.on)return;const t=Math.round(drv.spd),n=drv.limit,a=drv.nc;e.classList.toggle("over",!!drv.over),$("dvSpd").textContent=t,$("dvLim").innerHTML=n?`<b>${n}</b>`:'<b class="q">؟</b>',$("dvLimL").textContent=n?"حد السرعة":"حد السرعة غير مسجّل",$("dvRoad").textContent=drv.road||(myPos?"":geoMsg());const i=$("dvCam");if(a){const e=a.d,t=Math.max(0,Math.min(100,100-e/900*100));i.className="dvcam on"+(e<350?" hot":""),i.innerHTML=`<div class="ci"><svg viewBox="0 0 24 24"><path d="M3 8h11l2 3h3a2 2 0 0 1 2 2v4H3z"/><circle cx="9" cy="13" r="2.4"/></svg></div><div class="ct"><small>كاميرا ساهر قادمة${a.c.max?" · "+a.c.max+" كم/س":""}</small><b>${e<1e3?10*Math.round(e/10)+" م":(e/1e3).toFixed(1)+" كم"}</b><div class="bar"><i style="width:${t}%"></i></div></div>`}else i.className="dvcam",i.innerHTML=`<div class="ct"><small>${drv.cams.length?"لا توجد كاميرا أمامك قريبة":drv.camBox?"لا توجد كاميرات مسجّلة حولك":"جاري تحميل الكاميرات…"}</small></div>`;$("dvMute").innerHTML=drv.mute?"🔇 الصوت":"🔊 الصوت"}async function driveWake(){try{drv.on&&"wakeLock"in navigator&&"visible"===document.visibilityState&&!drv.wake&&(drv.wake=await navigator.wakeLock.request("screen"),drv.wake.addEventListener("release",()=>drv.wake=null))}catch(e){}}function hupSize(){const e=document.getElementById("mapFrame"),t=Math.ceil(Math.hypot(e.clientWidth,e.clientHeight))+8;document.documentElement.style.setProperty("--md",t+"px")}document.addEventListener("visibilitychange",driveWake),drv.hup="1"===LS.get("rafiq.hup","1"),drv.rot=0,function(){const e=document.getElementById("mapFrame");let t=0;function n(){t||(t=requestAnimationFrame(()=>{if(t=0,!e.clientWidth||!e.clientHeight)return;document.body.classList.contains("hup")&&hupSize();const n=document.getElementById("map"),a=map.getSize();a.x===n.clientWidth&&a.y===n.clientHeight||map.invalidateSize({animate:!1,pan:!0,debounceMoveend:!0})}))}window.ResizeObserver&&new ResizeObserver(n).observe(e),window.visualViewport?.addEventListener("resize",n),window.addEventListener("pageshow",n),window.addEventListener("resize",n)}();const mv={hist:[],spd:0,on:!1,still:0,pause:0},mvView=()=>"home"===view||"trip"===view;function mvPos(e){const t=e.coords,n=[t.latitude,t.longitude],a=e.timestamp||Date.now();let i=null!=t.speed&&t.speed>=0&&!isNaN(t.speed)?3.6*t.speed:null;const r=mv.hist=mv.hist.filter(e=>a-e.t<8e3);r.push({p:n,t:a});const o=r.find(e=>a-e.t>=1500);if(o){let e=0;for(let t=r.indexOf(o)+1;t<r.length;t++)e+=hav(r[t-1].p,r[t].p);null==i&&(i=e/((a-o.t)/1e3)*3.6),hav(o.p,n)>10&&(drv.head=null!=t.heading&&!isNaN(t.heading)&&t.speed>2?t.heading:brg(o.p,n))}else null!=t.heading&&!isNaN(t.heading)&&t.speed>2&&(drv.head=t.heading);null!=i&&(mv.spd=.4*mv.spd+.6*i);const d=mv.on;mv.spd>12?(mv.on=!0,mv.still=0):mv.spd<5&&(mv.still?a-mv.still>2e4&&(mv.on=!1):mv.still=a),mv.on&&mvView()&&Date.now()>mv.pause&&map.setView(n,Math.max(map.getZoom(),15),{animate:!0}),hupApply(),mv.on&&!d&&drv.hup&&mvView()&&toast("🧭 الخريطة صارت مع اتجاه سيرك. المس الخريطة إذا تبي تحركها",4500)}function hupApply(){const e=drv.hup&&(drv.on||mv.on&&mvView()&&Date.now()>mv.pause);if(e!==document.body.classList.contains("hup")){if(document.body.classList.toggle("hup",e),e){hupSize(),map.dragging.disable();const e=document.querySelector(".leaflet-control-attribution");$("hupAttr").innerHTML=e?e.innerHTML:"© OpenStreetMap"}else drv.rot=0,document.documentElement.style.setProperty("--mr","0deg"),map.dragging.enable();const t=map.getCenter();map.invalidateSize({pan:!1}),map.setView(t,map.getZoom(),{animate:!1})}if(e&&null!=drv.head&&isFinite(drv.head)){let e=((-drv.head-drv.rot)%360+540)%360-180;Math.abs(e)>2&&(drv.rot+=e,document.documentElement.style.setProperty("--mr",drv.rot+"deg"))}const t=$("dvHup");t&&(t.textContent=drv.hup?"🧭 السير":"⬆ الشمال")}function startDrive(){if(!drv.on){use("drive"),drv.on=!0,drv.warned={},drv.hist=[],drv.spd=0,drv.follow=0;try{drv.ac=drv.ac||new(window.AudioContext||window.webkitAudioContext),drv.ac.resume()}catch(e){}drvEl().hidden=!1,document.body.classList.add("driving"),startGeo(!0),driveWake(),applyTheme(!0),myPos&&(map.setView(myPos,16),needWays(myPos),needCams(myPos)),beep("cam"),say("تم تشغيل وضع القيادة. بنبهك قبل كاميرات ساهر وعند تجاوز السرعة"),$("dvVoice").hidden=!1,hupApply(),paint()}}function stopDrive(){rfAdvice.end();resetGuide(),drv.on=!1,drvEl().hidden=!0,$("dvVoice").hidden=!VM.on,document.body.classList.remove("driving"),hupApply(),applyTheme(!0);try{speechSynthesis.cancel()}catch(e){}drv.wake&&(drv.wake.release().catch(()=>{}),drv.wake=null)}document.getElementById("map").addEventListener("pointerdown",()=>{!drv.on&&mv.on&&(mv.pause=Date.now()+25e3,document.body.classList.contains("hup")&&hupApply())},!0),addEventListener("resize",()=>{if(document.body.classList.contains("hup")){hupSize();const e=map.getCenter();map.invalidateSize({pan:!1}),map.setView(e,map.getZoom(),{animate:!1})}}),map.on("dragstart",()=>{drv.on&&(drv.follow=Date.now()+1e4)}),$("dvEnd").onclick=stopDrive,$("cmpX").onclick=cmpClose,$("dvVoice").onclick=()=>voiceOnce();{const e=$("drive");drv.mini="1"===LS.get("rafiq.dvmini","0"),e.classList.toggle("dvmini",drv.mini);const t=t=>{drv.mini=t,e.classList.toggle("dvmini",t),LS.set("rafiq.dvmini",t?"1":"0")};$("dvMin").onclick=e=>{e.stopPropagation(),t(!0)},e.addEventListener("click",e=>{drv.mini&&(e.preventDefault(),e.stopPropagation(),t(!1))},!0)}
;const rfAdvice=(()=>{
 const options=[['prayer','اقتراح مسجد قبل الأذان'],['break','اقتراح محطات للاستراحة']];
 const prefix='rafiq.advice.',enabled={};
 let quietUntil=0;
 const unsaved=new Set();
 function read(k){
  try{return localStorage.getItem(prefix+k)!=='0'}catch{return true}
 }
 for(const [k] of options)enabled[k]=read(k);
 const intervals=new Map([['60','٦٠'],['90','٩٠'],['120','١٢٠']]);
 let minutes='90',early=read('early');
 try{const stored=localStorage.getItem(prefix+'minutes');if(intervals.has(stored))minutes=stored}catch{}
 const failure='تعذّر حفظ التغيير على الجهاز. يسري حتى إعادة تحميل الصفحة.';
 function settings(){
  return '<h3 class="sh">الرفيق الاستباقي</h3>'+options.map(([k,label])=>
   '<label class="tgl"><input type="checkbox" id="rfTip-'+k+'"'+(enabled[k]?' checked':'')+'> '+label+'</label>').join('')+
   '<fieldset id="rfRestOptions" style="border:0;margin:0;min-width:0;padding:6px 0"'+(enabled.break?'':' disabled')+'>'+
   '<label for="rfRestMinutes">اقترح الاستراحة بعد حركة لمدة</label><select class="in" id="rfRestMinutes">'+
   Array.from(intervals,([value,label])=>'<option value="'+value+'"'+(value===minutes?' selected':'')+'>'+label+' دقيقة'+(value==='90'?' (الافتراضي)':'')+'</option>').join('')+
   '</select><label class="tgl"><input type="checkbox" id="rfRestEarly"'+(early?' checked':'')+'> اقترح محطة أيضًا إذا بقيت ساعتان أو أكثر على الوصول</label></fieldset>'+
   '<p class="sub">تظهر الاقتراحات بصمت عند التوقف. يُحسب وقت الحركة أثناء التوجيه فقط. يبدأ العد من جديد بعد توقف متواصل ١٥ دقيقة أو إنهاء القيادة. تغيير المدة يحفظ وقت الحركة المحتسب.</p>'+
   '<p class="sub">عند التجاهل لن يتكرر الاقتراح على المسار نفسه، وتتوقف الاقتراحات لمدة ١٥ دقيقة أو حتى إنهاء القيادة. تنبيهات الطريق والصلاة مستقلة.</p>'+
   '<p class="sub" role="status" id="rfTipStatus"'+(unsaved.size?'':' hidden')+'>'+failure+'</p>'
 }
 function saveChoice(k,value){
  const msg=$('rfTipStatus');
  try{localStorage.setItem(prefix+k,value);unsaved.delete(k)}
  catch{unsaved.add(k)}
  if(msg){msg.textContent=failure;msg.hidden=!unsaved.size}
  last=null;hide()
 }
 function bind(){
  const group=$('rfRestOptions'),select=$('rfRestMinutes'),extra=$('rfRestEarly');
  if(group)group.disabled=!enabled.break;
  if(select){
   select.value=minutes;
   select.onchange=()=>{
    if(!enabled.break||!intervals.has(select.value)){select.value=minutes;return}
    minutes=select.value;saveChoice('minutes',minutes)
   }
  }
  if(extra){
   extra.checked=early;
   extra.onchange=()=>{
    if(!enabled.break){extra.checked=early;return}
    early=extra.checked;saveChoice('early',early?'1':'0')
   }
  }
  for(const [k] of options){
   const input=$('rfTip-'+k);
   if(!input)continue;
   input.checked=enabled[k];
   input.onchange=()=>{
    enabled[k]=input.checked;
    if(k==='break'){
     if(group)group.disabled=!input.checked;
     if(!input.checked)clearMotion()
    }
    saveChoice(k,enabled[k]?'1':'0')
   }
  }
 }
 // Count adjacent reliable fixes only. No coordinates or trip history are stored.
 const cap=120*60000,restAfter=15*60000;
 let movingMs=0,stoppedMs=0,previous=null;
 function interrupt(){previous=null;stoppedMs=0}
 function clearMotion(){movingMs=0;interrupt()}
 function end(){quietUntil=0;clearMotion();reset()}
 function measure(time,speed){
  if(!enabled.break||!drv.on){clearMotion();return}
  const dt=previous?time-previous.time:0;
  const moving=speed>=1.5,stopped=speed<=0.1;
  if(dt>0&&dt<10000&&previous.stopped&&stopped){
   stoppedMs+=dt;
   if(stoppedMs>=restAfter)movingMs=0
  }else stoppedMs=0;
  if(dt>0&&dt<10000&&previous.moving&&moving)movingMs=Math.min(cap,movingMs+dt);
  previous={time,moving,stopped}
 }
 let last=null,shown=null;
 const hide=()=>{const box=$('dvAdvice');if(box)box.hidden=true;shown=null};
 function reset(){interrupt();last=null;hide()}
 function accept(state,p,c,time,fix){
  const now=Date.now();
  if(
     !Number.isFinite(time)||time>now||now-time>=10000||!Number.isFinite(c.speed)||c.speed<0||
     !Number.isFinite(c.accuracy)||c.accuracy<=0||c.accuracy>25||document.hidden)return reset();
  if(fix?.off||fix?.weak)return reset();
  measure(time,c.speed);
  if(c.speed>0.1){last=null;hide();return}
  // The route tracker deliberately skips fixes less than two seconds apart.
  if(!fix)return;
  if(!Number.isFinite(fix.seconds)||fix.seconds<300)return reset();
  const same=last&&last.state===state&&time>=last.time&&time-last.time<10000&&hav(last.anchor,p)<=12;
  if(!same)hide();
  last={state,p,time,seconds:fix.seconds,since:same?last.since:time,anchor:same?last.anchor:p};
 }
 function pick(){
  const now=Date.now(),v=last;
  if(now<quietUntil||(!enabled.prayer&&!enabled.break)||!v||!drv.on||drv.mini||document.hidden||navigator.onLine===false||drv.over||drv.spd>0||
    drv.nc?.d<900||!$('dvTurn').hidden||v.state!==drv.guide||mode!=='car'||cur?.routes?.[cur.sel||0]!==v.state.route||
    now<v.time||now-v.time>=10000||v.time-v.since<5000||$('q').value.trim()||!$('res').hidden)return;
  const eta=v.time+v.seconds*1000;
  let prayer;
  try{if(enabled.prayer)prayer=prNext(v.p,now)}catch{}
  if(prayer?.n&&Number.isFinite(prayer.t)&&prayer.t>now&&prayer.t<=eta&&prayer.t-now<=1800000){
   return {key:'prayer:'+prayer.k,query:'مسجد على طريقي قبل الأذان',text:'أذان '+prayer.n+' خلال نحو '+Math.ceil((prayer.t-now)/60000)+' د · ابحث عن مسجد على الطريق'};
  }
  if(enabled.break&&movingMs>=Number(minutes)*60000)return {key:'break',query:'محطة وقود على طريقي',text:'نحو '+intervals.get(minutes)+' دقيقة أو أكثر من الحركة · ابحث عن محطة للاستراحة'};
  if(enabled.break&&early&&v.seconds>=7200&&stoppedMs<restAfter)return {key:'break',query:'محطة وقود على طريقي',text:'باقي ساعتان أو أكثر · ابحث عن محطة للتوقف'};
 }
 function paint(){
  const box=$('dvAdvice');if(!box)return;
  const tip=pick();
  if(!tip||last.state.dismissedTips?.has(tip.key))return hide();
  shown={...tip,state:last.state};
  const action=$('dvAdviceGo');
  if(action.textContent!==tip.text)action.textContent=tip.text;
  box.hidden=false;
 }
 function act(search){
  const tip=pick();
  if(!tip||!shown||shown.state!==last.state||tip.key!==shown.key)return hide();
  if(!search)quietUntil=Date.now()+900000;
  (last.state.dismissedTips??=new Set()).add(tip.key);
  hide();
  if(search){
   $('q').value=tip.query;
   $('dvMin').click();
   $('fSearch').requestSubmit()
  }
 }
 const go=$('dvAdviceGo'),skip=$('dvAdviceSkip');
 if(go&&skip){
  go.onclick=()=>act(true);skip.onclick=()=>act(false);
  document.addEventListener('visibilitychange',reset);
  window.addEventListener('pagehide',reset)
 }
 return {accept,paint,reset,settings,bind,end}
})();
function dvCardSync(){rfAdvice.paint();const e="undefined"!=typeof pts&&pts.length>1,t=$("dvCard");t&&(t.hidden=!e,t.textContent="🗺️ مسار",t.setAttribute("aria-pressed",drv.card?"true":"false"));const n=drv.on&&e&&drv.card&&"measure"===view,a=document.body.classList.contains("dvcard");document.body.classList.toggle("dvcard",n),n&&!a&&innerWidth<=700&&setTimeout(()=>{try{const e=$("card"),t=$("hint");e&&t&&(e.scrollTop+=t.getBoundingClientRect().top-e.getBoundingClientRect().top-90)}catch(e){}},250)}function cancelGuideRequest(e){e?.pending&&(clearTimeout(e.pending.timer),e.pending.controller.abort(),e.pending=null)}function resetGuide(){rfAdvice.reset();cancelGuideRequest(drv.guide),clearTimeout(drv.guide?.expiry),drv.guide=null,$("dvTurn").hidden=!0,$("dvGuide").hidden=!0}function guideDrive(e,t,n){const a="car"===mode&&cur.routes?.[cur.sel||0],i=$("dvGuide");if(!a?.dur||!a.dist||a.geo.length<2)return void(drv.guide&&resetGuide());drv.guide?.route!==a&&(resetGuide(),drv.guide={route:a,track:RafiqGuide.tracker(a,hav),next:RafiqTurns.nextFor(a)});const r=drv.guide,o=!1!==navigator.onLine,d=!!r.started&&o&&!r.pending&&2===pts.length,s=Date.now(),c=r.track(e,t.accuracy,n,s,d);rfAdvice.accept(r,e,t,n,c);if(c)if(i.hidden=!1,clearTimeout(r.expiry),$("dvTurn").hidden=!0,c.off&&o||cancelGuideRequest(r),c.weak)i.textContent="دقة الموقع منخفضة • التوجيه متوقف مؤقتًا";else{if(r.expiry=setTimeout(()=>{drv.guide===r&&(cancelGuideRequest(r),$("dvTurn").hidden=!0,i.textContent="بانتظار تحديث الموقع")},Math.max(0,1e4-Math.max(0,s-n))),!c.off){r.started=!0,i.textContent="متبقي "+fmtD(c.meters)+" · الوصول تقريبًا "+clock(s+1e3*c.seconds);const e=t.accuracy<=25&&r.next(c.meters,!drv.mute&&!globalThis.speechSynthesis?.speaking);return void(e?($("dvArrow").textContent=e.arrow,$("dvAction").textContent=e.label,$("dvStreet").textContent=e.street,$("dvThen").textContent=e.then,$("dvDistance").textContent=fmtD(e.d),$("dvTurn").hidden=!1,e.voice&&say(e.voice)):c.announce&&t.accuracy<=25&&say("اقتربت من وجهتك"))}i.textContent=r.started?2!==pts.length?"خارج المسار • المحطات محفوظة":o?r.pending?"جارٍ حساب الطريق":"بعيد عن المسار":"خارج المسار • بانتظار الاتصال":"اقترب من المسار لبدء التوجيه",c.retry&&refreshDriveRoute(r,e,i)}}async function refreshDriveRoute(e,t,n){const a=tok,i=[t.slice(),pts[1].slice()],r=e.pending={controller:new AbortController},o=()=>drv.on&&drv.guide===e&&e.pending===r&&a===tok&&"car"===mode&&cur.routes?.[cur.sel||0]===e.route&&2===pts.length&&pts[1].every((e,t)=>e===i[1][t]);r.timer=setTimeout(()=>{o()&&(n.textContent="انتهت مهلة الاتصال • احتفظنا بالمسار"),e.pending===r&&cancelGuideRequest(e)},12e3),n.textContent="جارٍ حساب الطريق",say("ابتعدت عن المسار، جارٍ حساب طريق جديد");try{let t=await ttRoutes(i,r.controller.signal);if(!o())return;if(t?.length||(t=await osrmCar(i,r.controller.signal)),!o())return;if(t=t?.filter(e=>Number.isFinite(e?.dist)&&e.dist>0&&Number.isFinite(e.dur)&&e.dur>0&&Array.isArray(e.geo)&&e.geo.length>1&&e.geo.every(e=>Array.isArray(e)&&2===e.length&&e.every(Number.isFinite)&&Math.abs(e[0])<=90&&Math.abs(e[1])<=180)),!t?.length)throw Error();clearTimeout(r.timer),e.pending=null,pts=i,cur={line:lineLen(pts),routes:t,sel:0},drv.routeCams=null,drawMarks(),S("sLine",fmtD(cur.line)),await selRoute(0,++tok)}catch{o()&&(n.textContent="تعذر تحديث الطريق • احتفظنا بالمسار")}finally{clearTimeout(r.timer),e.pending===r&&(e.pending=null)}}$("dvHup").onclick=()=>{drv.hup=!drv.hup,LS.set("rafiq.hup",drv.hup?"1":"0"),hupApply(),toast(drv.hup?"🧭 الخريطة تدور مع اتجاه سيرك":"⬆ الشمال فوق دائماً")},$("fDrive").onclick=()=>drv.on?stopDrive():startDrive(),drv.card="1"===LS.get("rafiq.dvcard","1"),$("dvCard").onclick=e=>{e.stopPropagation(),drv.card=!drv.card,LS.set("rafiq.dvcard",drv.card?"1":"0"),drv.card&&"measure"!==view&&pts.length>1&&setView("measure",!1),dvCardSync()},(function visiblePulse(draw,delay){
 let timer=null;
 function pause(){if(timer!==null)clearInterval(timer);timer=null}
 function sync(){
  if(document.hidden){pause();return}
  if(timer!==null)return;
  timer=setInterval(draw,delay);draw()
 }
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',pause);
 window.addEventListener('pageshow',sync);
 if(!document.hidden)timer=setInterval(draw,delay)
})(dvCardSync,1e3),$("dvMute").onclick=()=>{if(drv.mute=!drv.mute,LS.set("rafiq.mute",drv.mute?"1":"0"),drv.mute)try{speechSynthesis.cancel()}catch(e){}paint()},$("dvMe").onclick=()=>{drv.follow=0,myPos&&map.setView(myPos,16)},$("dvNight").onclick=()=>themeSet(drv.night?"day":"night"),$("dvAdd").onclick=()=>{if(!myPos)return toast("ما تحدد موقعك للحين");const e=$("dvAdd");if(!e.dataset.sure)return e.dataset.sure=1,e.textContent="اضغط مرة ثانية للتأكيد",void setTimeout(()=>{e.dataset.sure="",e.textContent="📷 أضف كاميرا هنا"},4e3);e.dataset.sure="",e.textContent="📷 أضف كاميرا هنا";const t={id:"m"+Date.now(),p:[+myPos[0].toFixed(6),+myPos[1].toFixed(6)],max:drv.limit||null,dir:drv.spd>8?Math.round(drv.head):null,mine:!0},n=myCams();n.push(t),LS.set("rafiq.mycams",JSON.stringify(n)),drv.cams.push(t),drv.warned[t.id]=3,drawCams(drv.cams),toast("أضفت الكاميرا، وبنبهك عندها المرة الجاية"),paint(),shareCam(t)};