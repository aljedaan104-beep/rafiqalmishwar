// رفيق المشوار: الأجواء
// ===== الأجواء: توقع 7 أيام، اتفاق 3 نماذج على المطر، المطر حولك لحد 150 كم، الرياح، الغبار، الصلاة =====
let WXP=null,WXT=LS.get('rafiq.wxt','now');if(!['now','days','wind','rain'].includes(WXT))WXT='now';
const WXX={pending:'',failed:'',token:0};
const MDL=[['ecmwf_ifs025','الأوروبي'],['gfs_seamless','الأمريكي'],['icon_seamless','الألماني']];
const DIR8=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'],dir8=d=>DIR8[Math.round(((d%360)+360)%360/45)%8];
const dayName=t=>{const d=dayOf(t);return d===''?'اليوم':d===' (بكرة)'?'بكرة':new Date(t).toLocaleDateString('ar-SA-u-nu-latn',{weekday:'long'})};
function ajOff(ll,km,b){const r=Math.PI/180,R=6371,d=km/R,a1=ll[0]*r,o1=ll[1]*r,t=b*r,a2=Math.asin(Math.sin(a1)*Math.cos(d)+Math.cos(a1)*Math.sin(d)*Math.cos(t));
  return[+(a2/r).toFixed(3),+((o1+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(a1),Math.cos(d)-Math.sin(a1)*Math.sin(a2)))/r).toFixed(3)]}
const ajDaily=RafiqRuntime.createBatchCache({maxEntries:12,batchSize:1,maxConcurrent:1,load:async ([key])=>{
  const[la,lo]=key.split(',');const D=await wxJSON(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,wind_direction_10m_dominant&timeformat=unixtime&timezone=auto&forecast_days=7`);
  const day=D?.daily;return [day&&['time','weather_code','temperature_2m_max','temperature_2m_min','precipitation_sum','precipitation_probability_max','wind_gusts_10m_max'].every(k=>Array.isArray(day[k])&&day[k].length===day.time.length)&&day.time.length?day:null]
}});
const ajRainCache=RafiqRuntime.createBatchCache({maxEntries:12,batchSize:1,maxConcurrent:1,load:async ([key])=>{
  const[la,lo]=key.split(','),ll=[+la,+lo],ring=[];for(const km of[75,150])for(let b=0;b<360;b+=45)ring.push({km,b,p:ajOff(ll,km,b)});
  const[M,A]=await Promise.all([
    wxJSON(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&daily=precipitation_sum&models=${MDL.map(m=>m[0]).join(',')}&timeformat=unixtime&timezone=auto&forecast_days=7`),
    wxJSON(`https://api.open-meteo.com/v1/forecast?latitude=${ring.map(x=>x.p[0]).join(',')}&longitude=${ring.map(x=>x.p[1]).join(',')}&hourly=precipitation&timeformat=unixtime&forecast_hours=6`)]);
  const around=Array.isArray(A)&&A.length===ring.length?ring.map((x,i)=>({...x,mm:A[i]?.hourly?.precipitation?.reduce((s,v)=>s+(v||0),0)??null})):[];
  return [M?.daily||around.some(x=>x.mm!=null)?{mod:M?.daily||null,around}:null]
}});
function ajIdentity(){return WXT+'|'+wxKey(wxSpot()[0])}
function ajCurrent(){const k=wxKey(wxSpot()[0]),day=ajDaily.peek(k);if(!day)return null;if(WXT==='days')return{day};
  const rain=ajRainCache.peek(k);return rain?{day,...rain}:null}
function ajInvalidate(){ajDaily.clear();ajRainCache.clear();WXX.token++;WXX.pending='';WXX.failed=''}
async function ajLoad(){if(document.hidden||view!=='wx')return;const[ll]=wxSpot(),k=wxKey(ll),id=ajIdentity(),T=WXT;
  if(WXX.pending===id||WXX.failed===id&&Date.now()-WXX.failedAt<60000)return;
  if(T==='now'||T==='wind'){if(WXC.peek(k))return}else if(ajCurrent())return;
  const token=++WXX.token;WXX.pending=id;
  const result=T==='now'||T==='wind'?(await wxGet([ll]))[0]:T==='days'?(await ajDaily.get([k]))[0]:(await Promise.all([ajDaily.get([k]),ajRainCache.get([k])])).every(v=>v[0]);
  if(token!==WXX.token)return;WXX.pending='';if(!result){WXX.failed=id;WXX.failedAt=Date.now()}
  if(view==='wx'&&!document.hidden&&id===ajIdentity())render()
}
function ajDays(P){const d=P.day,n=d.time.length;let lo=99,hi=-99;for(let i=0;i<n;i++){lo=Math.min(lo,d.temperature_2m_min[i]);hi=Math.max(hi,d.temperature_2m_max[i])}const sp=Math.max(1,hi-lo);
  return`<div class="ajd">${d.time.map((t,i)=>{const c=d.weather_code[i],mn=d.temperature_2m_min[i],mx=d.temperature_2m_max[i],pp=d.precipitation_probability_max[i]||0,mm=d.precipitation_sum[i]||0,g=d.wind_gusts_10m_max[i]||0,hail=c===96||c===99;
    const ic=c>=95?'⛈️':(c>=51&&c<=67)||(c>=80&&c<=82)?'🌧️':g>=50?'💨':c<=1?'☀️':c<=2?'🌤️':'☁️';
    return`<div class="ajr"><b>${dayName(t*1000)}</b><i>${ic}</i><span class="ajt"><small>${Math.round(mn)}°</small><em><u style="right:${(mn-lo)/sp*100}%;left:${100-(mx-lo)/sp*100}%"></u></em><small>${Math.round(mx)}°</small></span>
      <span class="ajx">${pp>=20||mm>=.5?`<span class="${pp>=50?'hot':''}">💧${pp}%${mm>=.5?' · '+mm.toFixed(mm<10?1:0)+' ملم':''}</span>`:''}${g>=40?`<span>💨 ${Math.round(g)}</span>`:''}${hail?'<span class="hot">🧊 برد</span>':''}</span></div>`}).join('')}</div>
    <p class="sub">🧊 البرد يطلع إذا النموذج توقع عاصفة رعدية مع برد. 💨 أقوى هبة رياح باليوم (كم/س).</p>`}
