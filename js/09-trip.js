// رفيق المشوار: الرحلة المباشرة ودعوة الربع
// ================= الرحلة المباشرة =================
const BROKERS=RafiqConfig.brokers;
const COLORS=['#ff7a3d','#0fb38f','#3d8bff','#e0a91b','#d35bd0','#5fb836','#ff4f6d','#18b6d6'];
const te=new TextEncoder(),td=new TextDecoder();
const b64u=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
const rnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('');
let myId=LS.get('rafiq.uid','');if(!myId){myId=rnd(10);LS.set('rafiq.uid',myId)}
const myColor=COLORS[[...myId].reduce((s,c)=>s+c.charCodeAt(0),0)%COLORS.length];
/* ===== مشاركة الموقع المباشر بموافقة صاحب المجموعة (الإصدار 3) =====
   الرابط فيه: رقم الغرفة + مفتاح «غرفة الانتظار» + بصمة مفتاح صاحب المجموعة.
   مفتاح الانتظار يكفي بس لطلب الانضمام وقراءة اسم الرحلة. المواقع والوجهة والنقاط مشفّرة بـ«مفتاح المجموعة»
   اللي يرسله صاحب المجموعة لكل عضو يوافق عليه، مشفّراً له وحده (ECDH). ولما يطرد أحد، يتغيّر مفتاح المجموعة للباقين. */
const live={room:null,keyStr:null,lk:null,gk:null,gkStr:null,ep:0,fp:'',opub:null,opubJ:null,oid:'',me:null,meJ:null,priv:null,
  state:'none',roster:new Map(),reqs:new Map(),rej:new Set(),inv:new Map(),ic:'',raw:new Map(),grantRaw:null,
  cli:null,status:'off',members:new Map(),joined:false,owner:false,title:'',by:'',sending:true,sos:false,lastSent:0,lastSentPos:null,dest:null,destMk:null,picking:false,wake:null,keepAwake:false,pend:{},pois:new Map(),pickPoi:false};
let roomEpoch=0; // invalidates work started by a previous room
const roomBase=room=>RafiqConfig.topicRoot+'/v3/'+room;
const base=()=>roomBase(live.room);
async function aesE(k,o){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,te.encode(JSON.stringify(o))));const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);return b64u(out)}
async function aesD(k,s){const b=ub64(s);return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))))}
const impAes=raw=>crypto.subtle.importKey('raw',typeof raw==='string'?ub64(raw):raw,'AES-GCM',false,['encrypt','decrypt']);
// بيانات المجموعة: مفتاح المجموعة + رقم نسخته
async function enc(o){if(!live.gk)throw 0;return 'E'+live.ep+'.'+await aesE(live.gk,o)}
async function dec(s){const m=/^E(\d+)\.(.+)$/.exec(s);if(!m||+m[1]!==live.ep||!live.gk)throw 0;return aesD(live.gk,m[2])}
// غرفة الانتظار: مفتاح الرابط
const encL=o=>aesE(live.lk,o),decL=s=>aesD(live.lk,s);
// مفاتيح الأجهزة (ECDH) والبصمة
const ECDH={name:'ECDH',namedCurve:'P-256'};
const newPair=()=>crypto.subtle.generateKey(ECDH,true,['deriveKey']);
const expJ=k=>crypto.subtle.exportKey('jwk',k);
const impPub=j=>crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:j.x,y:j.y,ext:true},ECDH,false,[]);
const impPriv=j=>crypto.subtle.importKey('jwk',j,ECDH,false,['deriveKey']);
const pairKey=(priv,pub)=>crypto.subtle.deriveKey({name:'ECDH',public:pub},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
async function fpOf(j){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode(j.x+'.'+j.y)));return b64u(h.slice(0,12))}
// رابط الدعوة: يصنعه مدير الرحلة بس، وكل رابط لشخص واحد (لو انتقل لغيره ينرفض تلقائياً)
function newInvite(f,m){const c=rnd(10);live.inv.set(c,f?{t:Date.now(),by:'',f}:m?{t:Date.now(),by:'',m:1}:{t:Date.now(),by:''});saveTrip();return c}
const inviteUrl=(f)=>location.origin+location.pathname+'#g='+live.room+'.'+live.keyStr+'.'+live.fp+'.'+newInvite(f);
// رابط لأكثر من شخص (يُرسل في دردشة المجموعة): كل واحد يحتاج موافقة صاحب الرحلة
const inviteUrlMulti=()=>location.origin+location.pathname+'#g='+live.room+'.'+live.keyStr+'.'+live.fp+'.'+newInvite(null,1);window.inviteUrlMulti=inviteUrlMulti;
const inviteMsg=(u)=>`${myName()||'ربعك'} يدعوك لرحلة «${live.title||'طلعة'}»${live.dest?' · الوجهة: '+live.dest.n:''}\nافتح الرابط واطلب الانضمام، ولما أوافق بتشوف مواقعنا على الخريطة مباشرة:\n${u||inviteUrl()}`;
// ===== دعوة الربع بالصوت: دفتر أرقام الربع + قائمة إرسال (ضغطة وحدة لكل شخص) =====
let crew=LSj('rafiq.crew',[]);if(!Array.isArray(crew))crew=[];
const saveCrew=()=>LS.set('rafiq.crew',JSON.stringify(crew.slice(0,80)));
const normPh=p=>{let d=String(p||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);
  if(d.startsWith('05')&&d.length===10)d='966'+d.slice(1);else if(d.startsWith('5')&&d.length===9)d='966'+d;return d.length>=10&&d.length<=15?d:''};
const crewFind=n=>{const k=normAr(n);if(!k)return null;return crew.find(c=>normAr(c.n)===k)||crew.find(c=>{const a=normAr(c.n);return a.length>2&&k.length>2&&(a.includes(k)||k.includes(a))})||null};
function crewSave(n,p){const ph=normPh(p);n=String(n||'').trim().slice(0,24);if(!n||!ph)return false;const c=crew.find(x=>normAr(x.n)===normAr(n));if(c)c.p=ph;else crew.unshift({n,p:ph});saveCrew();return true}
