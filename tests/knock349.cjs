// 34.9 دق الباب في الخادم 9.8: صاحب الرحلة يسجّل اشتراكه، ما أحد غيره يغيّره، والطالب يدق فيوصل إشعار، مع حد 20 ثانية
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
const {default:w}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(__dirname+'/../worker/rafiq-ai.js')).toString('base64'));
const origin='https://rafiqalmishwar.com',kv=new Map(),pushes=[];
const env={VAPID_SEED:'test-seed',LIVE_KV:{get:async(k,t)=>kv.has(k)?(t==='json'?JSON.parse(kv.get(k)):kv.get(k)):null,put:async(k,v)=>{kv.set(k,v)},delete:async k=>{kv.delete(k)}}};
global.fetch=async(u,o)=>{pushes.push([String(u),o.headers]);return new Response('',{status:201})};
const ec=crypto.createECDH('prime256v1');ec.generateKeys();
const sub={endpoint:'https://web.push.apple.com/abc',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:crypto.randomBytes(16).toString('base64url')}};
const call=async(body)=>{const r=await w.fetch(new Request('https://w.test/knock',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body),duplex:'half'}),env,{waitUntil(){}});return [r.status,await r.json()]};
let [s,j]=await call({op:'knock',room:'abc123def0',n:'سعد'});assert.equal(s,200);assert.equal(j.none,true,'no owner registered yet');
[s]=await call({op:'reg',room:'BAD!',sub,oks:'x'.repeat(30)});assert.equal(s,400);
[s,j]=await call({op:'reg',room:'abc123def0',sub,oks:'owner-secret-0123456789'});assert.equal(s,200);assert.ok(j.ok);
[s]=await call({op:'reg',room:'abc123def0',sub:{...sub,endpoint:'https://web.push.apple.com/evil'},oks:'someone-else-0123456789'});assert.equal(s,403,'others cannot replace the owner');
[s]=await call({op:'reg',room:'abc123def0',sub:{...sub,endpoint:'https://evil.example/x'},oks:'owner-secret-0123456789'});assert.equal(s,400,'push host allowlist');
[s,j]=await call({op:'knock',room:'abc123def0',n:'سعد<script>'});assert.equal(s,200);assert.ok(j.ok,'pushed');
assert.equal(pushes.length,1);assert.equal(pushes[0][0],sub.endpoint);assert.equal(pushes[0][1].TTL,'1800');
[s,j]=await call({op:'knock',room:'abc123def0',n:'سعد'});assert.equal(j.rate,true,'20s limit');assert.equal(pushes.length,1);
[s]=await call({op:'unreg',room:'abc123def0',oks:'someone-else-0123456789'});assert.equal(s,403);
[s,j]=await call({op:'unreg',room:'abc123def0',oks:'owner-secret-0123456789'});assert.ok(j.ok);assert.equal(kv.has('k:abc123def0'),false);
const r=await w.fetch(new Request('https://w.test/knock',{method:'POST',headers:{Origin:origin},body:'{}',duplex:'half'}),{},{waitUntil(){}});assert.equal(r.status,503,'no KV → off');
console.log('knock349 ok');
})().catch(e=>{console.error(e);process.exit(1)});