function ajRain(P){const M=P.mod,d=P.day,ar=P.around.filter(x=>x.mm!=null),wet=ar.filter(x=>x.mm>=.3).sort((a,b)=>a.km-b.km||b.mm-a.mm);
  const near=ar.length?(wet.length?`<div class="ajbox hot">🌧️ فيه مطر متوقع خلال 6 ساعات على بعد <b>${wet[0].km} كم</b> جهة <b>${dir8(wet[0].b)}</b>${wet.length>1?' ('+wet.length+' مواقع حولك)':''}</div>`:ar.length===16?'<div class="ajbox">☀️ ما فيه مطر متوقع حولك لحد 150 كم خلال 6 ساعات</div>':'<div class="ajbox">⚠️ توقع المطر حولك غير مكتمل</div>'):'';
  let rows='';if(M){rows=d.time.map((t,i)=>{const v=MDL.map(([k])=>{const a=M['precipitation_sum_'+k];return a?a[i]:null}),ok=v.filter(x=>x!=null),y=ok.filter(x=>x>=1).length;
      if(!ok.length)return'';const lab=y===ok.length&&y?['متفقين على مطر','agree']:y>=2?['أغلبها تتوقع مطر','most']:y===1?['نموذج واحد بس','one']:['ما فيه مطر','none'];
      return`<div class="ajr"><b>${dayName(t*1000)}</b><span class="ajm">${v.map((x,j)=>`<i class="${x!=null&&x>=1?'w':''}" title="${MDL[j][1]}">${x==null?'–':x>=1?'💧':'·'}</i>`).join('')}</span><span class="ajl ${lab[1]}">${lab[0]}${y?' · حتى '+Math.round(Math.max(...ok))+' ملم':''}</span></div>`}).join('')}
  return`${near}<h3 class="sh">متى المطر؟ ٣ نماذج عالمية</h3>${rows?`<div class="ajd">${rows}</div><p class="sub">💧 كل قطرة نموذج يتوقع ملم أو أكثر (الأوروبي، الأمريكي، الألماني). كل ما اتفقت أكثر، كان التوقع أوثق.</p>`:'<div class="empty">ما قدرت أجيب مقارنة النماذج</div>'}
    <p class="sub">«المطر حولك» محسوب من نماذج التوقع على 16 نقطة حولك، مو من رادار.</p>`}
const windArr=(d,z)=>`<svg viewBox="0 0 24 24" width="${z}" height="${z}" aria-hidden="true" style="transform:rotate(${(d+180)%360}deg)"><path d="M12 2l6.5 19L12 16.5 5.5 21z" fill="currentColor"/></svg>`;
function ajWind(){const[ll]=wxSpot(),w=WXC.peek(wxKey(ll));if(!w)return'<div class="empty">تعذّر تحميل الرياح أو لم تصل بعد؛ جرّب التحديث ↻</div>';const now=Date.now(),x=wxAt(w,now);if(!x)return'';
  const hs=[];for(let k=0;k<24;k+=2){const y=wxAt(w,now+k*3600000);if(y)hs.push(y)}const d=x.dir!=null?x.dir:0;
  return`<div class="ajwind"><div class="ajrose"><span>ش</span>${windArr(d,40)}</div><div><b>${wsp(x.wind)}</b><small>من ${x.dir!=null?dir8(d)+' ('+Math.round(d)+'°)':'—'}</small><small>هبات ${wsp(x.gust)}</small></div></div>
    <div class="wxh">${hs.map(y=>`<div><small>${hr(y.t)}</small><i>${windArr(y.dir||0,18)}</i><b>${seaUnits()?Math.round(y.wind/1.852):Math.round(y.wind)}</b><em class="${y.gust>=45?'hot':''}">${seaUnits()?Math.round(y.gust/1.852):Math.round(y.gust)}</em></div>`).join('')}</div>
    <p class="sub">السهم يأشر للجهة اللي رايحة لها الريح. الرقم السفلي هبات الرياح، والأحمر فوق 45 كم/س (تثير الغبار وتتعب الخيمة).${seaUnits()?' الأرقام بالعقدة لأن الخريطة البحرية شغّالة.':''}</p>`}
