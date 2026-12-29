/* Base-map lifecycle — independent of Leaflet and of external map providers. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RafiqMapRuntime=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const attempt=fn=>{try{return fn()}catch(_){return undefined}};
  // The pinned GL/Leaflet adapter can throw during onAdd after registering a
  // partially initialized layer. Its onRemove must be safe in that situation.
  function guardGL(layer){
    const remove=layer.onRemove;
    layer.onRemove=function(map){
      try{return remove.call(this,map)}
      catch(_){
        attempt(()=>this._glMap?.remove());
        attempt(()=>this._container?.remove());
      }finally{
        this._glMap=null;
        this._container=null;
      }
    };
    return layer;
  }
  function vectorController({prepare,attach,promote,dispose,failure,timeout=16000,timers=globalThis}){
    let current=null;
    function cancel(){
      const job=current;current=null;
      if(!job)return;
      timers.clearTimeout(job.timer);
      attempt(()=>job.disconnect?.());
      attempt(()=>dispose(job));
    }
    function start(){
      cancel();
      const job={ready:false,disconnect:null};
      current=job;
      const active=()=>current===job;
      const fail=reason=>{
        if(!active())return;
        cancel();
        failure(reason);
      };
      const ready=()=>{
        if(!active()||job.ready)return;
        job.ready=true;
        timers.clearTimeout(job.timer);
        try{promote(job)}catch(e){fail(e)}
      };
      job.timer=timers.setTimeout(()=>fail(new Error('vector-timeout')),timeout);
      Promise.resolve().then(()=>active()?prepare():null).then(()=>{
        if(!active())return;
        const disconnect=attach(job,{ready,fail});
        if(active())job.disconnect=disconnect;
        else attempt(()=>disconnect?.());
      }).catch(fail);
    }
    return {start,cancel,pending:()=>!!current&&!current.ready,active:()=>!!current};
  }
  // Monitor a visible tile batch, not cumulative error counts. A hung initial
  // load also fails; no background retries or prefetch are performed here.
  function watchRaster(layer,{active,loading,success,failure,partial=()=>{},timeout=12000,timers=globalThis}){
    let count=0,errors=0,timer=null,late=false,failed=false;
    function stop(){timers.clearTimeout(timer);timer=null}
    function fail(){stop();if(!failed&&active()){failed=true;failure()}}
    function start(){stop();count=0;errors=0;late=false;failed=false;if(!active())return;
      loading();timer=timers.setTimeout(()=>{if(active()){if(count){late=true;partial()}else fail()}},timeout)}
    layer.on('loading',start);
    layer.on('tileload',()=>{if(!active())return;count++;failed=false;if(!late)success()});
    layer.on('tileerror',()=>{if(active())errors++});
    layer.on('load',()=>{stop();if(active()&&errors){if(count)partial();else fail()}else if(active()&&count&&late)success()});
    layer.on('remove',()=>{stop();count=0;errors=0;late=false;failed=false});
    return layer;
  }
  // Provider availability must not rewrite an existing user preference.
  // The default only applies to someone who never chose a map.
  function preferredBase(saved,available,fallback='vec'){
    return typeof saved==='string'&&available.includes(saved)?saved:fallback;
  }
  // Share only in-flight sessions for the same provider credentials and type.
  function sessionRequests({request,timeout=12000,timers=globalThis}){
    const pending=new Map();
    function get(key,type){
      const id=JSON.stringify([key,type]);
      if(pending.has(id))return pending.get(id);
      const controller=new AbortController();let timer;
      const deadline=new Promise((_,reject)=>{timer=timers.setTimeout(()=>{
        controller.abort();reject(new Error('session-timeout'));
      },timeout)});
      const job=Promise.race([Promise.resolve().then(()=>request(key,type,controller.signal)),deadline])
        .finally(()=>{timers.clearTimeout(timer);pending.delete(id)});
      pending.set(id,job);return job;
    }
    return {get};
  }
  return Object.freeze({guardGL,vectorController,watchRaster,preferredBase,sessionRequests});
});

