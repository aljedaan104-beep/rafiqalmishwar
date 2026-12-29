const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const flush=()=>new Promise(r=>setImmediate(r));
async function test(file){
let now=Date.now(),tick,resume,requests=0,weather=0,backup=0,handler;
const response=ac=>({ok:true,json:async()=>({ac,src:'opendata.adsb.fi'})});
const row={lat:24,lon:46};
handler=()=>response([null,{lat:null,lon:2},{lat:91,lon:10},row]);
const ctx={VIEWS:{},window:{},RafiqProviders:require('../js/00-place-providers.js'),
myPos:[24,46],myAcc:12,rfFixStamp:now,Date:{now:()=>now},view:'air',
document:{hidden:false,addEventListener:(n,f)=>resume=f,getElementById:()=>({}),querySelectorAll:()=>[]},
map:{getCenter:()=>({lat:26,lng:47}),removeLayer(){}},
L:{layerGroup:()=>({addTo(){return this},clearLayers(){}}),marker:()=>({bindTooltip(){return this},on(){return this},addTo(){}}),polyline:()=>({addTo(){}}),divIcon(){}},
setInterval:f=>tick=f,clearInterval(){},setTimeout,clearTimeout,AbortController,
RafiqConfig:{workerFetch:async(...args)=>{requests++;return handler(...args)}},
fetch:async()=>{backup++;throw Error()},wxJSON:async()=>{weather++;throw Error()},
hav:()=>1,esc:String,fmtD:String,ico:String,clock:String,goBack(){},render(){ctx.VIEWS.air.bind()}};
vm.runInNewContext(read(file),ctx);
const api=ctx.window.rafiqAir,state=api.state(),html=()=>ctx.VIEWS.air.html();
state.ap=[];
assert.match(html(),/من موقعك/);
ctx.myAcc=150;assert.match(html(),/وسط الخريطة/);ctx.myAcc=12;
ctx.rfFixStamp=now-61000;assert.match(html(),/وسط الخريطة/);
api.setShow(true);await flush();
assert.equal(state.ac.length,1);assert.match(html(),/adsb.fi/);assert.equal(weather,1);
assert.match(html(),/أعد المحاولة/);
handler=()=>{throw Error()};now+=15000;tick();await flush();
// 30.3: a failed refresh keeps the last aircraft (marked stale) for up to 2 min near the same spot
assert.equal(requests,2);assert.equal(backup,1);assert.equal(state.ac.length,1);assert.ok(state.acErr);
ctx.render();tick();assert.equal(requests,2);assert.equal(weather,1);
ctx.fetch=async()=>response([row]);now+=15000;tick();await flush();assert.equal(state.source,'adsb.lol');
let finish;handler=()=>new Promise(r=>finish=r);now+=31000;resume();assert.equal(state.ac.length,1);now+=120001;resume();assert.equal(state.ac.length,0);
api.setShow(false);finish(response([row]));await flush();assert.equal(state.ac.length,0);assert.equal(state.layer,null);
handler=()=>response([]);api.setShow(true);await flush();assert.equal(state.acErr,'');assert.equal(state.ac.length,0);
console.log(file,'PASS')
}
(async()=>{for(const f of ['js/38-air.js','js/min/38-air.js'])await test(f)})()