function ajDust(){const[ll]=wxSpot(),w=WXC.peek(wxKey(ll));if(!w||!w.dust)return'';const now=Date.now(),x=wxAt(w,now);if(!x)return'';let mx=0,at=0;for(let k=1;k<=24;k++){const y=wxAt(w,now+k*3600000);if(y&&y.dust>mx){mx=y.dust;at=y.t}}
  const lv=v=>v>=700?['عالي','hot']:v>=250?['متوسط','mid']:['خفيف',''];const a=lv(x.dust),b=lv(mx);
  return`<div class="ajbox ${a[1]}">🌪️ الغبار الحين: <b>${Math.round(x.dust)}</b> ميكروغرام/م³ (${a[0]})${mx>x.dust*1.3&&b[1]?` · يزيد لـ ${Math.round(mx)} الساعة ${hr(at)}`:''}</div>`}
function wxOpen(){if(isMob())return setView('wx',true);card.classList.add('open');setTimeout(()=>{const b=$('wxBox');b&&b.scrollIntoView({behavior:'smooth',block:'center'})},60)}
// ---- الطقس والصلاة على امتداد الطريق (بطاقة المشوار) ----
function jStops(r){const st=jc.stations;if(!st)return null;return[{n:st.a,f:0,s:'a',p:pts[0]},...st.list,{n:st.b,f:1,s:'b',p:pts[pts.length-1]}]}
async function jWx(my){const s=jStops(jRoute());if(!s)return;const ws=await wxGet(s.map(x=>x.p));if(my!==jc.tok)return;jc.wx=ws;jPaint()}
function jRoad(r,t0,D){const s=jStops(r);if(!s)return null;const at=s.map((x,i)=>({...x,t:t0+D*1000*x.f,w:jc.wx?wxAt(jc.wx[i],t0+D*1000*x.f):null}));
  const warn=[],has=at.some(x=>x.w),pick=(f,k)=>at.filter(x=>x.w&&f(x.w)).sort((a,b)=>k(b.w)-k(a.w))[0];
  let z=pick(w=>w.pp>=40||w.pr>=1,w=>w.pp+w.pr*10);if(z)warn.push(['rain',`🌧️ احتمال ${wxTx(z.w).includes('مطر')||z.w.code>=95?wxTx(z.w):'أمطار'} ${z.w.pp}% قرب ${z.n} وقت مرورك الساعة ${clock(z.t)}. خفف السرعة وابعد عن مجاري الأودية والسيول.`]);
  z=pick(wxDusty,w=>w.dust+w.gust);if(z)warn.push(['dust',`🌪️ ${wxStorm(z.w)?'عاصفة ترابية':'غبار ورؤية أقل'} متوقعة قرب ${z.n} الساعة ${clock(z.t)}. شغّل الأنوار وخلّ مسافة كافية.`]);
  else{z=pick(w=>w.gust>=55,w=>w.gust);if(z)warn.push(['wind',`💨 رياح قوية تصل ${Math.round(z.w.gust)} كم/س قرب ${z.n}. انتبه للمقطورات والسيارات العالية.`])}
  z=pick(w=>(w.code===45||w.code===48)||(w.vis!=null&&w.vis<1000),w=>-(w.vis||0));if(z)warn.push(['fog',`🌫️ ضباب محتمل قرب ${z.n} الساعة ${clock(z.t)}. لا تستخدم الإضاءة العالية.`]);
  z=pick(w=>w.tmp>=45,w=>w.tmp);if(z)warn.push(['heat',`🌡️ حرارة ${Math.round(z.w.tmp)}° قرب ${z.n}. تأكد من ضغط الإطارات والماء والمكيف.`]);
  z=pick(w=>w.tmp<=3,w=>-w.tmp);if(z)warn.push(['cold',`🥶 برودة شديدة ${Math.round(z.w.tmp)}° قرب ${z.n}. انتبه للانزلاق فجراً.`]);
  const nite=at.find(x=>isDark(x.p,x.t));if(nite&&D>1800)warn.push(['night',nite.s==='a'?`🌙 طلعتك بالليل. ارتح زين قبل وانتبه للإبل السائبة.`:`🌙 بيدخل عليك الليل قرب ${nite.n} (المغرب الساعة ${clock(prayers(nite.p[0],nite.p[1],nite.t).maghrib)}). انتبه للإبل السائبة على الطرق البرية.`]);
  const pr=[];for(let i=0;i<at.length-1;i++){const a=at[i],b=at[i+1];
    for(const day of[a.t,a.t+864e5]){const P=prayers(a.p[0],a.p[1],day);for(const k in PRN){const t=P[k];if(t>=a.t&&t<b.t&&!pr.some(x=>Math.abs(x.t-t)<3600000&&x.k===k)){const near=t-a.t<b.t-t?a:b;pr.push({k,t,n:near.n,at:near.s==='a'?'بعد طلعتك من':near.s==='b'?'قرب وصولك':'قرب'})}}}}
  pr.sort((x,y)=>x.t-y.t);return{at,warn,pr,has}}
