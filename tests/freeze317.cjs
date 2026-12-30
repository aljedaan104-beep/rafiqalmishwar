// 31.9: البحر والطائرات انحذفوا كامل (كانوا مجمّدين في 31.7)
const assert=require('node:assert/strict'),fs=require('node:fs');let n=0;const R=p=>fs.readFileSync(__dirname+'/../'+p,'utf8'),X=p=>fs.existsSync(__dirname+'/../'+p);
for(const f of ['js/37-sea.js','js/38-air.js','js/min/37-sea.js','js/min/38-air.js','data/airports-arab.json'])assert.ok(!X(f),f+' deleted');n++;
const idx=R('index.html');assert.doesNotMatch(idx,/37-sea|38-air|id="fSea"|id="tSea"|\.airv|\.seav|\.wxsea|ancbar|sw-sea|#fAir/);n++;
const all=fs.readdirSync(__dirname+'/../js').filter(f=>f.endsWith('.js')).map(f=>R('js/'+f)).join('\n');
assert.doesNotMatch(all,/seaUnits|seaWx|seaTides|openseamap|World_Ocean|VIEWS\.sea|VIEWS\.air|setView\('air'|setView\('sea'/);n++;
assert.doesNotMatch(R('js/00-config.js'),/\\\/air\\\?|airroute/);n++;
const w=R('worker/rafiq-ai.js');assert.doesNotMatch(w,/'\/air'|'\/airroute'|async function air\(/);n++;
const v=R('js/13-views.js');assert.match(v,/btn\('hFr24','plane','الطائرات حولك'/);n++;
assert.match(R('js/01-core.js'),/if\(LS\.get\('rafiq\.base',''\)==='sea'\)LS\.set\('rafiq\.base','gen'\)/,'old sea users fall back');n++;
console.log('freeze317: '+n+' assertions PASS');
