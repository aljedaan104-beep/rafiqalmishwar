// Local same-origin recovery mirror, integrated from the upstream 31-keep module.
// The mirror is best effort. Never silently resurrect intentionally emptied data,
// transfer membership secrets to a new device ID, or claim a failed write succeeded.
const RafiqKeep=(()=>{
  const basic=['rafiq.name','rafiq.crew'], scoped=['rafiq.groups','rafiq.gkey'];
  const keys=[...basic,...scoped];
  const isId=v=>typeof v==='string'&&/^[a-z0-9]{8,16}$/.test(v);
  function normalise(key,value,uid,validate){
    if(value===null)return null; // tombstone for explicit deletion
    if(typeof value!=='string'||value.length>100000)return undefined;
    if(basic.includes(key)){
      if(value==='')return '';
      const r=validate(JSON.stringify({app:'rafiq-almishwar',v:1,data:{[key]:value}}));
      if(!r.ok)return undefined;
      // نحفظ اختيار «نعم/لا» لكل واحد (sel)، لأن ملف النسخة الاحتياطية العام ما يحمله
      if(key==='rafiq.crew'){try{const src=JSON.parse(value),out=JSON.parse(r.entries[0][1]);
        if(Array.isArray(src)&&Array.isArray(out)&&src.length===out.length){out.forEach((x,i)=>{if(typeof src[i].sel==='boolean')x.sel=src[i].sel});return JSON.stringify(out)}}catch(_){}}
      return r.entries[0][1];
    }
    if(!isId(uid))return undefined;
    if(key==='rafiq.gkey')return value===''?'':/^[A-Za-z0-9_-]{22}$/.test(value)?value:undefined;
    if(key==='rafiq.groups'){
      try{const rows=JSON.parse(value);if(!Array.isArray(rows)||rows.length>30||rows.some(x=>!x||!isId(x.o)||typeof x.n!=='string'||x.n.length>24))return undefined;
        return JSON.stringify(rows.map(x=>({o:x.o,n:x.n})));
      }catch(_){return undefined}
    }
    return undefined;
  }
  function create({storage,mirror,validate,writeAtomic,uid,includeScoped=false}){
    const allowed=includeScoped?keys:basic;
    let queue=Promise.resolve();
    const enqueue=(task)=>{const work=queue.then(task,task);queue=work.catch(()=>{});return work};
    function save(key,value){
      if(!allowed.includes(key))return Promise.resolve(false);
      const owner=uid(),clean=normalise(key,value,owner,validate);
      if(clean===undefined)return Promise.resolve(false);
      return enqueue(async()=>{await mirror.put(key,{v:2,value:clean,uid:scoped.includes(key)?owner:null});return true}).catch(()=>false);
    }
    async function clear(){
      return enqueue(async()=>{await mirror.clear();return true}).catch(()=>false);
    }
    async function snapshot(){
      try{for(const key of allowed){const value=storage.getItem(key);if(value!==null)await save(key,value)}}catch(_){}
    }
    async function plan(){
      await queue;
      const entries=[],owner=uid();
      try{
        for(const key of allowed){
          if(storage.getItem(key)!==null)continue; // explicit empty string or [] is NOT missing
          const record=await mirror.get(key);
          let value;
          if(record&&typeof record==='object'&&record.v===2){
            if(scoped.includes(key)&&record.uid!==owner)continue;
            value=record.value;
          }else if(basic.includes(key)&&typeof record==='string'){
            // Legacy 31-keep had unbound records; recover only portable data.
            value=record;
          }else continue;
          const clean=normalise(key,value,uid(),validate);
          if(clean===undefined||clean===null||clean===''||clean==='[]')continue;
          if(storage.getItem(key)===null)entries.push([key,clean]);
        }
      }catch(_){return {ok:false,error:'storage'}}
      return {ok:true,entries,owner};
    }
    function restore(entries,owner){
      try{if(!Array.isArray(entries)||entries.length>allowed.length||new Set(entries.map(x=>x[0])).size!==entries.length||entries.some(([key,v])=>!allowed.includes(key)||storage.getItem(key)!==null||(scoped.includes(key)&&owner!==uid())||normalise(key,v,uid(),validate)!==v))return{ok:false,error:'changed'}}catch(_){return{ok:false,error:'storage'}}
      return writeAtomic(storage,entries);
    }
    return Object.freeze({save,snapshot,plan,restore,clear});
  }
  function indexedMirror(indexedDB){
    let dbPromise;
    async function open(){
      if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
        const r=indexedDB.open('rafiq-keep',1);
        r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('kv'))r.result.createObjectStore('kv')};
        r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('blocked'));
      }).catch(e=>{dbPromise=null;throw e});
      return dbPromise;
    }
    async function transact(mode,run){
      const db=await open();
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('kv',mode);let result;
        const req=run(tx.objectStore('kv'));
        req.onsuccess=()=>{result=req.result};
        tx.oncomplete=()=>resolve(result);
        tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('aborted'));
      });
    }
    return {get:k=>transact('readonly',s=>s.get(k)),put:(k,v)=>transact('readwrite',s=>s.put(v,k)),clear:()=>transact('readwrite',s=>s.clear())};
  }
  return Object.freeze({create,indexedMirror});
})();
let rafiqKeepLocal=null;
try{if(['production','pilot'].includes(RafiqConfig.profile)&&typeof indexedDB!=='undefined'){
  rafiqKeepLocal=RafiqKeep.create({storage:localStorage,mirror:RafiqKeep.indexedMirror(indexedDB),validate:RafiqData.backupPlan,writeAtomic:RafiqData.writeAtomic,
    uid:()=>LS.get('rafiq.uid',''),includeScoped:RafiqConfig.profile==='production'});
  const oldSet=LS.set.bind(LS),oldDel=LS.del.bind(LS);
  LS.set=(key,value)=>{const ok=oldSet(key,value);if(ok)rafiqKeepLocal.save(key,String(value));return ok};
  LS.del=key=>{const ok=oldDel(key);if(ok)rafiqKeepLocal.save(key,null);return ok};
  addEventListener('storage',e=>{if(e.key&&e.storageArea===localStorage)rafiqKeepLocal.save(e.key,e.newValue)});
  rafiqKeepLocal.snapshot();
}}catch(_){rafiqKeepLocal=null}
async function restoreKeep(){
  if(!rafiqKeepLocal)return toast('النسخة المحلية غير متاحة في هذه البيئة');
  if(restoreBlocked())return toast('أنه النشاط الحالي قبل استعادة المجموعة');
  const p=await rafiqKeepLocal.plan();
  if(!p.ok)return toast('تعذّرت قراءة النسخة المحلية');
  if(!p.entries.length)return toast('ما فيه بيانات محلية مفقودة قابلة للاستعادة');
  if(!confirm('تستعيد '+p.entries.length+' خانات مفقودة على هذا الجهاز فقط، دون استبدال الموجود. قد تحتاج إعادة ربط المجموعة والإشعارات. متابعة؟'))return;
  if(restoreBlocked())return toast('أنه النشاط الحالي قبل الاستعادة');
  const r=rafiqKeepLocal.restore(p.entries,p.owner);
  if(!r.ok)return toast('تعذّرت الاستعادة أو تغيّرت البيانات. لم نعتمد استعادة غير مؤكدة');
  await rafiqKeepLocal.snapshot();
  try{sessionStorage.setItem('rafiq.restoreNotice',String(r.count))}catch(_){}
  location.reload();
}
// استعادة تلقائية: إذا انمسحت المجموعة أو الاسم من المتصفح (وما انحذفت بقصد)
// نرجّع الخانات المفقودة فقط، بدون ما نستبدل أي شي موجود
if(rafiqKeepLocal)setTimeout(async()=>{try{
  if(restoreBlocked())return;
  const p=await rafiqKeepLocal.plan();if(!p.ok||!p.entries.length)return;
  if(restoreBlocked())return;
  const r=rafiqKeepLocal.restore(p.entries,p.owner);if(!r||!r.ok)return;
  await rafiqKeepLocal.snapshot();
  try{const c=JSON.parse(localStorage.getItem('rafiq.crew')||'[]');if(Array.isArray(c)&&c.length&&!crew.length)crew.push(...c)}catch(_){}
  toast('👥 رجّعت مجموعتك المحفوظة على هذا الجهاز',3500);if(typeof render==='function')render();
}catch(_){}},1200);