function jRoute(){return mode==='car'&&cur.routes?cur.routes[cur.sel||0]:null}
async function jStations(r,my){// مدن على امتداد الطريق، كل ~60 كم
  const n=Math.max(4,Math.min(12,Math.round(r.dist/60000))),fr=[];for(let i=1;i<n;i++)fr.push(i/n);
  const ps=alongPts(r.geo,fr),a=await townAt(pts[0]),b=await townAt(pts[pts.length-1]),out=[];
  for(let i=0;i<ps.length;i++){const nm=await townAt(ps[i]);if(my!==jc.tok)return null;if(nm&&nm!==a&&nm!==b&&!out.some(x=>x.n===nm))out.push({n:nm,f:fr[i],p:ps[i]})}
  return{a:a||endName('a')||'البداية',b:b||endName('b')||'الوجهة',list:out}}
function jDur(r){return jc.dep?(r.free||r.dur):r.dur}// للانطلاق لاحقاً نحسب بدون زحمة الحين
function jHtml(){const r=jRoute();if(!r)return'';const t0=jc.dep||Date.now(),D=jDur(r),arr=t0+D*1000,st=jc.stations;
  const lit=r.dist/100000*jc.cons,cost=lit*FUEL[jc.fuel],per=cost/jc.ppl,lv=r.live&&!jc.dep?trfLevel(r):null;
  const rests=[];if(D>9000&&st){for(let k=1;k*7200<D-1800;k++){const f=k*7200/D;let best=null;st.list.forEach(x=>{if(!best||Math.abs(x.f-f)<Math.abs(best.f-f))best=x});rests.push(best&&Math.abs(best.f-f)<.12?best.n:Math.round(r.dist*f/1000)+' كم')}}
  const stops=st?jStops(r):null,rd=st?jRoad(r,t0,D):null;
  return`<div class="jhero">
      <div class="jsky"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="jft"><span>${esc(stops?stops[0].n:endName('a'))}</span><svg viewBox="0 0 60 12"><path d="M2 6h52M48 1l6 5-6 5"/></svg><span>${esc(stops?stops[stops.length-1].n:endName('b'))}</span></div>
      <div class="jeta"><small>${jc.dep?'لو طلعت الساعة '+clock(t0)+dayOf(t0):'لو طلعت الحين'} توصل الساعة</small><b>${clock(arr)}</b><em>${dayOf(arr)}</em></div>
      <div class="jmeta"><span>${fmtT(D)}</span><span>${fmtD(r.dist)}</span>${lv?`<span><i class="td ${lv.c}"></i> ${lv.t}</span>`:jc.dep?'<span>تقدير بدون زحمة</span>':''}</div>
    </div>
    <div class="jdep" role="group" aria-label="وقت الانطلاق"><span>متى بتطلع؟</span>
      ${[['0','الحين'],['3600000','بعد ساعة'],['fajr','الفجر'],['custom','وقت آخر']].map(([v,l])=>`<button data-d="${v}" class="${(v==='0'&&!jc.dep)||(v==='custom'&&jc.dep)?'on':''}">${l}</button>`).join('')}
      <input type="time" id="jTime" ${jc.dep?'':'hidden'} value="${jc.dep?new Date(jc.dep).toTimeString().slice(0,5):''}"></div>
    <div class="jsec"><h4>محطات الطريق</h4>${stops?`<ol class="jline">${stops.map(x=>{const t=t0+D*1000*x.f,rest=rests.includes(x.n);
        const w=rd&&rd.at[stops.indexOf(x)].w;return`<li class="${x.s||''}${rest?' rest':''}"><i></i><div><b>${esc(x.n)}</b>${rest?'<em>☕ استراحة مقترحة</em>':''}<small>${x.f?Math.round(r.dist*x.f/1000)+' كم · ':''}${clock(t)}</small></div>${w?`<span class="wxc${w.pp>=40?' wet':''}" title="${esc(wxTx(w))}">${wxIc(w)} ${Math.round(w.tmp)}°${w.pp>=20?`<small>💧${w.pp}%</small>`:''}</span>`:''}</li>`}).join('')}<span class="jcar" aria-hidden="true">🚙</span></ol>
        ${rests.some(x=>/ كم$/.test(x))?`<p class="jnote">☕ خذ استراحة تقريباً عند الكيلو ${rests.filter(x=>/ كم$/.test(x)).map(x=>x.replace(' كم','')).join(' ثم ')}</p>`:''}`:'<p class="jnote">جاري تجهيز المحطات…</p>'}</div>
    ${rd?`<div class="jsec"><h4>الطقس والصلاة على الطريق</h4>
      ${rd.has?(rd.warn.length?`<ul class="jwarn">${rd.warn.map(([k,t])=>`<li class="${k}">${esc(t)}</li>`).join('')}</ul>`:'<p class="jok">✅ الجو على طول الطريق مناسب للسفر، لا أمطار ولا غبار متوقع وقت مرورك.</p>'):(jc.wx?'<p class="jnote">توقعات الطقس متاحة لأربعة أيام قدام فقط.</p>':'<p class="jnote">جاري جلب توقعات الطقس…</p>')}
      ${rd.pr.length?`<ul class="jpr">${rd.pr.map(p=>`<li><b>🕌 ${PRN[p.k]}</b><span>${clock(p.t)}</span><small>${p.at} ${esc(p.n)}</small></li>`).join('')}</ul>`:'<p class="jnote">🕌 ما يدخل وقت صلاة خلال المشوار.</p>'}
      <p class="jnote">أوقات الصلاة تقريبية بتقويم أم القرى، والطقس من Open-Meteo ويتحدث كل نص ساعة.</p></div>`:''}
    <div class="jsec"><h4>تكلفة الوقود</h4>
      <div class="jfuel"><div class="seg">${['91','95'].map(f=>`<button data-f="${f}" aria-pressed="${jc.fuel===f}">بنزين ${f}</button>`).join('')}</div>
        <label>استهلاك سيارتك <b id="jConsV">${jc.cons}</b> لتر/100 كم<input type="range" id="jCons" min="5" max="20" step="0.5" value="${jc.cons}"></label></div>
      <div class="jcost"><div><b>${Math.round(lit)}</b><small>لتر تقريباً</small></div><div class="big"><b>${cost.toFixed(0)}</b><small>ريال ذهاب</small></div><div><b>${(cost*2).toFixed(0)}</b><small>ريال ذهاب وعودة</small></div></div>
      <div class="jppl"><span>كم شخص معك؟</span><button data-p="-1">−</button><b>${jc.ppl}</b><button data-p="1">+</button><span class="per">${jc.ppl>1?'نصيب الشخص '+per.toFixed(0)+' ريال':''}</span></div>
      <p class="jnote">بأسعار أرامكو الحالية: 91 بـ 2.18 ريال و95 بـ 2.33 ريال للتر.</p></div>
    <div class="jact"><button class="btn pri" id="jPlay">▶ شاهد المشوار</button><button class="btn" id="jShare">مشاركة</button><button class="btn" id="jWa">واتساب</button></div>`}
