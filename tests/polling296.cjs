const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
const timers=new Set();let id=0,loads=0,aborts=0,visibility;
const AIR={show:false,iv:0,acBusy:false};const document={hidden:false,addEventListener(n,f){visibility=f},getElementById(){return null}};
const c={AIR,document,window:{},generation:0,activeRequest:null,view:'air',render(){},drawPlanes(){},clearTraffic(){},loadPlanes(){loads++},setInterval(){timers.add(++id);return id},clearInterval(i){timers.delete(i)}};
vm.createContext(c);vm.runInContext(s.slice(s.indexOf('const driving='),s.indexOf('// زر ✈️')),c);
c.setShow(true);assert.equal(timers.size,1);assert.equal(loads,1);
for(let i=0;i<100;i++){c.activeRequest={abort(){aborts++}};AIR.acBusy=true;document.hidden=true;visibility();assert.equal(timers.size,0);assert.equal(AIR.acBusy,false);assert.equal(c.activeRequest,null);document.hidden=false;visibility();visibility();assert.equal(timers.size,1)}
assert.equal(aborts,100);document.hidden=true;visibility();const before=loads;c.setShow(true);assert.equal(loads,before);assert.equal(timers.size,0);c.setShow(false);document.hidden=false;visibility();assert.equal(timers.size,0);assert.equal(loads,before);console.log('polling296 PASS: 100 visibility cycles');
