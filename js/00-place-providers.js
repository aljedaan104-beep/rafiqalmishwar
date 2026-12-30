// Providers return independent rows. Google UI Kit retains its own rendering.
(function(root){
 function normal(s){return String(s).normalize('NFKC').replace(/[\u064b-\u065fـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim().toLowerCase()}
 function valid(x){return x&&typeof x.n==='string'&&x.n.trim()&&Number.isFinite(x.lat)&&Number.isFinite(x.lng)&&Math.abs(x.lat)<=90&&Math.abs(x.lng)<=180}
 function create(){
  const providers=new Map();let active;
  function cancel(){active?.abort();active=null}
  function register(id,lookup){if(providers.has(id)||typeof lookup!=='function')throw Error('Invalid provider');providers.set(id,lookup)}
  async function search(id,input,ms=8000,onFailure){
   cancel();if(id==='osm'&&nearby(input?.q))return [];const controller=active=new AbortController(),signal=controller.signal;
   let timer,timedOut=false;
   try{
    const stop=new Promise(resolve=>{signal.addEventListener('abort',()=>resolve([]),{once:true});timer=setTimeout(()=>{timedOut=true;controller.abort()},ms)});
    const rows=await Promise.race([stop,providers.get(id)(input,signal)]);
    if(signal.aborted)return [];
    if(!Array.isArray(rows))throw Error();
    return rows.filter(valid).slice(0,10)
   }catch{if(!signal.aborted)onFailure?.();return []}finally{clearTimeout(timer);if(timedOut)onFailure?.();if(active===controller)active=null}
  }
  return {register,search,cancel}
 }
 function key(s){return normal(s).replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16)).replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
 function distance(a,b){
  const r=Math.PI/180;
  const h=Math.sin((a.lat-b.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lng-b.lng)*r/2)**2;
  return 12742000*Math.asin(Math.sqrt(Math.min(1,h)))
 }
 function tiles({lat,lng}){
  const a=Math.floor(lat*10),b=Math.floor(lng*10);
  const south=a+(lat*10-a<.5?-1:1),west=b+(lng*10-b<.5?-1:1);
  return [a,south].flatMap(i=>[b,west].map(j=>i+'_'+j))
 }
 // Allow one insertion, deletion, substitution or adjacent swap in a long word.
 function similar(a,b){
  if(a===b)return true;
  if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1||/\d/.test(a+b))return false;
  let i=0;while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
 }
 // Candidate aliases are search hints, never replacements for provider coordinates.
 const branchHints=[
  {name:'نفط',lat:24.82110,lng:46.77230,category:'محطة وقود',
   label:'الصحابة · المونسية · رقم 147 · فرع مرجّح، تحقّق من المدخل',
   brands:['نفط','ساسكو','ساسكو اكسبرس','ساسكو إكسبرس','naft','sasco','sasco xpress'],
   areas:['الصحابة','طريق الصحابة','شارع الصحابة','الصحابة المونسية','رقم 147 المونسية','الصحابة الرياض','الصحابة المونسية الرياض']}
 ];
 const aliases=new Map();
 for(const hint of branchHints)for(const brand of hint.brands)for(const area of hint.areas)
  for(const prefix of ['','محطة ','محطة وقود '])aliases.set(key(prefix+brand+' '+area),hint);
 function branchHint(q){return aliases.get(key(q))}
 const categoryNames={
  'صيدليه':/(?:^| )(?:ال)?(?:صيدليه|صيدليات|pharmacy|pharmacies)(?: |$)/,
  'مستشفي':/(?:^| )(?:ال)?(?:مستشفي|مستشفيات|hospital|hospitals)(?: |$)/,
  'مسجد':/(?:^| )(?:ال)?(?:مسجد|جامع|مصلي|mosque|masjid)(?: |$)/,
  'صراف الي':/(?:^| )(?:ال)?(?:صراف|صرافه اليه|atm)(?: |$)/
 };
 // Normalize only short place requests. Keep names and extra constraints intact.
 function placeWords(q){
  if(typeof q!=='string'||q.length>160||/[#/:=]/.test(q))return '';
  return key(q).replace(/^يا رفيق /,'').replace(/^(?:يا )?(?:العزيز|الغالي|حبيبي|الطيب) /,'').replace(/^(?:لو سمحت|تكفي|الله يعافيك) /,'')
   .replace(/^(?:وصلني|ودني|وديني|خذني|وجهني|روحني) (?:الي |ل )?/,'').replace(/^ل(?=اقرب )/,'')
   .replace(/ (?:لو سمحت|تكفي|الله يعافيك)$/,'')
   .replace(/^(?:وين فيه|وين في|وين القي|وين احصل|وين الاقي|وين|ابي|ابغي|ابغا|ودي|دلني علي|ابحث عن|دور لي علي|دور لي|دورلي|شف لي|شوف لي|طلع لي) /,'')
   .replace(/^اقرب لي /,'اقرب ');
 }
 function nearby(q){
  const m=placeWords(q).match(/^(اقرب )?(مسجد|جامع|صراف الي|صراف|صيدليه|كوفي|مقهي|محطه بنزين|محطه وقود|محطه|بقاله|مطعم|مخبز|مستشفي|فندق|مكتبه|قرطاسيه)( حولي| حولنا| قريب مني| قريبه مني| قريب من موقعي| قريبه من موقعي| جنبي| بجنبي| عندي| من موقعي| قريب| قريبه)?$/);
  if(m&&(m[1]||m[3]))return ({صراف:'صراف الي',كوفي:'مقهي',جامع:'مسجد',محطه:'محطه وقود','محطه بنزين':'محطه وقود',قرطاسيه:'مكتبه'})[m[2]]||m[2]
 }
 function branchTiles(c,q,origin=c){
  if(nearby(q))return tiles(origin);
  const list=tiles(c),hint=branchHint(q);
  if(hint&&distance(c,hint)<60000){
   const tile=Math.floor(hint.lat*10)+'_'+Math.floor(hint.lng*10);
   if(!list.includes(tile))list.push(tile)
  }
  return list
 }
 // Match explicit branch queries against whole phrases, never coordinates alone.
 function branchRequest(query){
  const match=/^(.+?) (فرع|حي|شارع|طريق) (.+)$/.exec(query);
  if(!match||match[1].length<3||match[1].split(' ').length>5)return null;
  const brand=match[1],area=match[3].replace(/^(?:حي|شارع|طريق|رقم) /,'');
  if(!area||area.split(' ').length>5)return null;
  const kind=match[2]==='فرع'?(match[3].match(/^(حي|شارع|طريق|رقم) /)?.[1]||''):match[2];
  return {brand,area,kind}
 }
 function phrase(s,q){return (' '+s+' ').includes(' '+q+' ')}
 function evidence(req,name,detail,remote){
  if(!phrase(name,req.brand)||/ (سابقا|سابق|القديم|مغلق)( |$)/.test(' '+name+' '+detail))return '';
  const area=req.area;
  if(/^\d+$/.test(area)&&(!req.kind||req.kind==='رقم'))return phrase(name,'فرع '+area)||phrase(name,'فرع رقم '+area)?'رقم الفرع مطابق للاسم':'';
  const markers=req.kind==='حي'?['حي','فرع']:req.kind?[req.kind]:['فرع','حي','شارع','طريق','معرض'];
  const rest=name.replace(req.brand,' ');
  if(markers.some(m=>phrase(rest,m+' '+area)))return 'مطابقة من اسم المنشأة';
  if(!remote||phrase(rest,'فرع'))return '';
  // An explicit district or street in the name overrides conflicting address text.
  if(markers.some(m=>phrase(rest,m)))return '';
  if(markers.some(m=>phrase(detail,m+' '+area)))return 'مطابقة من العنوان';
  return ''
 }
 function flagConflicts(rows){
  const groups=new Map();
  for(const x of rows){
   if(!x.branchLabel)continue;
   const siblings=groups.get(x.name)||[];
   siblings.push(x);groups.set(x.name,siblings)
  }
  for(const group of groups.values()){
   if(group.some(x=>group.some(y=>distance(y,x)>150)))
    for(const x of group)x.branchLabel='الاسم نفسه في مواقع متباعدة، راجع الموقع'
  }
 }
 function business(q){
  if(nearby(q))return true;
  if(!/[؟?#]/.test(q)&&branchHint(q))return true;
  const t=key(q).split(' ');
  if(t.length<2||t.length>10||/[؟?#]/.test(q))return false;
  if(!/[؟?#]/.test(q)&&branchRequest(t.join(' '))&&!t.some(w=>['وين','اين','متي','هل','كيف','اقرب','ابي','كم','ابحث','خذني','ودني','خطط','روح','اذهب','افتح','تفتح','يفتح','مفتوح','مفتوحه','الان','الي','عند','ممكن','تقدر','اقترح','اتصل','احجز','ودي','خذيني','دلني','وش','اعطني','افضل','ابغي','اريد','وديني','وصلني','احتاج','قريب','قريبه','حولي','عندي','بطريقي','في','علي','ما','من','منزل','مسار','طريقي'].includes(w)))return true;
  if(!['محطه','صيدليه','مطعم','مقهي','كوفي','مخبز','سوبرماركت','بقاله','فندق','مستشفي','مغسله','تموينات','مركز','عياده','محل'].includes(t[0]))return false;
  return !t.some(w=>['وين','كيف','متي','هل','اقرب','قريب','قريبه','عندي','حولي','تفتح','يفتح','مفتوح','مفتوحه','الان','كم','طريقي','بطريقي','احتاج','ابي','في'].includes(w))
 }
 const prepared=new WeakMap();
 function detailKey(row,cache){
  const raw=row.d||'';
  if(cache.has(raw))return cache.get(raw);
  const detail=key(raw);
  if(cache.size<256)cache.set(raw,detail);
  return detail
 }
 function terms(row,cache){
  const cached=prepared.get(row);
  if(!cached||cached.rawName!==row.n||cached.rawDetail!==row.d){
   const name=key(row.n),detail=detailKey(row,cache),combined=name+' '+detail;
   prepared.set(row,{rawName:row.n,rawDetail:row.d,name,detail,combined,words:combined.split(' ')})
  }
  return prepared.get(row)
 }
 function rank(q,rows,center,limit=12){
  const category=nearby(q),query=category||key(q),tokens=query.split(' ').filter(Boolean),hits=[];
  if(!query||limit<=0)return [];
  const hint=aliases.get(query),req=branchRequest(query);
  const categories=new Map();
  const numbers=tokens.filter(t=>/^\d+$/.test(t));
  for(const row of rows){
   if(!valid(row))continue;
   if(category){
     const detail=detailKey(row,categories);
     let matched=detail===category||(category==='مطعم'&&detail==='وجبات سريعه');
     if(category==='صراف الي'&&detail==='بنك او صراف')matched=true;
     if(!matched)continue;
     const name=key(row.n);
     const rule=categoryNames[category];
     if(rule&&!rule.test(name))continue;
     // Overture يجمع الكتب مع الألعاب والفيديو، فنشيل محلات الكمبيوتر والألعاب من «مكتبة»
     if(category==='مكتبه'&&/(?:^| )(?:كمبيوتر|الكمبيوتر|computer|computers|العاب|game|games|gaming|video|فيديو|music|موسيقي|playstation|بلايستيشن|سيديهات|cd|dvd)(?: |$)/.test(name))continue;
     if(category==='مستشفي'&&/(?:^| )(?:عياده|عيادات|مجمع|clinic|clinics|pharmacy|صيدليه|مختبر|مواقف|بوابه|parking|gate)(?: |$)/.test(name))continue;
     hits.push({...row,name,d:category==='صراف الي'?'صراف آلي':row.d,score:5,meters:distance(center,row),partial:false,fuzzy:false,branchLabel:rule?'تطابق الاسم والنشاط':'مطابقة النشاط'});
     continue
   }
   const {name,detail,combined,words}=terms(row,categories);
   if(hint&&row.shop&&!row.remote&&name===hint.name&&row.d===hint.category&&distance(hint,row)<15){
    hits.push({...row,name,branchLabel:hint.label,partial:false,fuzzy:false,score:4.5,meters:distance(center,row)});
    continue
   }
   if(!name||numbers.some(t=>!words.includes(t)))continue;
   // Recognize a missing branch marker only when the complete name still matches.
   if(!category&&(row.shop||row.remote)&&!req&&name!==query&&tokens.length>=2&&
      name.replace(/ (?:فرع (?:حي |شارع |طريق )?|حي |شارع |طريق )/,' ')===query&&
      !/(?:^| )(?:مغلق|سابقا|القديم|سابق)(?: |$)/.test(combined)){
    hits.push({...row,name,branchLabel:'مطابقة من اسم المنشأة',partial:false,fuzzy:false,score:4.8,meters:distance(center,row)});
    continue
   }
   if(req&&(row.shop||row.remote)){
    const label=evidence(req,name,detail,row.remote);
    if(label){
     hits.push({...row,name,branchLabel:label,partial:false,fuzzy:false,score:name===query?5:label==='مطابقة من العنوان'?4.6:4.8,meters:distance(center,row)});
     continue
    }
   }
   if(req&&name!==query&&(row.shop||row.remote)&&phrase(name,req.brand)){
    hits.push({...row,name,branchLabel:'',partial:true,fuzzy:false,score:-1,meters:distance(center,row)});
    continue
   }
   const score=!query?0:name===query?5:name.startsWith(query+' ')?4:name.includes(query)?3:
    tokens.every(t=>name.includes(t))?2:tokens.every(t=>combined.includes(t))?1:0;
   const partial=!score&&row.shop&&name.length>=3&&(' '+query+' ').includes(' '+name+' ')&&
     tokens.some(t=>t.length>=3&&detail.includes(t));
   let fuzzy=false;
   if(!score&&!partial&&!row.remote&&tokens.length&&tokens.length<=6){
     let errors=0;
     for(const t of tokens){
       if(combined.includes(t))continue;
       if(++errors>1||t.length<4||!words.some(w=>similar(t,w))){errors=2;break}
     }
     fuzzy=errors===1
   }
   if(!score&&!row.remote&&!partial&&!fuzzy)continue;
   hits.push({...row,name,branchLabel:'',partial,fuzzy,score:partial?-1:fuzzy?0.5:score,meters:distance(center,row)})
  }
  // المطابقة قبل القرب، والمسافة تفصل بين النتائج المتساوية
  const tier=x=>x.score>=1?5-x.score:x.fuzzy?5:x.partial?6:7;
  hits.sort((a,b)=>tier(a)-tier(b)||a.meters-b.meters);
  const out=[],groups=new Map();
  for(const x of hits){
   let group=groups.get(x.name);
   if(!group)groups.set(x.name,group=[]);
   if(group.some(y=>distance(x,y)<25&&
     !(x.shop&&y.shop&&x.d&&y.d&&key(x.d)!==key(y.d))))continue;
   group.push(x);out.push(x);
   if(out.length>=limit)break
  }
  if(!category)flagConflicts(out);
  return out
 }
 async function loadShopTiles(request,ms=10000,signal){
  let timer,stop;
  try{
   const timeout=new Promise(resolve=>{
    stop=()=>resolve(null);
    if(signal?.aborted)return stop();
    signal?.addEventListener('abort',stop,{once:true});
    timer=setTimeout(stop,ms)
   });
   const data=await Promise.race([request,timeout]);
   return signal?.aborted?null:data
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 }
 function freshFix(pos,acc,stamp,now=Date.now()){
  return Array.isArray(pos)&&Number.isFinite(pos[0])&&Math.abs(pos[0])<=90&&Number.isFinite(pos[1])&&Math.abs(pos[1])<=180
    &&(acc===undefined||(Number.isFinite(acc)&&acc>=0&&acc<=100))
    &&(stamp===undefined||(Number.isFinite(stamp)&&stamp>0&&stamp<=now&&now-stamp<=60000));
 }
 const api={placeWords,freshFix,loadShopTiles,nearby,branchTiles,business,key,similar,normal,valid,create,rank,tiles,distance};
 if(typeof module==='object'){module.exports=api;return}
 const registry=create();
 registry.register('osm',async({q,c},signal)=>{
  const url='https://nominatim.openstreetmap.org/search?format=json&limit=8&accept-language=ar&q='+encodeURIComponent(q)+'&viewbox='+[c.lng-2,c.lat+2,c.lng+2,c.lat-2].join(',');
  const response=await nomFetch(url,signal);
  if(!response.ok)throw Error();
  return (await response.json()).filter(x=>x&&x.lat!=null&&x.lon!=null&&String(x.lat).trim()&&String(x.lon).trim()).map(x=>{
   const [n,...parts]=String(x.display_name||'').split(/[،,]/).map(s=>s.trim());
   return {n,lat:+x.lat,lng:+x.lon,d:parts.slice(0,3).join('، ')}
  })
 });
 root.RafiqProviders=Object.freeze({...api,...registry});
})(globalThis);
