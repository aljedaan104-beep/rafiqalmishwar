// 32.5 زر «الوضع» + قيادة الآن: تنبيهات المطبات والإشارات والتفتيش والزحمة، ووين رايح وقت القيادة
const fs=require('fs'),assert=require('assert'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const dock=R('js/35-dock.js'),modes=R('js/40-modes.js'),hz=R('js/41-drive-alerts.js'),idx=R('index.html'),cfg=R('js/00-config.js'),w=R('worker/rafiq-ai.js');
assert(dock.includes("['home','nav','الوضع']"),'mode button replaces map button');
assert(modes.includes("drive:DRIVE")&&modes.includes("startDrive()"),'4th option starts driving');
assert(/js\/min\/41-drive-alerts\.js\?v=[0-9a-f]{8}/.test(idx)&&fs.existsSync(__dirname+'/../js/min/41-drive-alerts.js'),'alerts loaded');
for(const k of['traffic_calming','traffic_signals','checkpoint'])assert(hz.includes(k),'overpass '+k);
assert(hz.includes("typeof RafiqConfig==='undefined'"),'const RafiqConfig is not on window');
assert(hz.includes("e.onclick=()=>stopDrive()"),'end button uses the wrapped stopDrive');
assert(cfg.includes('\\/flow\\?[^#]*'),'config allows /flow');
assert(w.includes("'/flow':['GET']")&&w.includes('flowSegmentData'),'worker /flow');
console.log('drive325 ok');
