const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=n=>fs.readFileSync(__dirname+'/../js/'+n,'utf8');
(async()=>{
 let opts,calls=0;
 const ctx={location:{origin:'https://rafiqalmishwar.com'},AbortSignal,AbortController,setTimeout,clearTimeout,fetch:async(u,o)=>{calls++;opts=o;return {ok:true}}};
 vm.createContext(ctx);vm.runInContext(read('00-config.js')+'\nthis.config=RafiqConfig',ctx);
 await assert.rejects(ctx.config.workerFetch('/bad'));assert.equal(calls,0);
 const ac=new AbortController();await ctx.config.workerFetch('/status',{signal:ac.signal});assert.equal(opts.redirect,'error');ac.abort();assert.equal(opts.signal.aborted,true);
 let now=Date.now(),count=0;const storage=new Map([['rafiq.anon','abcdefghijkl']]);
 const c={navigator:{onLine:false},Date:class extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}},crypto:require('node:crypto').webcrypto,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},RafiqConfig:{workerUrl:'test',workerFetch:async()=>{count++;return {ok:false,status:429,headers:{get:()=> '60'}}}}};
 vm.createContext(c);vm.runInContext(read('00-ingest.js')+'\nthis.ingest=RafiqIngest',c);c.ingest.record('test');await c.ingest.flush(true);assert.equal(count,0);c.navigator.onLine=true;await c.ingest.flush(true);assert.equal(count,1);const id=JSON.parse(storage.get('rafiq.ingest.v1')).pending[0].request_id;now+=59000;await c.ingest.flush(true);assert.equal(count,1);now+=1000;await c.ingest.flush(true);assert.equal(count,2);assert.equal(JSON.parse(storage.get('rafiq.ingest.v1')).pending[0].request_id,id);console.log('network290 PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
