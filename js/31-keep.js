// تثبيت مجموعتي واسمك: نسخة ثانية في IndexedDB + طلب تخزين دائم من المتصفح،
// فإذا مسح المتصفح localStorage (سفاري يمسحه أحياناً) نرجّعها لحالها
const KEEP=['rafiq.crew','rafiq.name','rafiq.groups','rafiq.gkey'];
const KDB={db:null,open(){return this.db||(this.db=new Promise((ok,no)=>{try{const r=indexedDB.open('rafiq-keep',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}}))},
  async put(k,v){try{const d=await this.open();d.transaction('kv','readwrite').objectStore('kv').put(v,k)}catch(e){}},
  async get(k){try{const d=await this.open();return await new Promise(ok=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(undefined)})}catch(e){return undefined}}};
(()=>{const s0=LS.set.bind(LS);LS.set=(k,v)=>{const r=s0(k,v);if(KEEP.includes(k))KDB.put(k,v);return r}})();
(async()=>{try{navigator.storage&&navigator.storage.persist&&await navigator.storage.persist()}catch(e){}
  let back=0;
  for(const k of KEEP){const cur=LS.get(k,null),saved=await KDB.get(k);
    if((cur===null||cur==='[]'||cur==='')&&saved&&saved!=='[]'){localStorage.setItem(k,saved);back++}
    else if(cur!==null&&cur!==saved)KDB.put(k,cur)}
  if(back){try{const c=JSON.parse(LS.get('rafiq.crew','[]'));if(Array.isArray(c)&&c.length&&!crew.length){crew.push(...c);toast('👥 رجّعت مجموعتك ('+c.length+')',3500);if(typeof render==='function')render()}}catch(e){}}
})();