function jText(){const r=jRoute(),st=jc.stations,t0=jc.dep||Date.now(),D=jDur(r);const via=st&&st.list.length?'\nعبر: '+st.list.map(x=>x.n).join(' ← '):'';
  return`🚙 مشوار ${st?st.a:endName('a')} ← ${st?st.b:endName('b')}\nالمسافة: ${fmtD(r.dist)} · المدة: ${fmtT(D)}\nالانطلاق: ${clock(t0)}${dayOf(t0)} · الوصول: ${clock(t0+D*1000)}${dayOf(t0+D*1000)}${via}\nالوقود تقريباً: ${(r.dist/100000*jc.cons*FUEL[jc.fuel]).toFixed(0)} ريال (بنزين ${jc.fuel})${(()=>{const rd=st&&jRoad(r,t0,D);if(!rd)return'';return(rd.has?'\n'+(rd.warn.length?rd.warn.map(w=>w[1]).join('\n'):'✅ الجو مناسب على طول الطريق'):'')+(rd.pr.length?'\n'+rd.pr.map(p=>'🕌 '+PRN[p.k]+' '+clock(p.t)+' '+p.at+' '+p.n).join('\n'):'')})()}\n\nالمسار في خرائط Google:\n${gmapsDrive()}`}
function jPaint(){const el=$('jcIn');if(!el)return;el.innerHTML=jHtml();jBind()}
function jBind(){const el=$('jcIn');
  el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const v=b.dataset.d;
    if(v==='custom'){const t=new Date(Date.now()+7200000);t.setMinutes(0,0,0);jc.dep=+t}
    else if(v==='fajr'){const t=new Date();t.setHours(5,0,0,0);if(+t<Date.now())t.setDate(t.getDate()+1);jc.dep=+t}
    else jc.dep=v==='0'?0:Date.now()+(+v);jPaint();if(v==='custom'){const i=$('jTime');i&&i.focus()}});
  const ti=$('jTime');if(ti)ti.onchange=()=>{const[h,m]=ti.value.split(':').map(Number);if(isNaN(h))return;const t=new Date();t.setHours(h,m,0,0);if(+t<Date.now()-60000)t.setDate(t.getDate()+1);jc.dep=+t;jPaint()};
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{jc.fuel=b.dataset.f;LS.set('rafiq.fuel',jc.fuel);jPaint()});
  const c=$('jCons');if(c){c.oninput=()=>{jc.cons=+c.value;$('jConsV').textContent=jc.cons};c.onchange=()=>{LS.set('rafiq.cons',String(jc.cons));jPaint()}}
  el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{jc.ppl=Math.max(1,Math.min(8,jc.ppl+(+b.dataset.p)));jPaint()});
  $('jPlay').onclick=()=>{jClose();playRoute()};$('jShare').onclick=()=>shareText('بطاقة المشوار',jText());$('jWa').onclick=()=>openWhatsApp(jText())}
async function jOpen(){const r=jRoute();if(!r)return toast('اختر نقطتين بالسيارة أول');const my=++jc.tok;jc.stations=null;jc.wx=null;
  $('jc').hidden=false;requestAnimationFrame(()=>$('jc').classList.add('on'));jPaint();
  const st=await jStations(r,my);if(my!==jc.tok||!st)return;jc.stations=st;jPaint();jWx(my)}
