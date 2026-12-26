// Boundary validation for user-supplied route codes, map files and portable backups.
const RafiqData=(()=>{
  const LIMIT=Object.freeze({text:15000000,code:180000,route:500,waypoints:300,tracks:20,vertices:100000,saved:500,backup:4000000});
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const str=(v,max)=>typeof v==='string'&&v.length<=max;
  const name=(v,max=60)=>typeof v==='string'?v.trim().slice(0,max):'';
  const mode=v=>['walk','line','car','bar'].includes(v);
  const ll=v=>Array.isArray(v)&&v.length>=2&&num(v[0],-90,90)&&num(v[1],-180,180)?[v[0],v[1]]:null;
  const list=(v,max,fn)=>Array.isArray(v)&&v.length<=max&&v.every(fn);
  const id=v=>str(v,80)&&/^[A-Za-z0-9_-]+$/.test(v);
  const time=v=>num(v,0,8640000000000000);
  const fail=error=>({ok:false,error});
  function routeCode(raw){
    if(typeof raw!=='string'||raw.length>LIMIT.code)return fail('size');
    const m=raw.match(/RM1:([A-Za-z0-9+/=]+)(?=$|[\s#&<>"')\]])/);if(!m)return fail('format');
    try{const s=m[1];if(s.length%4!==0||!(/^[A-Za-z0-9+/]+={0,2}$/.test(s)))return fail('format');
      const o=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))));
      if(!record(o)||!mode(o.m)||!list(o.p,LIMIT.route,p=>Array.isArray(p)&&p.length===2&&ll(p))||o.p.length<2)return fail('route');
      return{ok:true,route:{name:name(o.n)||'مسار مشارَك',mode:o.m,points:o.p.map(ll)}}
    }catch(_){return fail('format')}
  }
  function routeHash(raw){try{return routeCode(decodeURIComponent(raw))}catch(_){return fail('format')}}
  // Coordinates in GeoJSON/KML are longitude first. GPX uses explicit latitude/longitude attributes.
  function geoFile(text,filename,Parser=globalThis.DOMParser){
    if(typeof text!=='string'||text.length>LIMIT.text)return fail('size');
    const W=[],T=[];let vertices=0,skipped=0;const base=name(String(filename||'').replace(/\.[^.]+$/,''),50)||'مستورد';
    const reject=code=>{throw new Error(code)};
    const point=p=>{if(++vertices>LIMIT.vertices)reject('limit');const v=ll(p);if(!v)reject('coordinate');return v};
    const way=(n,p)=>{if(W.length>=LIMIT.waypoints)reject('limit');W.push({n:name(n,40),ll:point(p)})};
    const line=(n,ps)=>{if(!Array.isArray(ps)||ps.length<2)reject('coordinate');if(T.length>=LIMIT.tracks||vertices+ps.length>LIMIT.vertices)reject('limit');T.push({n:name(n,50),pts:ps.map(point)})};
    const swap=c=>Array.isArray(c)&&c.length>=2?[c[1],c[0]]:null;
    const decimal=s=>typeof s==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s.trim())?Number(s):NaN;
    try{
      const t=text.trim();if(t.startsWith('{')){
        const g=JSON.parse(t);if(!record(g))reject('format');
        const fs=g.type==='FeatureCollection'?g.features:g.type==='Feature'?[g]:[{geometry:g}];
        if(!Array.isArray(fs)||fs.length>LIMIT.waypoints+LIMIT.tracks)reject('limit');
        for(const f of fs){if(!record(f))reject('format');const G=f.geometry,n=f.properties?.name||f.properties?.title||'';if(G===null){skipped++;continue}if(!record(G))reject('format');
          if(G.type==='Point')way(n,swap(G.coordinates));
          else if(G.type==='LineString'){if(!Array.isArray(G.coordinates)||G.coordinates.length>LIMIT.vertices-vertices)reject('limit');line(n,G.coordinates.map(swap))}
          else if(G.type==='MultiLineString'){if(!Array.isArray(G.coordinates)||G.coordinates.length>LIMIT.tracks-T.length)reject('limit');for(const ps of G.coordinates){if(!Array.isArray(ps)||ps.length>LIMIT.vertices-vertices)reject('limit');line(n,ps.map(swap))}}else skipped++;
        }
      }else{
        if(!Parser||/<!DOCTYPE|<!ENTITY/i.test(t))reject('format');
        const x=new Parser().parseFromString(t,'application/xml');
        if(!x?.documentElement||x.getElementsByTagName('parsererror').length||!['gpx','kml'].includes(x.documentElement.localName))reject('format');
        const all=(e,n)=>Array.from(e.getElementsByTagNameNS('*',n));
        const tx=(e,n)=>all(e,n)[0]?.textContent?.trim()||'';
        const gpx=e=>[decimal(e.getAttribute('lat')),decimal(e.getAttribute('lon'))];
        if(x.documentElement.localName==='gpx'){
          for(const e of all(x,'wpt'))way(tx(e,'name'),gpx(e));
          for(const e of all(x,'trk')){const seg=all(e,'trkseg');for(const s of seg){const ps=all(s,'trkpt');if(ps.length>=2){if(ps.length>LIMIT.vertices-vertices)reject('limit');line(tx(e,'name'),ps.map(gpx))}else if(ps.length===1)way(tx(e,'name'),gpx(ps[0]))}}
          for(const e of all(x,'rte')){const ps=all(e,'rtept');if(ps.length>=2){if(ps.length>LIMIT.vertices-vertices)reject('limit');line(tx(e,'name'),ps.map(gpx))}else if(ps.length===1)way(tx(e,'name'),gpx(ps[0]))}
        }else{
          const cs=e=>{const s=tx(e,'coordinates');if(!s)return[];const p=s.split(/\s+/);if(p.length>LIMIT.vertices-vertices)reject('limit');return p.map(c=>{const a=c.split(',');return[decimal(a[1]),decimal(a[0])]})};
          for(const e of all(x,'Placemark')){const n=tx(e,'name');for(const p of all(e,'Point')){const a=cs(p);if(a.length!==1)reject('coordinate');way(n,a[0])}for(const p of all(e,'LineString'))line(n,cs(p))}
        }
      }
      return W.length||T.length?{ok:true,W,T,base,skipped}:fail('empty')
    }catch(e){return fail(['coordinate','limit','format'].includes(e.message)?e.message:'format')}
  }
  function sample(points,max){if(points.length<=max)return points.slice();return Array.from({length:max},(_,i)=>points[Math.round(i*(points.length-1)/(max-1))])}
  // Only portable user content and bounded, typed preferences are accepted.
  // Credentials, identity, active rooms, provider caches, feedback and pending queues are never portable.
  const bool=['autotrk','hup','dvmini','dvcard','luxm','talert','qkal','mute'];
  const options={theme:['auto','day','night','red','solar'],night:['on','off'],base:['vec','gen','topo','sat','ter','goo'],gtype:['roadmap','satellite','terrain'],fuel:['91','95'],fhow:['km','g'],vmode:['on','off'],wxt:['now','days','wind','rain'],brt:['now','fy','fq','tools'],plTab:['near','mine'],llFmt:['dd','ddm','dms']};
  const numbers={cons:[1,50],frange:[0,2000],fgauge:[0,1],ftank:[20,250],luxs:[72,520],deskHead:[0,359.999],vol:[0,1]};
  const numericText=(v,min,max)=>str(v,30)&&v.trim()!==''&&num(Number(v),min,max);
  const savedRoute=r=>record(r)&&id(r.id)&&str(r.name,100)&&list(r.pts,6000,p=>!!ll(p))&&r.pts.length>=2&&num(r.dist,0,1e12)&&str(r.date,80)&&
    (r.kind==='track'||mode(r.mode))&&(r.note===undefined||str(r.note,1000));
  const place=p=>record(p)&&id(p.id)&&str(p.n,80)&&!!ll(p.ll)&&str(p.c,24)&&(p.t===undefined||time(p.t));
  const savedPlace=p=>p===null||record(p)&&!!ll(p.ll)&&(!p.n||str(p.n,80))&&(p.t===undefined||time(p.t));
  const alarm=a=>record(a)&&id(a.id)&&Number.isInteger(a.h)&&num(a.h,0,23)&&Number.isInteger(a.m)&&num(a.m,0,59)&&
    list(a.d,7,d=>Number.isInteger(d)&&num(d,0,6))&&typeof a.on==='boolean'&&(a.once===undefined||a.once===null||time(a.once))&&(a.label===undefined||str(a.label,100));
  const schemas={
    'routes.v1':v=>list(v,LIMIT.saved,savedRoute)?v.map(r=>({id:r.id,name:r.name,pts:r.pts.map(ll),dist:r.dist,date:r.date,...(r.kind==='track'?{kind:'track'}:{mode:r.mode,note:r.note||''})})):undefined,
    pts:v=>list(v,LIMIT.waypoints,place)?v.map(p=>({id:p.id,n:p.n,ll:ll(p.ll),c:p.c,t:p.t||0})):undefined,
    track:v=>record(v)&&list(v.pts,6000,p=>!!ll(p)&&(p[2]===undefined||time(p[2])))?{on:false,pts:v.pts.map(p=>p.length>=3?[...ll(p),p[2]]:ll(p))}:undefined,
    bsT:v=>savedPlace(v)?v===null?null:{ll:ll(v.ll),n:name(v.n,40),k:['paste','pt','map','car','camp'].includes(v.k)?v.k:'pt',at:time(v.at)?v.at:0}:undefined,
    car:v=>savedPlace(v)?v===null?null:{ll:ll(v.ll),t:v.t||0}:undefined,
    camp:v=>savedPlace(v)?v===null?null:{ll:ll(v.ll),t:v.t||0,chk:null}:undefined,
    ruler:v=>list(v,200,p=>!!ll(p))?v.map(ll):undefined,
    crew:v=>list(v,80,p=>record(p)&&str(p.n,24)&&str(p.p||'',20))?v.map(p=>({n:p.n,p:p.p||''})):undefined,
    mycams:v=>list(v,300,p=>record(p)&&id(p.id)&&ll(p.p)&&(p.max===null||num(p.max,0,200))&&(p.dir===null||num(p.dir,0,360)))?v.map(p=>({id:p.id,p:ll(p.p),max:p.max,dir:p.dir,mine:true})):undefined,
    alarms:v=>list(v,100,alarm)?v.map(a=>({id:a.id,h:a.h,m:a.m,d:[...new Set(a.d)],on:a.on,once:a.once||0,label:name(a.label,100),snd:a.snd==='chime'?'chime':'siren'})):undefined,
    pralarm:v=>record(v)&&record(v.on)&&[0,5,10,15,30].includes(v.off)?{on:Object.fromEntries(['fajr','dhuhr','asr','maghrib','isha'].filter(k=>typeof v.on[k]==='boolean').map(k=>[k,v.on[k]])),off:v.off,voice:v.voice!==false,snd:v.snd==='siren'?'siren':'chime',fired:{}}:undefined,
    ovl:v=>record(v)?Object.fromEntries(Object.entries(v).filter(([k,x])=>(['quake','volc','ndvi','rain','cloud','traffic','relief','sand','cams','chk','shops'].includes(k)&&typeof x==='boolean')||(k==='h'&&[0,3,6,12].includes(x))||(k==='qp'&&['day','week','month'].includes(x))||(k==='qm'&&['2.5','4.5','all'].includes(x)))):undefined
  };
  function portable(key,value){
    if(typeof key!=='string'||!key.startsWith('rafiq.'))return {skip:true};
    const k=key.slice(6);if(k==='base'&&value==='hud')return{skip:true};
    if(!bool.includes(k)&&!Object.hasOwn(options,k)&&!Object.hasOwn(numbers,k)&&!Object.hasOwn(schemas,k)&&!['name','mnote'].includes(k))return{skip:true};
    if(typeof value!=='string'||value.length>LIMIT.backup)return fail('value');
    if(bool.includes(k))return ['0','1'].includes(value)?{ok:true,value}:fail('value');
    if(Object.hasOwn(options,k))return options[k].includes(value)?{ok:true,value}:fail('value');
    if(Object.hasOwn(numbers,k))return numericText(value,...numbers[k])?{ok:true,value}:fail('value');
    if(k==='name'||k==='mnote')return str(value,k==='name'?24:1000)?{ok:true,value}:fail('value');
    try{const raw=schemas[k](JSON.parse(value));return raw===undefined?fail('value'):{ok:true,value:JSON.stringify(raw)}}catch(_){return fail('value')}
  }
  function backupPlan(text){
    if(typeof text!=='string'||text.length>LIMIT.backup)return fail('size');
    try{const o=JSON.parse(text);if(!record(o)||o.app!=='rafiq-almishwar'||o.v!==1||!record(o.data))return fail('format');
      const entries=[];let skipped=0;for(const[k,v]of Object.entries(o.data)){const p=portable(k,v);if(p.skip){skipped++;continue}if(!p.ok)return{...fail('value'),key:k};entries.push([k,p.value])}
      return entries.length?{ok:true,entries,skipped}:fail('empty')
    }catch(_){return fail('format')}
  }
  function backupCollect(storage){
    const data={};let skipped=0,invalid=0;try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith('rafiq.'))continue;
      const p=portable(k,storage.getItem(k));if(p.ok)data[k]=p.value;else if(p.skip)skipped++;else invalid++}
      return {ok:true,data,skipped,invalid}
    }catch(_){return fail('storage')}
  }
  function writeAtomic(storage,entries){
    const before=[];try{for(const[k,v]of entries)before.push([k,storage.getItem(k)])}catch(_){return fail('storage')}
    let done=0;try{for(const[k,v]of entries){storage.setItem(k,v);done++}return{ok:true,count:done}}
    catch(_){let rollbackFailed=false;for(let i=done-1;i>=0;i--){const[k,v]=before[i];try{if(v===null)storage.removeItem(k);else storage.setItem(k,v)}catch(_){rollbackFailed=true}}
      return{ok:false,error:'storage',rollbackFailed}}
  }
  function readSaved(raw){return Array.isArray(raw)?raw.filter(savedRoute):[]}
  return Object.freeze({LIMIT,ll,routeCode,routeHash,geoFile,sample,backupPlan,backupCollect,writeAtomic,readSaved})
})();
if(typeof module!=='undefined'&&module.exports)module.exports=RafiqData;
