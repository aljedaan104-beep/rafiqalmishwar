// رفيق المشوار: حساب الطلعة — تقسيم المصاريف على الربع ومين يحوّل لمين
// يُحفظ في الجهاز فقط (rafiq.split). المبلغ يقبل عمليات مثل 120+35 أو 3×45.
(()=>{
'use strict';
if(typeof VIEWS!=='object'||VIEWS.split)return;
const KEY='rafiq.split';
const load=()=>{const s=LSj(KEY,null);const ok=s&&Array.isArray(s.p)&&Array.isArray(s.e);return ok?s:{p:[],e:[]}};
let S=load(),D={d:'',a:'',by:'',on:null},sure='',sureT=0;
const save=()=>{try{LS.set(KEY,JSON.stringify({p:S.p.slice(0,40),e:S.e.slice(0,300)}))}catch(_){}};
const num=s=>String(s||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/٫/g,'.').replace(/[×xX]/g,'*').replace(/÷/g,'/').replace(/,|٬|\s/g,'');
// حاسبة آمنة: أرقام و + - * / ( ) و %
function calc(src){
  const t=num(src);if(!t||!/^[0-9.+\-*/()%]+$/.test(t))return NaN;let i=0;
  const peek=()=>t[i],eat=c=>t[i]===c&&++i;
  function n(){const m=/^\d*\.?\d+|^\d+\./.exec(t.slice(i));if(!m)throw 0;i+=m[0].length;let v=parseFloat(m[0]);if(eat('%'))v/=100;return v}
  function f(){if(eat('-'))return -f();if(eat('+'))return f();if(eat('(')){const v=e();if(!eat(')'))throw 0;return eat('%')?v/100:v}return n()}
  function m(){let v=f();for(;;){if(eat('*'))v*=f();else if(eat('/')){const d=f();if(!d)throw 0;v/=d}else return v}}
  function e(){let v=m();for(;;){if(peek()==='+'){i++;const r=m();v+=r}else if(peek()==='-'){i++;v-=m()}else return v}}
  try{const v=e();return i===t.length&&isFinite(v)?Math.round(v*100)/100:NaN}catch(_){return NaN}
}
const fm=v=>{const r=Math.round(v*100)/100;return(Number.isInteger(r)?String(r):r.toFixed(2)).replace(/\B(?=(\d{3})+(?!\d))/g,',')};
const sar=v=>fm(v)+' ر.س';
function totals(){
  const T={};for(const p of S.p)T[p]={paid:0,share:0};let all=0;
  for(const x of S.e){const on=x.on.filter(p=>T[p]);if(!on.length||!T[x.by])continue;all+=x.a;T[x.by].paid+=x.a;const each=x.a/on.length;for(const p of on)T[p].share+=each}
  return{T,all}
}
function settle(T){
  const c=[],d=[];for(const p in T){const b=Math.round((T[p].paid-T[p].share)*100)/100;if(b>0.004)c.push([p,b]);else if(b<-0.004)d.push([p,-b])}
  c.sort((a,b)=>b[1]-a[1]);d.sort((a,b)=>b[1]-a[1]);const out=[];let i=0,j=0;
  while(i<d.length&&j<c.length){const v=Math.min(d[i][1],c[j][1]);if(v>=0.01)out.push([d[i][0],c[j][0],Math.round(v*100)/100]);d[i][1]-=v;c[j][1]-=v;if(d[i][1]<0.01)i++;if(c[j][1]<0.01)j++}
  return out
}
function summary(){
  const{T,all}=totals(),st=settle(T);
  const lines=['🧾 حساب الطلعة — رفيق المشوار','المجموع: '+sar(all)];
  for(const p of S.p)lines.push('• '+p+': دفع '+sar(T[p].paid)+' · نصيبه '+sar(T[p].share));
  lines.push(st.length?'التحويلات:':'ما على أحد شي ✅');for(const[a,b,v]of st)lines.push('• '+a+' يحوّل لـ '+b+' '+sar(v));
  return lines.join('\n')
}
const armed=k=>sure===k&&Date.now()<sureT;
const arm=k=>{sure=k;sureT=Date.now()+4000;setTimeout(()=>{if(sure===k&&Date.now()>=sureT&&view==='split'){sure='';render()}},4100)};
if(!document.getElementById('spCss')){const st=document.createElement('style');st.id='spCss';st.textContent=`
.sp h3{margin:4px 0 0;font:700 16px/1.3 "Readex Pro",Tajawal,sans-serif}
.sp .chips{display:flex;flex-wrap:wrap;gap:6px}
.sp .chip{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:4px 12px;border-radius:999px;border:1px solid var(--line);background:var(--chip);color:inherit;font:700 15px Tajawal,system-ui,sans-serif;cursor:pointer}
.sp .chip[aria-pressed=true]{background:#D4A64A;border-color:#D4A64A;color:#14203f}
.sp .chip .x{opacity:.6;font-size:17px;line-height:1}
.sp .row2{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
.sp select.in{appearance:auto}
.sp .ex{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--chip)}
.sp .ex small{display:block;color:var(--mut);font-size:13px}
.sp .ex b.amt{font-variant-numeric:tabular-nums;white-space:nowrap}
.sp .ex button{min-width:40px;min-height:40px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer;font-size:14px}
.sp .ex button.sure{background:#b3261e;color:#fff;border-color:#b3261e;padding:0 10px}
.sp .tot{display:grid;gap:6px;padding:12px 14px;border-radius:16px;background:var(--solid);border:1px solid #D4A64A}
.sp .tot .big{font:800 24px/1.2 "Readex Pro",Tajawal,sans-serif;font-variant-numeric:tabular-nums}
.sp table{width:100%;border-collapse:collapse;font-size:14.5px;font-variant-numeric:tabular-nums}
.sp td,.sp th{padding:6px 4px;border-bottom:1px solid var(--line);text-align:right}
.sp th{color:var(--mut);font-weight:700;font-size:13px}
.sp .pos{color:#1f8a4c;font-weight:700}.sp .neg{color:#b3261e;font-weight:700}
.sp .tr{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px dashed var(--line);font-weight:700}
.sp .prev{color:var(--mut);font-size:13px;min-height:18px}
.sp .acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
`;document.head.appendChild(st)}
VIEWS.split={
html(){
  const P=S.p;if(!P.includes(D.by))D.by=P[0]||'';const on=D.on?D.on.filter(p=>P.includes(p)):P.slice();
  const{T,all}=totals(),st=settle(T),v=calc(D.a);
  const crewNames=(typeof crew!=='undefined'&&Array.isArray(crew)?crew:[]).map(c=>String(c&&c.n||'').trim()).filter(n=>n&&!P.includes(n));
  const me=(typeof myName==='function'&&myName())||'';
  return`<div class="v sp">
  <div class="thead"><div class="ttl2">حساب الطلعة</div><button class="ib" id="spClose" aria-label="إغلاق">${ico('x')}</button></div>
  <p class="sub">سجّل وش دفع كل واحد، ورفيق يقسّم ويقولك مين يحوّل لمين.</p>
  <h3>الربع ${P.length?'('+P.length+')':''}</h3>
  ${P.length?`<div class="chips">${P.map(p=>`<button type="button" class="chip" data-rm="${esc(p)}" aria-label="${armed('p:'+p)?'تأكيد حذف '+esc(p):'حذف '+esc(p)}">${esc(p)}<span class="x" aria-hidden="true">${armed('p:'+p)?'متأكد؟':'×'}</span></button>`).join('')}</div>`:'<p class="fine">أضف أسماء اللي معك في الطلعة.</p>'}
  <div class="row2"><input class="in" id="spName" maxlength="24" placeholder="اسم واحد من الربع" autocomplete="off"><button class="btn" type="button" id="spAddP">أضف</button></div>
  ${(me&&!P.includes(me))||crewNames.length?`<div class="chips">${me&&!P.includes(me)?`<button type="button" class="chip" data-add="${esc(me)}">＋ ${esc(me)} (أنا)</button>`:''}${crewNames.slice(0,12).map(n=>`<button type="button" class="chip" data-add="${esc(n)}">＋ ${esc(n)}</button>`).join('')}</div>`:''}
  ${P.length?`<h3>مصروف جديد</h3>
  <input class="in" id="spD" maxlength="40" placeholder="وش هو؟ (حطب، بنزين، عشاء…)" value="${esc(D.d)}">
  <input class="in" id="spA" inputmode="decimal" maxlength="60" placeholder="المبلغ — تقدر تكتب 120+35 أو 3×45" value="${esc(D.a)}" autocomplete="off">
  <div class="prev" id="spPrev" aria-live="polite">${D.a&&!/^[\d٠-٩.]+$/.test(D.a.trim())?(isFinite(v)?'= '+sar(v):'العملية غير صحيحة'):''}</div>
  <label class="fine" for="spBy">مين دفع؟</label>
  <select class="in" id="spBy">${P.map(p=>`<option${p===D.by?' selected':''}>${esc(p)}</option>`).join('')}</select>
  <div class="fine">على مين؟ ${on.length===P.length?'(الكل)':'('+on.length+' من '+P.length+')'}</div>
  <div class="chips" id="spOn">${P.map(p=>`<button type="button" class="chip" data-on="${esc(p)}" aria-pressed="${on.includes(p)}">${esc(p)}</button>`).join('')}</div>
  <button class="btn pri big" type="button" id="spAddE">أضف المصروف</button>`:''}
  ${S.e.length?`<h3>المصاريف (${S.e.length})</h3>
  ${S.e.map((x,i)=>`<div class="ex"><div><b>${esc(x.d||'مصروف')}</b><small>دفعها ${esc(x.by)} · ${x.on.length===P.length&&P.every(p=>x.on.includes(p))?'على الكل':'على '+esc(x.on.join('، '))}</small></div><b class="amt">${sar(x.a)}</b><button type="button" data-del="${i}" class="${armed('e:'+i)?'sure':''}" aria-label="${armed('e:'+i)?'تأكيد الحذف':'حذف المصروف'}">${armed('e:'+i)?'متأكد؟':'🗑'}</button></div>`).join('')}
  <div class="tot"><div class="fine">المجموع</div><div class="big">${sar(all)}</div>
  <table><thead><tr><th>الاسم</th><th>دفع</th><th>نصيبه</th><th>الفرق</th></tr></thead><tbody>
  ${P.map(p=>{const b=T[p].paid-T[p].share;return`<tr><td>${esc(p)}</td><td>${fm(T[p].paid)}</td><td>${fm(T[p].share)}</td><td class="${b>0.004?'pos':b<-0.004?'neg':''}">${b>0.004?'+':''}${fm(b)}</td></tr>`}).join('')}
  </tbody></table></div>
  <h3>مين يحوّل لمين</h3>
  ${st.length?st.map(([a,b,v])=>`<div class="tr"><span>${esc(a)} يحوّل لـ ${esc(b)}</span><span>${sar(v)}</span></div>`).join(''):'<p class="fine">✅ الحساب متعادل، ما على أحد شي.</p>'}
  <div class="acts"><button class="btn" type="button" id="spShare">${ico('share')}شارك الحساب</button>
  <button class="btn${armed('all')?' pri':''}" type="button" id="spNew">${armed('all')?'متأكد؟ يمسح الكل':'طلعة جديدة'}</button></div>`:''}
  <p class="fine">الحساب محفوظ في جوالك فقط.</p></div>`},
bind(){
  const $=id=>document.getElementById(id);
  $('spClose').onclick=goBack;
  const keep=()=>{const d=$('spD'),a=$('spA'),b=$('spBy');if(d)D.d=d.value;if(a)D.a=a.value;if(b)D.by=b.value};
  const addP=n=>{n=String(n||'').replace(/\s+/g,' ').trim().slice(0,24);if(!n)return false;
    if(S.p.some(p=>p.toLowerCase()===n.toLowerCase())){toast('«'+n+'» موجود');return false}
    if(S.p.length>=40){toast('وصلت الحد: 40 شخص');return false}
    S.p.push(n);if(D.on)D.on.push(n);save();return true};
  const nm=$('spName');
  $('spAddP').onclick=()=>{keep();if(addP(nm.value)){render();$('spName')?.focus()}};
  nm.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('spAddP').click()}};
  document.querySelectorAll('.sp [data-add]').forEach(b=>b.onclick=()=>{keep();if(addP(b.dataset.add))render()});
  document.querySelectorAll('.sp [data-rm]').forEach(b=>b.onclick=()=>{keep();const p=b.dataset.rm;
    if(!armed('p:'+p)&&S.e.some(x=>x.by===p||x.on.includes(p))){arm('p:'+p);if(S.e.some(x=>x.by===p))toast('اضغط مرة ثانية: ينحذف «'+p+'» مع المصاريف اللي دفعها');return render()}
    sure='';S.p=S.p.filter(x=>x!==p);S.e=S.e.filter(x=>x.by!==p).map(x=>({...x,on:x.on.filter(y=>y!==p)})).filter(x=>x.on.length);
    if(D.on)D.on=D.on.filter(x=>x!==p);save();render()});
  const a=$('spA');
  if(a)a.oninput=()=>{const t=a.value.trim(),v=calc(t),pv=$('spPrev');D.a=a.value;if(pv)pv.textContent=t&&!/^[\d٠-٩.]+$/.test(t)?(isFinite(v)?'= '+sar(v):'العملية غير صحيحة'):''};
  if(a)a.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('spAddE').click()}};
  document.querySelectorAll('#spOn [data-on]').forEach(b=>b.onclick=()=>{keep();const p=b.dataset.on;let on=D.on?D.on.filter(x=>S.p.includes(x)):S.p.slice();
    on=on.includes(p)?on.filter(x=>x!==p):[...on,p];if(!on.length)return toast('لازم واحد على الأقل');D.on=on.length===S.p.length?null:on;render()});
  if($('spAddE'))$('spAddE').onclick=()=>{keep();const v=calc(D.a);
    if(!isFinite(v)||v<=0){toast('اكتب مبلغ صحيح');$('spA')?.focus();return}
    if(v>10000000)return toast('المبلغ كبير مرة');
    const on=D.on?D.on.filter(x=>S.p.includes(x)):S.p.slice();if(!on.length||!S.p.includes(D.by))return toast('اختر مين دفع وعلى مين');
    S.e.push({d:D.d.trim().slice(0,40),a:v,by:D.by,on,t:Date.now()});save();
    toast('أضفت '+sar(v)+(D.d.trim()?' · '+D.d.trim():''));D={d:'',a:'',by:D.by,on:D.on};render();$('spD')?.focus()};
  document.querySelectorAll('.sp [data-del]').forEach(b=>b.onclick=()=>{keep();const i=+b.dataset.del;
    if(!armed('e:'+i)){arm('e:'+i);return render()}sure='';S.e.splice(i,1);save();render()});
  if($('spShare'))$('spShare').onclick=async()=>{const t=summary();
    try{if(navigator.share){await navigator.share({text:t});return}}catch(e){if(e&&e.name==='AbortError')return}
    try{await navigator.clipboard.writeText(t);toast('نسخت الحساب، الصقه للربع')}catch(_){toast('ما قدرت أنسخ')}};
  if($('spNew'))$('spNew').onclick=()=>{keep();if(!armed('all')){arm('all');return render()}
    sure='';S={p:S.p.slice(),e:[]};D={d:'',a:'',by:D.by,on:null};save();toast('بدأنا حساب جديد بنفس الربع');render()};
}};
})();