function jClose(){const e=$('jc');e.classList.remove('on');setTimeout(()=>e.hidden=true,260);jc.tok++}
$('jcX').onclick=jClose;$('jc').addEventListener('click',e=>{if(e.target.id==='jc')jClose()});
// ▶ سيارة صغيرة تمشي على المسار
let playing=null;
function playRoute(){const r=jRoute();if(!r||r.geo.length<2)return;if(playing)cancelAnimationFrame(playing.raf),playing.clean();
  const g=r.geo,c=[0];for(let i=1;i<g.length;i++)c.push(c[i-1]+hav(g[i-1],g[i]));const T=c[c.length-1];
  document.body.classList.add('playing');map.invalidateSize();map.fitBounds(L.latLngBounds(g).pad(.15));
  const trail=L.polyline([g[0]],{color:'#ffd166',weight:9,opacity:.95,lineCap:'round'}).addTo(map);
  const car=L.marker(g[0],{icon:L.divIcon({className:'',html:'<div class="pcar">🚙</div>',iconSize:[34,34],iconAnchor:[17,17]}),zIndexOffset:2000}).addTo(map);
  const ms=Math.min(9000,Math.max(4500,T/120)),t0=performance.now();let k=1;
  const clean=()=>{map.removeLayer(car);setTimeout(()=>{map.removeLayer(trail);document.body.classList.remove('playing')},1400)};
  const step=now=>{const f=Math.min(1,(now-t0)/ms),e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2,d=T*e;
    while(k<c.length-1&&c[k]<d)k++;const a=g[k-1],b=g[k],s=(d-c[k-1])/Math.max(1e-6,c[k]-c[k-1]),p=[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s];
    car.setLatLng(p);trail.setLatLngs(g.slice(0,k).concat([p]));
    if(f<1)playing.raf=requestAnimationFrame(step);else{playing=null;clean();toast('وصلت 🎉 '+fmtD(r.dist)+' في '+fmtT(r.dur))}};
  playing={raf:requestAnimationFrame(step),clean}}

// ---- إدخال «من / إلى» بالاسم (حي، شارع، معلم) ----
let ends={a:null,b:null},pendB=null,acTok=0,acT=null,revT={};
const same=(x,y)=>x&&y&&Math.abs(x[0]-y[0])<1e-6&&Math.abs(x[1]-y[1])<1e-6;
function endName(w){const p=w==='a'?pts[0]:pts.length>1?pts[pts.length-1]:(w==='b'&&pendB?pendB.ll:null);const e=w==='b'&&pts.length<2&&pendB?pendB:ends[w];
  if(!p)return'';return e&&same(e.ll,p)?e.n:'نقطة على الخريطة'}
