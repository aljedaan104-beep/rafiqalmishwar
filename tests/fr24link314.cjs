const assert=require('node:assert/strict'),fs=require('node:fs');let n=0;
const air=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
const m=air.match(/const fr24Url=(ll=>`[^`]+`);/);assert.ok(m,'fr24Url defined');n++;
const fr24Url=eval(m[1]);
assert.equal(fr24Url([24.7136,46.6753]),'https://www.flightradar24.com/24.71,46.68/9');n++;
assert.equal(fr24Url(['26.4','50.1']),'https://www.flightradar24.com/26.40,50.10/9');n++;
assert.match(air,/id="airFr24" href="\$\{fr24Url\(ll\)\}" target="_blank" rel="noopener"/);n++;
assert.equal((air.match(/flightradar24\.com/g)||[]).length,1,'one link only, no duplicate');n++;
console.log('fr24link314: '+n+' assertions PASS');
