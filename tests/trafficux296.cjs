const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
let now=1000000,fail=false,ticks=0;const AIR={show:true,ac:[],acAt:0,acErr:''};
const response=async()=>({ok:!fail,json:async()=>({ac:[{hex:'abc',lat:24,lon:46}]})});
const c={AIR,Date:{now:()=>now},spot:()=>[24,46],hav:(a,b)=>Math.abs(a[0]-b[0])*111000,clock:String,AbortController,setTimeout,clearTimeout,RafiqConfig:{workerFetch:response},fetch:response,selTick(){ticks++},drawPlanes(){},view:'air',render(){}};
vm.createContext(c);vm.runInContext(s.slice(s.indexOf('let generation='),s.indexOf('const PLANE=')),c);
(async()=>{await c.loadPlanes(true);assert.equal(AIR.ac.length,1);assert.equal(c.trafficStale(),false);const stamp=AIR.acAt;fail=true;now+=15000;await c.loadPlanes(true);assert.equal(AIR.ac.length,1);assert.equal(AIR.acAt,stamp);assert.match(c.trafficStatus(),/ليست لحظية/);assert.equal(ticks,1);assert.equal(c.retainTraffic([25,46]),false);now+=120001;await c.loadPlanes(true);assert.equal(AIR.ac.length,0);fail=false;await c.loadPlanes(true);assert.equal(AIR.ac.length,1);assert.equal(c.trafficStale(),false);console.log('trafficux296 PASS')})().catch(e=>{console.error(e);process.exitCode=1});