// طلبات Nominatim بالدور (طلب كل ثانية)، لأن الخادم يرفض الطلبات المتزامنة
let nomQ=Promise.resolve(),nomLast=0;
function nomFetch(u,signal){const p=nomQ.then(async()=>{signal?.throwIfAborted?.();const w=1100-(Date.now()-nomLast);if(w>0)await new Promise(r=>setTimeout(r,w));signal?.throwIfAborted?.();nomLast=Date.now();return fetch(u,{signal})});nomQ=p.catch(()=>{});return p}
// مدن ومحافظات المملكة: جواب فوري ومضمون بدون إنترنت
const SA_CITIES=`الرياض|24.7136|46.6753;جدة|21.5433|39.1728;مكة المكرمة،مكة|21.4225|39.8262;المدينة المنورة،المدينة|24.4686|39.6142;الدمام|26.4207|50.0888;الخبر|26.2172|50.1971;الظهران|26.2361|50.0393;الأحساء،الاحسا،الهفوف|25.3833|49.5867;المبرز|25.4072|49.5903;الطائف|21.2703|40.4158;تبوك|28.3838|36.555;بريدة|26.326|43.975;عنيزة|26.084|43.994;الرس|25.8694|43.4973;البكيرية|26.144|43.659;المذنب|25.86|44.2222;حائل|27.5114|41.7208;أبها|18.2164|42.5053;خميس مشيط|18.3|42.7333;محايل عسير،محايل|18.544|42.052;النماص|19.12|42.13;بيشة|19.99|42.59;جازان،جيزان|16.8892|42.5511;صبيا|17.15|42.625;أبو عريش|16.969|42.833;صامطة|16.596|42.944;نجران|17.4924|44.1277;شرورة|17.485|47.11;الباحة|20.0129|41.4677;بلجرشي|19.859|41.559;سكاكا|29.9697|40.2064;دومة الجندل|29.811|39.869;القريات|31.332|37.343;عرعر|30.9753|41.0381;طريف|31.672|38.664;رفحاء|29.626|43.493;الجبيل|27.0174|49.6225;القطيف|26.5654|49.9964;رأس تنورة|26.643|50.159;النعيرية|27.47|48.488;الخفجي|28.439|48.491;حفر الباطن|28.4342|45.9636;ينبع|24.0895|38.0618;رابغ|22.7986|39.0349;القنفذة|19.1265|41.079;الليث|20.149|40.267;العلا|26.6085|37.9232;تيماء|27.629|38.544;الوجه|26.245|36.453;أملج|25.021|37.268;ضباء|27.351|35.69;الخرج|24.1556|47.312;الدرعية|24.734|46.576;المجمعة|25.905|45.3456;الزلفي|26.2994|44.8156;شقراء|25.2483|45.2516;الدوادمي|24.5075|44.3925;عفيف|23.907|42.917;القويعية|24.073|45.28;ثادق|25.29|45.872;حوطة بني تميم|23.517|46.838;الأفلاج،ليلى|22.285|46.727;السليل|20.463|45.577;وادي الدواسر|20.458|44.781;تربة|21.214|41.633;رنية|21.26|42.85;الهدا|21.36|40.28;الشفا|21.07|40.35;أحد رفيدة|18.208|42.844;سراة عبيدة|18.08|43.11;ظهران الجنوب|17.668|43.509;رجال ألمع|18.212|42.264;تنومة|19.123|42.163;القصيم|26.326|43.975;عسير|18.2164|42.5053;الشرقية،المنطقة الشرقية|26.4207|50.0888;الجوف|29.9697|40.2064;الحدود الشمالية|30.9753|41.0381`.split(';').map(x=>{const[n,a,b]=x.split('|');return{names:n.split('،'),lat:+a,lng:+b}});
function cityHit(q){const k=nrm(String(q).replace(/^(مدينه|مدينة|محافظه|محافظة|منطقه|منطقة)\s+/,''));const c=SA_CITIES.find(x=>x.names.some(n=>nrm(n)===k));return c?{lat:c.lat,lng:c.lng,n:c.names[0],bb:[[c.lat-.12,c.lng-.12],[c.lat+.12,c.lng+.12]],type:'city'}:null}
async function geoSearch(q){const c=map.getCenter();let out=[];{const h=cityHit(q);if(h)return[{n:h.n,ll:[h.lat,h.lng],d:'السعودية',k:0}]}
  // نرتّب: مدينة/محافظة/قرية ثم حي/شارع/معلم، والمناطق الإدارية الكبيرة (مثل «منطقة الرياض») آخر شي لأن مركزها في البر
  const pri=x=>{const t=x.type,cl=x.class,r=+x.place_rank||30;
    if(cl==='place'&&/^(city|town)$/.test(t))return 0;if(cl==='boundary'&&r>=12&&r<=16)return 1;if(cl==='place'&&/^(village|hamlet)$/.test(t))return 2;
    if(cl==='place'&&/^(suburb|neighbourhood|quarter|city_district)$/.test(t))return 1;if(cl==='boundary'&&r<12)return 9;if(cl==='place'&&/^(state|region|province|county)$/.test(t))return 9;return 3};
  try{const r=await nomFetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=10&accept-language=ar&countrycodes=sa&q=${encodeURIComponent(q)}&viewbox=${c.lng-1.5},${c.lat+1.5},${c.lng+1.5},${c.lat-1.5}`);
    if(r.ok){const j=await r.json();out=j.map((x,i)=>{const p=String(x.display_name).split(/[،,]/).map(s=>s.trim()).filter(Boolean);return{n:x.name||p[0],ll:[+x.lat,+x.lon],d:p.slice(1,3).join('، '),k:pri(x)*20+i}})
      .sort((a,b)=>a.k-b.k);const good=out.filter(x=>x.k<180);if(good.length)out=good}}catch(e){}
  if(!out.length&&TT_KEY){// احتياط: بحث TomTom
    try{const j=await(await fetch(`https://api.tomtom.com/search/2/search/${encodeURIComponent(q)}.json?key=${TT_KEY}&countrySet=SA&language=ar&limit=7&lat=${c.lat}&lon=${c.lng}`)).json();
      out=(j.results||[]).map(x=>{const a=x.address||{};return{n:(x.poi&&x.poi.name)||a.municipalitySubdivision||a.municipality||a.streetName||a.freeformAddress||q,ll:[x.position.lat,x.position.lon],d:[a.municipality,a.countrySubdivision].filter(Boolean).join('، ')}})}catch(e){}}
  return out.slice(0,7)}
