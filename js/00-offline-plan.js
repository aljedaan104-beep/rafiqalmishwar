// Pure bounded Web Mercator tile planner + cancellable tile downloader.
const RafiqTiles=(()=>{
  const MAX_LAT=85.0511287798066, MAX_ZOOM=22;
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  const wrap=(x,n)=>((x%n)+n)%n;
  const range=(z0,z1,limit)=>Number.isInteger(z0)&&Number.isInteger(z1)&&z0>=0&&z1>=z0&&z1<=MAX_ZOOM&&Number.isSafeInteger(limit)&&limit>0&&limit<=9000;
  const xcoord=(lon,z)=>(lon+180)/360*2**z;
  const ycoord=(lat,z)=>{const n=2**z,r=Math.max(-MAX_LAT,Math.min(MAX_LAT,lat))*Math.PI/180;return Math.max(0,Math.min(n-Number.EPSILON*n,(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n))};
  function tile(lat,lon,z){if(!finite(lat)||!finite(lon)||!range(z,z,1))return null;return z+'/'+wrap(Math.floor(xcoord(lon,z)),2**z)+'/'+Math.floor(ycoord(lat,z))}
  function box(b,z0,z1,limit=9000){
    if(!Array.isArray(b)||b.length!==4||!b.every(finite)||b[0]>b[2]||!range(z0,z1,limit))return null;
    const [south,west,north,east]=b, span=east>=west?east-west:wrap(east-west,360);
    const w=wrap(west+180,360)-180, result=new Set();
    for(let z=z0;z<=z1;z++){
      const n=2**z,x0=Math.floor(xcoord(w,z)),width=Math.min(n,Math.floor(xcoord(w+Math.min(360,span),z))-x0+1);
      const y0=Math.floor(ycoord(north,z)),y1=Math.floor(ycoord(south,z));
      if(result.size+width*(y1-y0+1)>limit)return null;
      for(let x=0;x<width;x++)for(let y=y0;y<=y1;y++)result.add(z+'/'+wrap(x0+x,n)+'/'+y);
    }
    return result;
  }
  function route(geo,z0,z1,limit=9000){
    if(!Array.isArray(geo)||geo.length<2||geo.length>20000||!range(z0,z1,limit)||!geo.every(p=>Array.isArray(p)&&p.length>=2&&finite(p[0])&&finite(p[1])&&Math.abs(p[0])<=90))return null;
    const result=new Set();let work=0;
    for(let z=z0;z<=z1;z++){
      const n=2**z;
      for(let i=1;i<geo.length;i++){
        const a=geo[i-1],b=geo[i],x0=xcoord(wrap(a[1]+180,360)-180,z),y0=ycoord(a[0],z);
        const dx=wrap(wrap(b[1]+180,360)-wrap(a[1]+180,360)+180,360)-180, x1=x0+dx/360*n,y1=ycoord(b[0],z);
        const steps=Math.max(1,Math.ceil(2*Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));
        work+=steps+1;
        if(steps>2*limit+2||work>500000)return null; // monotone segment alone crosses too many tiles
        for(let j=0;j<=steps;j++){
          const x=Math.floor(x0+(x1-x0)*j/steps),y=Math.floor(y0+(y1-y0)*j/steps);
          for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){
            if(y+oy<0||y+oy>=n)continue;
            result.add(z+'/'+wrap(x+ox,n)+'/'+(y+oy));if(result.size>limit)return null;
          }
        }
      }
    }
    return result;
  }
  function validKey(key){
    if(typeof key!=='string'||!/^\d{1,2}\/\d{1,8}\/\d{1,8}$/.test(key))return false;
    const [z,x,y]=key.split('/').map(Number);return z<=MAX_ZOOM&&x<2**z&&y<2**z;
  }
  function urls(keys,templates,limit=9000){
    if(!keys||!Array.isArray(templates)||!templates.length)return null;
    const result=new Set();
    for(const key of keys){
      if(!validKey(key))return null;
      const [z,x,y]=key.split('/');
      for(const t of templates){
        result.add(t.replace('{z}',z).replace('{x}',x).replace('{y}',y));
        if(result.size>limit)return null;
      }
    }
    return [...result];
  }
  const imageOk=res=>res&&res.ok&&/^image\//i.test(res.headers.get('content-type')||'');
  async function download({urls,cache,fetcher=fetch,signal,concurrency=6,timeoutMs=15000,onProgress=()=>{}}){
    const list=[...new Set(urls)];
    if(list.length>9000||concurrency<1||concurrency>8)throw new Error('tile plan too large');
    let i=0,saved=0,failed=0,done=0;
    const tick=()=>onProgress({saved,failed,done,total:list.length});
    async function task(){
      while(!signal?.aborted&&i<list.length){
        const url=list[i++];
        const ac=new AbortController(),abort=()=>ac.abort();
        if(signal?.aborted)ac.abort();else signal?.addEventListener('abort',abort,{once:true});
        const tm=setTimeout(abort,timeoutMs);
        try{
          let res=await cache.match(url);
          if(!imageOk(res)){
            if(ac.signal.aborted)throw Error('cancelled');
            res=await fetcher(url,{mode:'cors',signal:ac.signal});
            if(!imageOk(res))throw Error('tile unavailable');
            // A failed cache write is not a saved image.
            await cache.put(url,res);
          }
          saved++;
        }catch(_){failed++}
        finally{clearTimeout(tm);signal?.removeEventListener('abort',abort);done++;tick()}
      }
    }
    await Promise.all(Array.from({length:Math.min(concurrency,list.length)},task));
    return {saved,failed,done,total:list.length,complete:list.length>0&&saved===list.length,cancelled:!!signal?.aborted};
  }
  return Object.freeze({box,route,tile,validKey,urls,download});
})();
