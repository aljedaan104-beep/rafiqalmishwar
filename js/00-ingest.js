// Rafiq: guest write client, telemetry queue and stable retry identifiers.
// No Supabase keys, privileged capabilities or direct database requests in the browser.
const AI_URL=RafiqConfig.workerUrl;
const RafiqIngest=(()=>{
  const K='rafiq.ingest.v1', LEGACY='rafiq.use', FEEDBACK='rafiq.feedback.pending', DAY=864e5;
  const validDev=v=>/^[a-z0-9]{12}$/.test(v||'');
  const uuid=()=>{if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const x=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');return x.slice(0,8)+'-'+x.slice(8,12)+'-'+x.slice(12,16)+'-'+x.slice(16,20)+'-'+x.slice(20)};
  const today=()=>new Date().toISOString().slice(0,10);
  const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(Date.parse(d+'T00:00:00Z')).toISOString().slice(0,10)===d;
  const fresh=d=>validDay(d)&&Date.parse(d+'T00:00:00Z')>=Math.floor(Date.now()/DAY)*DAY-2*DAY&&Date.parse(d+'T00:00:00Z')<=Math.floor(Date.now()/DAY)*DAY+DAY;
  const cleanCounters=c=>{const out=Object.create(null);if(!c||typeof c!=='object'||Array.isArray(c))return out;for(const [k,v] of Object.entries(c)){if(Object.keys(out).length>=80)break;if(/^[a-z0-9_]{1,40}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k)&&Number.isSafeInteger(v)&&v>0)out[k]=Math.min(v,100000)}return out};
  const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(_){return null}};
  const save=(k,v)=>{localStorage.setItem(k,JSON.stringify(v))};
  const remove=k=>{try{localStorage.removeItem(k)}catch(_){}};
  const getDev=()=>{try{return localStorage.getItem('rafiq.anon')||''}catch(_){return''}};
  function state(){
    let o=read(K);
    if(!o||typeof o!=='object'||!Array.isArray(o.pending)){
      const old=read(LEGACY);
      o={active:old&&fresh(old.d)?{day:old.d,c:cleanCounters(old.c)}:{day:today(),c:{}},pending:[],last:0};
      // Commit legacy migration before deleting the old counters.
      save(K,o);remove(LEGACY);
    }
    if(!o.active||!fresh(o.active.day))o.active={day:today(),c:{}};
    o.active.c=cleanCounters(o.active.c);
    o.pending=o.pending.filter(row=>row&&fresh(row.day)&&typeof row.request_id==='string'&&Object.keys(cleanCounters(row.c)).length).slice(-24);
    return o;
  }
  function seal(o){
    const c=cleanCounters(o.active.c);
    if(fresh(o.active.day)&&Object.keys(c).length){
      o.pending.push({request_id:uuid(),day:o.active.day,c});o.pending=o.pending.slice(-24);
    }
    o.active={day:today(),c:{}};
  }
  function record(name){
    if(!AI_URL)return;
    if(typeof name!=='string'||!/^[a-z0-9_]{1,40}$/.test(name)||['__proto__','constructor','prototype'].includes(name))return;
    try{
      const o=state();
      if(o.active.day!==today())seal(o);
      if(!Object.hasOwn(o.active.c,name)&&Object.keys(o.active.c).length>=80)seal(o);
      o.active.c[name]=Math.min(100000,(o.active.c[name]||0)+1);save(K,o);
    }catch(_){} // Nonessential telemetry must never break navigation.
  }
  let busy=false,lastFeedback=null,nextAttempt=0,failures=0;
  function deferRetry(response){
    failures=Math.min(failures+1,6);
    const raw=response?.headers?.get('Retry-After');
    const delay=raw&&/^\d+$/.test(raw)?Number(raw)*1000:raw?Date.parse(raw)-Date.now():0;
    nextAttempt=Date.now()+Math.max(15000*2**(failures-1),Math.min(3600000,Math.max(0,delay||0)));
  }
  async function flush(force=false){
    if(busy||!AI_URL||navigator.onLine===false)return;
    if(Date.now()<nextAttempt)return;
    busy=true;
    try{
      const user=getDev();if(!validDev(user))return;
      const o=state();
      if(!force&&Date.now()-(Number(o.last)||0)<10*60e3)return;
      seal(o);o.last=Date.now();save(K,o);
      for(const row of o.pending.slice(0,3)){
        const payload={request_id:row.request_id,day:row.day,c:cleanCounters(row.c),dev:user};
        let r;try{r=await RafiqConfig.workerFetch('/usage',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})}catch(_){deferRetry();break}
        let ack=false;
        if(r.ok){try{ack=(await r.json()).ok===true}catch(_){}}
        // Drop only a positively acknowledged batch or one the server rejects as permanently malformed.
        if(!ack&&![400,413].includes(r.status)){deferRetry(r);break}
        failures=0;nextAttempt=0;
        const current=state();current.pending=current.pending.filter(item=>item.request_id!==row.request_id);save(K,current);
      }
    }catch(_){}finally{busy=false}
  }
  async function sendFeedback(payload){
    if(!AI_URL)return{ok:false,status:503};
    // A retry with the same visible content reuses its request ID, including after refresh.
    const data={txt:payload.txt,kind:payload.kind,contact:payload.contact||null,dev:payload.dev};
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
    const fingerprint=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    let pending=read(FEEDBACK)||lastFeedback;
    if(!pending||pending.fingerprint!==fingerprint){
      pending={fingerprint,request_id:uuid()};
      // Storage can be disabled; a valid request still works in that session.
      try{save(FEEDBACK,pending)}catch(_){}
    }
    lastFeedback=pending;
    const r=await RafiqConfig.workerFetch('/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,request_id:pending.request_id})});
    if(!r.ok)return{ok:false,status:r.status};
    let ack;try{ack=await r.json()}catch(_){return{ok:false,status:r.status}}
    if(ack?.ok!==true)return{ok:false,status:r.status};
    if(read(FEEDBACK)?.request_id===pending.request_id)remove(FEEDBACK);
    if(lastFeedback?.request_id===pending.request_id)lastFeedback=null;
    return{ok:true,status:r.status};
  }
  return Object.freeze({record,flush,sendFeedback});
})();