async function revName(w,ll){clearTimeout(revT[w]);revT[w]=setTimeout(async()=>{try{
  const j=await(await nomFetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&accept-language=ar&lat=${ll[0]}&lon=${ll[1]}`)).json();const a=j.address||{};
  const n=[a.road,a.neighbourhood||a.suburb||a.quarter].filter(Boolean).join('، ')||String(j.display_name||'').split('،')[0];
  if(n){ends[w]={ll:ll.slice(),n};const el=$(w==='a'?'fromIn':'toIn');if(el&&document.activeElement!==el)el.value=n}}catch(e){}},700)}
function setEnd(w,ll,n){ll=[+ll[0],+ll[1]];ends[w]={ll,n};
  if(w==='a'){if(pts.length===0)pts=[ll];else pts[0]=ll;if(pendB&&pts.length===1){pts.push(pendB.ll);ends.b=pendB;pendB=null}}
  else{if(pts.length===0){if(myPos){pts=[myPos.slice(),ll];ends.a={ll:myPos.slice(),n:'موقعي'}}else{pendB={ll,n};toast('اختر نقطة البداية «من»');render();return}}
    else if(pts.length===1)pts.push(ll);else pts[pts.length-1]=ll}
  if(pts.length>1&&mode==='walk'&&lineLen(pts)>2500){mode='car';toast('المسافة طويلة، حسبتها بالسيارة')}
  update();render();if(pts.length>1)map.fitBounds(L.latLngBounds(pts).pad(.25));else map.setView(ll,14)}
function bindEnd(w){const inp=$(w==='a'?'fromIn':'toIn'),box=$(w==='a'?'fromRes':'toRes');if(!inp)return;
  const close=()=>{box.hidden=true;box.innerHTML=''};
  inp.oninput=()=>{clearTimeout(acT);const q=inp.value.trim();if(q.length<2)return close();
    acT=setTimeout(async()=>{const my=++acTok;box.hidden=false;box.innerHTML='<p>جاري البحث…</p>';let r=[];try{r=await geoSearch(q)}catch(e){}if(my!==acTok)return;
      box.innerHTML=r.length?r.map((x,i)=>`<button type="button" data-i="${i}">${esc(x.n)}<small>${esc(x.d)}</small></button>`).join(''):'<p>ما لقيت المكان. جرّب «حي الملز الرياض» مثلاً.</p>';
      box.querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=r[+b.dataset.i];close();inp.blur();setEnd(w,x.ll,x.n)})},450)};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=box.querySelector('button');if(b)b.click()}};
  inp.onblur=()=>setTimeout(close,250)}
function gmapsDrive(){const f=x=>x[0].toFixed(5)+','+x[1].toFixed(5);return'https://www.google.com/maps/dir/?api=1&origin='+f(pts[0])+'&destination='+f(pts[pts.length-1])+'&travelmode=driving'}
function saveDraft(){LS.set('rafiq.draft',JSON.stringify({n:mname,m:mode,p:pts.map(p=>[+p[0].toFixed(6),+p[1].toFixed(6)])}))}


// المد والجزر: أعلى وأدنى نقطة جاية من مستوى سطح البحر الساعي (يشمل المد، دقته محدودة قرب الساحل)
function seaTides(h){try{const T=h&&h.time,V=h&&h.sea_level_height_msl;if(!Array.isArray(T)||!Array.isArray(V)||T.length<5)return null;
  const now=Date.now()/1e3,out=[];for(let i=1;i<V.length-1&&out.length<2;i++){const a=V[i-1],b=V[i],c=V[i+1];if(a==null||b==null||c==null||T[i]<now)continue;
    if(b>a&&b>=c)out.push({t:T[i]*1e3,hi:1});else if(b<a&&b<=c)out.push({t:T[i]*1e3,hi:0})}
  const rng=Math.max(...V.filter(v=>v!=null))-Math.min(...V.filter(v=>v!=null));return rng>=.08?out:null}catch(_){return null}}
// ===== حالة البحر: الموج وحرارة الماء من Open-Meteo Marine. تطلع بس إذا المكان قريب من البحر (≤ 30 كم) =====
const SEAW={};
async function seaWx(ll){const el=$('wxSea');if(!el||!ll)return;const key=(+ll[0]).toFixed(2)+','+(+ll[1]).toFixed(2);
  let c=SEAW[key];
  if(!c||Date.now()-c.at>30*60e3){c=SEAW[key]={at:Date.now(),d:null};
    try{const j=await wxJSON(`https://marine-api.open-meteo.com/v1/marine?latitude=${ll[0].toFixed(3)}&longitude=${ll[1].toFixed(3)}&current=wave_height,wave_direction,wave_period,sea_surface_temperature&hourly=sea_level_height_msl&forecast_hours=30&timeformat=unixtime&cell_selection=sea&timezone=auto`);
      const x=j&&j.current;if(x&&x.wave_height!=null&&isFinite(j.latitude)&&hav(ll,[j.latitude,j.longitude])<=30000){c.d=x;c.tide=seaTides(j.hourly)}}catch(_){c.at=0}}
  const el2=$('wxSea');if(!el2)return;const x=c.d;if(!x){el2.hidden=true;return}
  const h=+x.wave_height,lv=h<.5?['هادئ','ok']:h<1.25?['موج خفيف','ok']:h<2?['موج متوسط: انتبه للقوارب الصغيرة','warn']:['موج عالي: ما يُنصح بالإبحار للقوارب الصغيرة','bad'];
  el2.innerHTML=`<h3 class="sh">🌊 حالة البحر</h3><div class="wxsea-r ${lv[1]}"><b>${lv[0]}</b>
    <span>ارتفاع الموج <b class="num">${h.toFixed(1)}</b> م${x.wave_period!=null?` · كل <b class="num">${Math.round(x.wave_period)}</b> ث`:''}${x.wave_direction!=null?` · جاي من ${dir8(x.wave_direction)}`:''}</span>
    ${x.sea_surface_temperature!=null?`<span>حرارة الماء <b class="num">${Math.round(x.sea_surface_temperature)}°</b></span>`:''}
    ${c.tide&&c.tide.length?`<span>المد والجزر (تقريبي): ${c.tide.map(t=>`${t.hi?'⬆ مد':'⬇ جزر'} <b class="num">${clock(t.t)}</b>${dayOf(t.t)}`).join(' · ')}</span>`:''}</div>
    <p class="src">حالة البحر من Open-Meteo Marine. توقعات تقريبية، تأكد من حرس الحدود والأرصاد قبل الإبحار.</p>`;el2.hidden=false}
