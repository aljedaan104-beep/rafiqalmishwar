// 32.9 حد السرعة من TomTom (/limit) لما OpenStreetMap ما فيه الحد
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hz=R('js/41-drive-alerts.js'),cfg=R('js/00-config.js'),w=R('worker/rafiq-ai.js');
assert(w.includes("'/limit':['GET']")&&w.includes('returnSpeedLimit=true'),'worker /limit');
assert(w.includes('/^([\\d.]+)\\s*(KPH|MPH)/i'),'parses TomTom speedLimit');
assert(cfg.includes('\\/limit\\?[^#]*'),'config allows /limit');
assert(hz.includes("matchRoad=function(p)")&&hz.includes("drv.limSrc='tt'"),'fallback only when OSM has no limit');
console.log('limit329 ok');
