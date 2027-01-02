const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(__dirname+'/../js/'+p,'utf8');
(async()=>{
 const src=read('05-drive.js');let resolve,requests=0,releases=0;
 const drv={on:true,wake:null},document={visibilityState:'visible'};
 const ctx={drv,document,navigator:{wakeLock:{request(){requests++;return new Promise(r=>resolve=r)}}}};
 vm.createContext(ctx);vm.runInContext(src.slice(src.indexOf('let driveWakePending='),src.indexOf("document.addEventListener('visibilitychange',driveWake)")),ctx);
 const run=s=>vm.runInContext(s,ctx);const first=run('driveWake()');await run('driveWake()');assert.equal(requests,1);
 drv.on=false;run('driveWakeEpoch++');resolve({release:async()=>{releases++}});await first;assert.equal(releases,1);assert.equal(drv.wake,null);
 drv.on=true;const second=run('driveWake()');let listener;const w={release:async()=>{},addEventListener:(n,f)=>listener=f};resolve(w);await second;assert.equal(drv.wake,w);drv.wake={};listener();assert.notEqual(drv.wake,null);
 const geo=read('02-location.js');const gctx={drv:{on:false},track:{on:false},live:{joined:false},cmp:{on:false},bt:{on:false},window:{rafiqAnchor:{state:()=>({on:true})}}};vm.createContext(gctx);vm.runInContext(geo.match(/function geoActive\(\)\{[^\n]+\}/)[0],gctx);assert.equal(vm.runInContext('geoActive()',gctx),true);gctx.window.rafiqAnchor.state=()=>({on:false});assert.equal(vm.runInContext('geoActive()',gctx),false);
 let tick,vis,disconnect=0,observed=0;const el={isConnected:true,setAttribute(){}};let nodes=[el];const d={hidden:false,querySelectorAll:()=>nodes,createTreeWalker:()=>({nextNode:()=>null}),addEventListener:(n,f)=>vis=f};vm.runInNewContext(read('22-map-credit.js'),{document:d,NodeFilter:{SHOW_TEXT:4},MutationObserver:class{observe(){observed++}disconnect(){disconnect++}},setTimeout:()=>0,clearInterval:()=>0,setInterval:f=>tick=f,addEventListener(){}});tick();tick();assert.equal(observed,1);d.hidden=true;el.isConnected=false;nodes=[];tick();assert.equal(disconnect,0);d.hidden=false;vis();assert.equal(disconnect,1);
 console.log('lifecycle290 PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
