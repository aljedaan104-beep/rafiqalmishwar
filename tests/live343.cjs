// 34.3 اللايف في الخادم 9.7: التوقيعات، 20 دقيقة، الطرد، حد الحماية الشهري، وكل الطلبات تروح لـ Cloudflare Realtime
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
const {default:w}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(__dirname+'/../worker/rafiq-ai.js')).toString('base64'));
const origin='https://rafiqalmishwar.com',kv=new Map(),calls=[];
const env={REALTIME_APP_ID:'app123',REALTIME_APP_TOKEN:'tok',LIVE_GB:'900',LIVE_KV:{get:async k=>kv.has(k)?kv.get(k):null,put:async(k,v)=>{kv.set(k,v)}}};
let n=0;global.fetch=async(u,o)=>{calls.push([u,o&&o.method,o&&o.body]);assert.ok(String(u).startsWith('https://rtc.live.cloudflare.com/v1/apps/app123/'));assert.equal(o.headers.Authorization,'Bearer tok');
 const p=new URL(u).pathname;let j={};if(p.endsWith('/sessions/new'))j={sessionId:(++n).toString(16).padStart(32,'a')};else if(p.endsWith('/tracks/new'))j={sessionDescription:{type:'answer',sdp:'x'},tracks:[]};else if(/\/sessions\/[a-f0-9]+$/.test(p))j={tracks:[{mid:'0'},{mid:'1'}]};else j={};
 return new Response(JSON.stringify(j),{status:p.endsWith('/sessions/new')?201:200})};
const call=async(body)=>{const r=await w.fetch(new Request('https://w.test/live',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body),duplex:'half'}),env,{waitUntil(){}});return [r.status,await r.json()]};
// بدون إعداد: مقفل
{const r=await w.fetch(new Request('https://w.test/live',{method:'POST',headers:{Origin:origin},body:'{}',duplex:'half'}),{}, {});assert.equal(r.status,503)}
let [s,H]=await call({op:'start',uid:'hosta1'});assert.equal(s,200);assert.ok(H.id&&H.htk&&H.tk&&H.sid);assert.ok(Math.abs(H.dl-Date.now()-1200000)<5000,'20 minutes');
const sha=x=>crypto.createHash('sha256').update(x).digest('base64url');const r1='secret-abc',h1=sha(r1);
[s]=await call({op:'admit',uid:'guest1',id:H.id,dl:H.dl,htk:H.htk,who:'guest2',h:h1});assert.equal(s,403,'only host admits');
let A;[s,A]=await call({op:'admit',uid:'hosta1',id:H.id,dl:H.dl,htk:H.htk,who:'guest1',h:h1});assert.equal(s,200);
[s]=await call({op:'join',uid:'guest9',id:H.id,dl:H.dl,atk:A.atk,r:r1});assert.equal(s,403,'admit ticket is bound to the person');
[s]=await call({op:'join',uid:'guest1',id:H.id,dl:H.dl,atk:A.atk,r:'wrong'});assert.equal(s,403,'needs the secret');
let J;[s,J]=await call({op:'join',uid:'guest1',id:H.id,dl:H.dl,atk:A.atk,r:r1});assert.equal(s,200);assert.ok(J.sid&&J.tk);
[s]=await call({op:'push',uid:'guest1',id:H.id,dl:H.dl,sid:J.sid,tk:J.tk,sdp:{type:'offer',sdp:'v=0'},tracks:[{mid:'0',trackName:'guest1-audio-x'}]});assert.equal(s,200);
[s]=await call({op:'push',uid:'guest1',id:H.id,dl:H.dl,sid:H.sid,tk:J.tk,sdp:{type:'offer',sdp:'v=0'},tracks:[{mid:'0',trackName:'t'}]});assert.equal(s,403,'cannot use another session');
const want=[{uid:'hosta1',sessionId:H.sid,tk:H.tk,trackName:'hosta1-video-a',kind:'video'},{uid:'hosta1',sessionId:H.sid,tk:H.tk,trackName:'hosta1-audio-a',kind:'audio'}];
[s]=await call({op:'pull',uid:'guest1',id:H.id,dl:H.dl,sid:J.sid,tk:J.tk,tracks:want});assert.equal(s,200);
const mk='m:'+new Date().toISOString().slice(0,7),used=+kv.get(mk);assert.ok(used>57e6&&used<59e6,'worst-case bytes counted: '+used); // (350k+40k)/8 * 1200s ≈ 58.5MB
[s]=await call({op:'pull',uid:'guest1',id:H.id,dl:H.dl,sid:J.sid,tk:J.tk,tracks:[{...want[0],tk:'forged'}]});assert.equal(s,400,'forged track refused');
// حد الحماية
kv.set(mk,String(899.99e9));[s]=await call({op:'pull',uid:'guest1',id:H.id,dl:H.dl,sid:J.sid,tk:J.tk,tracks:want});assert.equal(s,429);
[s]=await call({op:'start',uid:'other1'});assert.equal(s,200,'start ok under cap');kv.set(mk,String(900e9));[s]=await call({op:'start',uid:'other1'});assert.equal(s,429,'cap blocks new lives');kv.set(mk,'0');
// الطرد
[s]=await call({op:'kick',uid:'hosta1',id:H.id,dl:H.dl,htk:H.htk,who:'guest1',vsid:J.sid});assert.equal(s,200);
assert.ok(calls.some(c=>String(c[0]).endsWith('/sessions/'+J.sid+'/tracks/close')),'kicked person tracks closed');
[s]=await call({op:'pull',uid:'guest1',id:H.id,dl:H.dl,sid:J.sid,tk:J.tk,tracks:want});assert.equal(s,403,'kicked cannot pull');
[s]=await call({op:'admit',uid:'hosta1',id:H.id,dl:H.dl,htk:H.htk,who:'guest1',h:h1});assert.equal(s,403,'kicked cannot come back');
// الوقت
[s]=await call({op:'pull',uid:'hosta1',id:H.id,dl:Date.now()-1,sid:H.sid,tk:H.tk,tracks:want});assert.equal(s,410,'after 20 minutes nothing works');
[s]=await call({op:'pull',uid:'hosta1',id:H.id,dl:H.dl+600000,sid:H.sid,tk:H.tk,tracks:want});assert.equal(s,403,'cannot extend the time');
// الإنهاء
[s]=await call({op:'end',uid:'hosta1',id:H.id,dl:H.dl,htk:H.htk,sids:[H.sid]});assert.equal(s,200);
const L=JSON.parse(kv.get('l:'+H.id));assert.ok(L.dl<=Date.now());
let A2;[s,A2]=await call({op:'admit',uid:'hosta1',id:H.id,dl:H.dl,htk:H.htk,who:'guest3',h:h1});[s]=await call({op:'join',uid:'guest3',id:H.id,dl:H.dl,atk:A2.atk,r:r1});assert.equal(s,403,'no joining after end');
// /push يقبل ttl
const src=fs.readFileSync(__dirname+'/../worker/rafiq-ai.js','utf8');assert.ok(src.includes("TTL: String(ttl)"));
console.log('live343 ok');
})().catch(e=>{console.error(e);process.exit(1)});
