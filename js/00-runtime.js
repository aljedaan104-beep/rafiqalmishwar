// Shared runtime policies: bounded request cache, request deadlines, adaptive scheduling.
const RafiqRuntime=(()=>{
  function createBatchCache({load,ttlMs=1800000,retryMs=60000,maxEntries=64,maxWeight=Infinity,weight=()=>1,batchSize=32,maxConcurrent=2,maxPending=256,now=Date.now}){
    const records=new Map(),pending=new Map(),queue=[];let total=0,running=0,scheduled=false,generation=0;
    function remove(k){const r=records.get(k);if(r){total-=r.weight;records.delete(k)}}
    function read(k){const r=records.get(k);if(!r)return undefined;if(now()>=r.until){remove(k);return undefined}records.delete(k);records.set(k,r);return r.value}
    function put(k,value){remove(k);let w=1;try{if(value!==null)w=Math.max(1,Number(weight(value))||1)}catch(_){return}
      if(w>maxWeight)return;records.set(k,{value,weight:w,until:now()+(value===null?retryMs:ttlMs)});total+=w;
      while(records.size>maxEntries||total>maxWeight)remove(records.keys().next().value)}
    function schedule(){if(scheduled)return;scheduled=true;Promise.resolve().then(()=>{scheduled=false;pump()})}
    function pump(){while(running<maxConcurrent&&queue.length){const jobs=queue.splice(0,batchSize),g=generation;running++;
      Promise.resolve().then(()=>g===generation?load(jobs.map(j=>j.key)):null).then(values=>Array.isArray(values)&&values.length===jobs.length?values:jobs.map(()=>null),()=>jobs.map(()=>null)).then(values=>{
        if(g!==generation)return;
        jobs.forEach((j,i)=>{if(pending.get(j.key)!==j)return;const v=values[i]??null;pending.delete(j.key);put(j.key,v);j.resolve(v)})
      }).finally(()=>{running--;schedule()})}}
    function one(key){const v=read(key);if(v!==undefined)return Promise.resolve(v);
      if(pending.has(key))return pending.get(key).promise;if(pending.size>=maxPending)return Promise.resolve(null);
      let resolve;const promise=new Promise(r=>resolve=r),job={key,promise,resolve};pending.set(key,job);queue.push(job);schedule();return promise}
    return Object.freeze({get:keys=>Promise.all(keys.map(one)),retryFailed(keys){for(const key of keys)if(records.get(key)?.value===null)remove(key)},peek:key=>read(key)??null,
      clear(){generation++;records.clear();total=0;queue.length=0;for(const j of pending.values())j.resolve(null);pending.clear()},
      stats:()=>({entries:records.size,weight:total,pending:pending.size,running})})
  }
  async function fetchJSON(url,{timeoutMs=12000,fetcher=fetch}={}){
    const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),timeoutMs);
    try{const r=await fetcher(url,{signal:ac.signal});return {status:r.status,data:r.ok?await r.json():null}}
    catch(_){return {status:0,data:null}}finally{clearTimeout(timer)}
  }
  // Share only simultaneous public weather GETs; never retain completed responses.
  function createWeatherFetcher(load=fetchJSON,maxPending=32){
    const pending=new Map();
    return async function(url){
      const key=String(url);
      if(pending.has(key))return structuredCopy(await pending.get(key));
      if(pending.size>=maxPending)return (await load(url)).data;
      const task=Promise.resolve().then(()=>load(url)).then(r=>r.data);
      pending.set(key,task);
      try{return structuredCopy(await task)}finally{if(pending.get(key)===task)pending.delete(key)}
    };
    function structuredCopy(value){return value==null?value:JSON.parse(JSON.stringify(value))}
  }
  function createTicker({period,draw,set=setTimeout,clear=clearTimeout}){
    let timer=null,current=null,version=0;
    function stop(){version++;if(timer!==null)clear(timer);timer=null;current=null}
    function sync(){const p=period();if(p===current&&timer!==null)return;stop();if(!(p>0))return;current=p;const v=version;
      const tick=()=>{timer=null;if(v!==version)return;if(period()!==p){sync();return}try{draw()}finally{if(v===version)timer=set(tick,p)}};
      timer=set(tick,0)}
    return Object.freeze({sync,stop})
  }
  return Object.freeze({createBatchCache,fetchJSON,createWeatherFetcher,createTicker})
})();
if(typeof module!=='undefined'&&module.exports)module.exports=RafiqRuntime;
