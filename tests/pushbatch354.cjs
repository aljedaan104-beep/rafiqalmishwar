// 35.5 الخادم 9.9: /push بعدة اشتراكات برسالة وحدة (مجموعاتي)
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
const {default:w}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(__dirname+'/../worker/rafiq-ai.js')).toString('base64'));
const sent=[];global.fetch=async(u)=>{sent.push(String(u));return new Response('',{status:String(u).endsWith('/gone')?410:201})};
const mk=e=>{const ec=crypto.createECDH('prime256v1');ec.generateKeys();return{endpoint:'https://web.push.apple.com/'+e,keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:crypto.randomBytes(16).toString('base64url')}}};
const call=async b=>{const r=await w.fetch(new Request('https://w.test/push',{method:'POST',headers:{Origin:'https://rafiqalmishwar.com','Content-Type':'application/json'},body:JSON.stringify(b),duplex:'half'}),{VAPID_SEED:'s'},{waitUntil(){}});return[r.status,await r.json()]};
let [s,j]=await call({subs:[mk('a'),mk('b'),mk('gone'),{endpoint:'https://evil.x/y',keys:{}}],msg:{t:'💬',b:'x',u:'https://rafiqalmishwar.com/#k=1',k:'chat'}});
assert.equal(s,200);assert.equal(j.n,2);assert.deepEqual(j.gone,[2]);assert.equal(sent.length,3,'bad host skipped');
[s]=await call({subs:[mk('a')],msg:{u:'https://evil.example/'}});assert.equal(s,400,'url must be ours');
const many=Array.from({length:60},(_,i)=>mk('m'+i));sent.length=0;[s,j]=await call({subs:many,msg:{u:'https://rafiqalmishwar.com/'}});assert.equal(sent.length,50,'max 50');
console.log('pushbatch ok')})().catch(e=>{console.error(e);process.exit(1)});
