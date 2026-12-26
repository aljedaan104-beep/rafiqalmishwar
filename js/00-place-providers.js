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
 function rank(q,rows,center,limit=12){
  const query=key(q),tokens=query.split(' ').filter(Boolean),hits=[];
  for(const row of rows){
   if(!valid(row))continue;
   const name=key(row.n),detail=key(row.d||''),combined=name+' '+detail;
   const score=!query?0:name===query?5:name.startsWith(query+' ')?4:name.includes(query)?3:
    tokens.every(t=>name.includes(t))?2:tokens.every(t=>combined.includes(t))?1:0;
   const partial=!score&&row.shop&&name.length>=3&&tokens.includes(name)&&
     tokens.some(t=>t.length>=3&&detail.includes(t));
   if(!score&&!row.remote&&!partial)continue;
   hits.push({...row,name,partial,score:partial?-1:score,meters:distance(center,row)})
  }
  hits.sort((a,b)=>b.score-a.score||a.meters-b.meters);
  const out=[];
  for(const x of hits){
   if(!out.some(y=>y.name===x.name&&distance(x,y)<25))out.push(x);
   if(out.length>=limit)break
  }
  return out
 }
 const api={normal,valid,create,rank,tiles,distance};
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
