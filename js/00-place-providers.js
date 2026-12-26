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
 const api={normal,valid,create};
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
