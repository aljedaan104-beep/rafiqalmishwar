// Providers return independent rows. Google UI Kit retains its own rendering.
(function(root){
 function normal(s){return String(s).normalize('NFKC').replace(/[\u064b-\u065fـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim().toLowerCase()}
 function valid(x){return x&&typeof x.n==='string'&&x.n.trim()&&Number.isFinite(x.lat)&&Number.isFinite(x.lng)&&Math.abs(x.lat)<=90&&Math.abs(x.lng)<=180}
 function create(){
  const providers=new Map();let active;
  function cancel(){active?.abort();active=null}
  function register(id,lookup){if(providers.has(id)||typeof lookup!=='function')throw Error('Invalid provider');providers.set(id,lookup)}
  async function search(id,input,ms=8000){
   cancel();const controller=active=new AbortController(),signal=controller.signal;
   let timer;
   try{
    const stop=new Promise(resolve=>{signal.addEventListener('abort',()=>resolve([]),{once:true});timer=setTimeout(()=>controller.abort(),ms)});
    const rows=await Promise.race([stop,providers.get(id)(input,signal)]);
    return signal.aborted||!Array.isArray(rows)?[]:rows.filter(valid).slice(0,10)
   }catch{return []}finally{clearTimeout(timer);if(active===controller)active=null}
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
 function branchTiles(c,q){
  const list=tiles(c),hint=branchHint(q);
  if(hint&&distance(c,hint)<60000){
   const tile=Math.floor(hint.lat*10)+'_'+Math.floor(hint.lng*10);
   if(!list.includes(tile))list.push(tile)
  }
  return list
 }
 function business(q){
  if(!/[؟?#]/.test(q)&&branchHint(q))return true;
  const t=key(q).split(' ');
  if(t.length<2||t.length>7||/[؟?#]/.test(q))return false;
  if(!['محطه','صيدليه','مطعم','مقهي','كوفي','مخبز','سوبرماركت','بقاله','فندق','مستشفي','مغسله','تموينات','مركز','عياده','محل'].includes(t[0]))return false;
  return !t.some(w=>['وين','كيف','متي','هل','اقرب','قريب','قريبه','عندي','حولي','تفتح','يفتح','مفتوح','مفتوحه','الان','كم','طريقي','بطريقي','احتاج','ابي','في'].includes(w))
 }
 const prepared=new WeakMap();
 function terms(row){
  if(!prepared.has(row)){
   const name=key(row.n),detail=key(row.d||''),combined=name+' '+detail;
   prepared.set(row,{name,detail,combined,words:combined.split(' ')})
  }
  return prepared.get(row)
 }
 function rank(q,rows,center,limit=12){
  const query=key(q),tokens=query.split(' ').filter(Boolean),hits=[];
  if(!query||limit<=0)return [];
  const hint=aliases.get(query);
  const numbers=tokens.filter(t=>/^\d+$/.test(t));
  for(const row of rows){
   if(!valid(row))continue;
   const {name,detail,combined,words}=terms(row);
   if(hint&&row.shop&&!row.remote&&name===hint.name&&row.d===hint.category&&distance(hint,row)<15){
    hits.push({...row,name,branchLabel:hint.label,partial:false,fuzzy:false,score:4.5,meters:distance(center,row)});
    continue
   }
   if(!name||numbers.some(t=>!words.includes(t)))continue;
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
   hits.push({...row,name,partial,fuzzy,score:partial?-1:fuzzy?0.5:score,meters:distance(center,row)})
  }
  // المطابقة قبل القرب، والمسافة تفصل بين النتائج المتساوية
  const tier=x=>x.score>=1?5-x.score:x.fuzzy?5:x.partial?6:7;
  hits.sort((a,b)=>tier(a)-tier(b)||a.meters-b.meters);
  const out=[];
  for(const x of hits){
   if(!out.some(y=>y.name===x.name&&distance(x,y)<25&&
     !(x.shop&&y.shop&&x.d&&y.d&&x.d!==y.d)))out.push(x);
   if(out.length>=limit)break
  }
  return out
 }
 const api={branchTiles,business,key,similar,normal,valid,create,rank,tiles,distance};
 if(typeof module==='object'){module.exports=api;return}
 const registry=create();
 registry.register('osm',async({q,c},signal)=>{
  const url='https://nominatim.openstreetmap.org/search?format=json&limit=8&accept-language=ar&q='+encodeURIComponent(q)+'&viewbox='+[c.lng-2,c.lat+2,c.lng+2,c.lat-2].join(',');
  const response=await nomFetch(url,signal);
  if(!response.ok)return [];
  return (await response.json()).filter(x=>x&&x.lat!=null&&x.lon!=null&&String(x.lat).trim()&&String(x.lon).trim()).map(x=>{
   const [n,...parts]=String(x.display_name||'').split(/[،,]/).map(s=>s.trim());
   return {n,lat:+x.lat,lng:+x.lon,d:parts.slice(0,3).join('، ')}
  })
 });
 root.RafiqProviders=Object.freeze({...api,...registry});
})(globalThis);
