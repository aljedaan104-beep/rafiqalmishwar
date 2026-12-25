/* Rafiq Places — small provider-independent boundary for bounds and transient map pins. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.RafiqPlaces=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  function validQuery(value){
    return String(value??'').trim().normalize('NFC').replace(/\s+/gu,' ').slice(0,150);
  }
  function fromGoogleLocation(location){
    if(!location)return null;
    try{
      const lat=typeof location.lat==='function'?location.lat():location.lat;
      const lng=typeof location.lng==='function'?location.lng():location.lng;
      if(typeof lat!=='number'||typeof lng!=='number'||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return null;
      return {lat,lng};
    }catch(_){return null}
  }
  // Expose only UI Kit's documented programmatic fields. Never copy displayed
  // proprietary names, reviews or photos or maintain a database of Google content.
  function pins(places,max=20){
    const seen=new Set(),out=[];
    for(const p of Array.isArray(places)?places:[]){
      if(!p||typeof p.id!=='string'||!p.id||seen.has(p.id))continue;
      const ll=fromGoogleLocation(p.location);
      if(!ll)continue;
      seen.add(p.id);out.push(Object.freeze({id:p.id,lat:ll.lat,lng:ll.lng,source:'google-ui-kit'}));
      if(out.length>=max)break;
    }
    return Object.freeze(out);
  }
  // Each submission has a single generation; stale load/error/select events
  // cannot replace the results of a more recent explicit user request.
  function sessions({clear,show,fail,timeout=20000,timers=globalThis}){
    let serial=0,timer=null,state='idle';
    function stop(){timers.clearTimeout(timer);timer=null}
    function begin(){
      stop();const id=++serial;state='loading';clear();timer=timers.setTimeout(()=>error(id,'timeout'),timeout);
      return id;
    }
    function load(id,places){
      if(id!==serial||state!=='loading')return false;
      stop();state='ready';show(pins(places));return true;
    }
    function error(id,reason){
      if(id!==serial||state!=='loading')return false;
      stop();state='failed';clear();fail(reason);return true;
    }
    function cancel(){stop();serial++;state='idle';clear()}
    return {begin,load,error,cancel,ready:id=>id===serial&&state==='ready',state:()=>state};
  }
  function loopback(protocol,host){return protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(host)}
  return Object.freeze({validQuery,fromGoogleLocation,pins,sessions,loopback});
});
