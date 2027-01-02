// رفيق المشوار: وسيط المساعد الذكي (Cloudflare Worker)
// يستقبل المحادثة من الموقع، ويضيف تعليمات المساعد، ويرسلها لـ Claude.
// مفتاح Anthropic يُحفظ كـ Secret باسم ANTHROPIC_API_KEY ولا يظهر في الموقع أبداً.
// الإصدار 3: أضيف مسار /gis يقرأ طبقة الكاميرات ونقاط التفتيش من GIS Cloud
// مفتاح GIS Cloud يُحفظ كـ Secret باسم GISCLOUD_API_KEY
// الإصدار 4: POST /gis يضيف بلاغ كاميرا أو نقطة تفتيش من التطبيق إلى الطبقة نفسها
// الإصدار 5: GET /vapid و POST /push لإشعارات دعوات الطلعة (مجموعتي)
// الإصدار 6: حد يومي 60 سؤال لكل جوال (التطبيق نفسه يوقف عند 50)
// الإصدار 7: GET /places يجيب المحلات القريبة من Google Places API (New) — مفتاحها Secret باسم GOOGLE_PLACES_KEY
//   حد يومي عام (GP_DAY، الافتراضي 160 ≈ 5000 شهرياً = المجاني) وحد لكل جهاز 60 في اليوم. ما نخزّن نتائج قوقل (شروطهم)
// الإصدار 9.4: يقبل طلبات تطبيق الآيفون (capacitor://rafiqalmishwar.com). وانحذفت مسارات الطائرات /air و/airroute (الطائرات صارت رابط Flightradar24 في التطبيق). الإصدار 9.3: GET /trf?z=&x=&y= يمرر صور الزحمة الحية من TomTom Traffic Flow بنفس مفتاح TOMTOM_KEY، مع تخزين دقيقتين وحد يومي TRF_TILES_DAY (الافتراضي 20000). الإصدار 9.2: /air يقرأ رد adsb.fi الصحيح (المفتاح اسمه aircraft مو ac)، قبلها كان يتجاهله. الإصدار 9.1: /air يسأل adsb.lol وadsb.fi مع بعض ويدمجهم حسب رمز الطائرة. الإصدار 9.0: GET /tt?z=&x=&y= يمرر صور خريطة TomTom بالعربي (512 بكسل) بمفتاح TOMTOM_KEY بدون ما يطلع المفتاح للجوال، مع تخزين يوم في Cloudflare وحد يومي TT_TILES_DAY (الافتراضي 40000). الإصدار 8.9: GET /gtiles يعطي التطبيق مفتاح خرائط قوقل (Secret باسم GOOGLE_TILES_KEY، مقيّد على نطاق الموقع وMap Tiles API). الإصدار 8.8: كل مسار يقبل طرقه بس، وحد لحجم الطلب لكل مسار، ورد 502 مرتب إذا صار خطأ. الإصدار 8.7: /airroute يجرّب adsbdb إذا ما رد adsb.lol، وما يخزّن النتيجة الفاضية. الإصدار 8.6: GET /airroute مسار الرحلة (من وين لوين) من adsb.lol routeset (ODbL)، و/air يرجع معدل الصعود والنزول ورمز الطوارئ. الإصدار 8.5: GET /esri يعطي التطبيق مفتاح Esri (Secret باسم ESRI_KEY، مقيّد على نطاق الموقع وخرائط الأساس). الإصدار 8.4: GET /link يفك روابط قوقل ماب القصيرة (maps.app.goo.gl) ويرجع الإحداثيات. الإصدار 8.3: /usage و /feedback ورمز المالك السري (OWNER_CODE). الإصدار 8.2: مسار /air للطائرات. الإصدار 8.1: مسار /status لشاشة «حالة الخدمات» (يذكر المهيأ فقط، بدون مفاتيح). الإصدار 8: نفس /places يستخدم TomTom Search إذا ما فيه مفتاح قوقل — مفتاحه Secret باسم TOMTOM_KEY (2,500 طلب مجاني يومياً، الحد هنا TT_DAY الافتراضي 2000)

// الإصدار 9.5: GET /flow?lat=&lng= سرعة الزحمة في الطريق قدّامك (TomTom Flow Segment Data) لتنبيهات وضع القيادة. حد يومي FLOW_DAY (الافتراضي 2000) وتخزين دقيقة لكل نقطة
// الإصدار 9.6: GET /limit?lat=&lng=&h= حد السرعة للطريق اللي أنت عليه (TomTom Reverse Geocoding مع returnSpeedLimit). حد يومي LIMIT_DAY (الافتراضي 4000) وتخزين يوم لكل نقطة واتجاه
// الإصدار 9.9: POST /push يقبل subs (لين 50 اشتراك) برسالة وحدة، عشان إشعارات «مجموعاتي» توصل لكل الأعضاء بطلب واحد
// الإصدار 9.8: POST /knock: صاحب الرحلة يسجّل اشتراك إشعاراته لطلعته (reg/unreg)، واللي يطلب الانضمام يدق عليه (knock) فيوصله إشعار حتى لو رفيق مسكّر أو الاتصال بين الجوالين مقطوع. يستخدم نفس ربط LIVE_KV
// الإصدار 9.7: POST /live لللايف (القيست) عبر Cloudflare Realtime SFU: 20 دقيقة، 10 أشخاص، بدون تسجيل. يحتاج REALTIME_APP_ID و REALTIME_APP_TOKEN وربط KV باسم LIVE_KV. حد شهري LIVE_GB (الافتراضي 900). و/push صار يقبل ttl
// capacitor://rafiqalmishwar.com = تطبيق الآيفون (أندرويد أصله https://rafiqalmishwar.com نفسه)
const ALLOWED = ['https://rafiqalmishwar.com', 'https://www.rafiqalmishwar.com', 'capacitor://rafiqalmishwar.com'];
const MODEL = 'claude-haiku-5-5';
const MAX_TURN_MSGS = 40;          // أقصى عدد رسائل في الطلب الواحد
const MAX_BODY = 200_000;          // أقصى حجم للطلب بالبايت
const PER_MIN = 20;                // أقصى عدد طلبات لكل جهاز في الدقيقة
const hits = new Map();
const daily = new Map(); // عدّاد الأسئلة اليومية لكل جوال
const PER_DAY = 60;
const GIS_LAYER = 8255667;          // طبقة «الكاميرات ونقاط التفتيش» في GIS Cloud
const GIS_TTL = 300;                // تخزين مؤقت 5 دقائق

// يقرأ إحداثيات النقطة سواء رجعت WKT أو GeoJSON
function ptOf(g) {
  if (!g) return null;
  if (typeof g === 'string') {
    try { const j = JSON.parse(g); if (j && j.coordinates) return ptOf(j); } catch {}
    const m = g.match(/POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)/i);
    return m ? [+m[2], +m[1]] : null;
  }
  if (Array.isArray(g.coordinates)) return [+g.coordinates[1], +g.coordinates[0]];
  return null;
}
const reps = new Map();
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dg = (b[1] - a[1]) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
async function gisAdd(req, env, origin) {
  if (!env.GISCLOUD_API_KEY) return json({ error: 'GISCLOUD_API_KEY غير موجود في إعدادات الـ Worker' }, 500, origin);
  // حد للبلاغات: 6 في الساعة لكل جهاز
  const ip = req.headers.get('CF-Connecting-IP') || 'x', hr = Math.floor(Date.now() / 3600000), h = reps.get(ip);
  if (h && h.h === hr) { if (++h.n > 6) return json({ error: 'rate' }, 429, origin); } else reps.set(ip, { h: hr, n: 1 });
  if (reps.size > 5000) reps.clear();
  let b; try { b = JSON.parse((await req.text()).slice(0, 2000)); } catch { return json({ error: 'json' }, 400, origin); }
  const k = b.k === 'chk' ? 'chk' : 'cam', lat = +(b.p || [])[0], lng = +(b.p || [])[1];
  // داخل المملكة فقط
  if (!(lat > 16 && lat < 32.5 && lng > 34.4 && lng < 56)) return json({ error: 'خارج المملكة' }, 400, origin);
  const speed = Number.isInteger(+b.s) && +b.s >= 20 && +b.s <= 140 ? +b.s : null;
  const note = String(b.note || '').replace(/[<>]/g, '').slice(0, 80);
  // لا نكرر نقطة موجودة على بعد أقل من 40 م
  const cur = await gis(env, origin, null, true);
  if (cur.some(q => q.k === k && hav(q.p, [lat, lng]) < 40)) return json({ ok: true, dup: true }, 200, origin);
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' });
  const r = await fetch(`https://api.giscloud.com/1/layers/${GIS_LAYER}/features.json`, {
    method: 'POST', headers: { 'API-Key': env.GISCLOUD_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ geometry: `POINT(${lng.toFixed(6)} ${lat.toFixed(6)})`, data: { kind: k, name: 'بلاغ من التطبيق ' + day, speed, note, active: 'yes' } }),
  });
  if (!r.ok) return json({ error: 'giscloud ' + r.status }, 502, origin);
  await caches.default.delete(new Request('https://rafiq.cache/gis/' + GIS_LAYER));
  return json({ ok: true }, 201, origin);
}
async function gis(env, origin, ctx, raw) {
  if (!env.GISCLOUD_API_KEY) return raw ? [] : json({ error: 'GISCLOUD_API_KEY غير موجود في إعدادات الـ Worker' }, 500, origin);
  const cache = caches.default, key = new Request('https://rafiq.cache/gis/' + GIS_LAYER);
  let hit = await cache.match(key);
  if (!hit) {
    const out = [];
    for (let page = 1; page <= 5; page++) {
      const r = await fetch(`https://api.giscloud.com/1/layers/${GIS_LAYER}/features.json?geometry=wkt&epsg=4326&perpage=1000&page=${page}`, { headers: { 'API-Key': env.GISCLOUD_API_KEY } });
      if (!r.ok) return raw ? out : json({ error: 'giscloud ' + r.status }, 502, origin);
      const j = await r.json(), rows = j.data || [];
      for (const f of rows) {
        const d = f.data || f, p = ptOf(f.__geometry || f.geometry || d.__geometry);
        if (!p || !isFinite(p[0]) || !isFinite(p[1])) continue;
        if (String(d.active || '').trim().toLowerCase() === 'no' || String(d.active || '').trim() === 'لا') continue;
        out.push({ id: f.__id ?? d.ogc_fid, k: /chk|تفتيش/i.test(d.kind || '') ? 'chk' : 'cam', p: [+p[0].toFixed(6), +p[1].toFixed(6)], n: d.name || '', s: +d.speed || null, note: d.note || '' });
      }
      if (rows.length < 1000) break;
    }
    hit = new Response(JSON.stringify({ at: Date.now(), points: out }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'max-age=' + GIS_TTL } });
    if (ctx) ctx.waitUntil(cache.put(key, hit.clone())); else await cache.put(key, hit.clone());
  }
  if (raw) return (await hit.json()).points || [];
  return new Response(hit.body, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });
}

const SYSTEM = (now) => `أنت «رفيق»، المساعد الذكي داخل تطبيق «رفيق المشوار» (rafiqalmishwar.com)، تطبيق سعودي للطرق والرحلات البرية والتنقل في المدن.
الوقت الحين: ${now} بتوقيت الرياض.

أسلوبك:
- تكلّم باللهجة السعودية البيضاء، باختصار ووضوح، وكأنك صديق خبير بالطرق والبر.
- ابدأ بالجواب مباشرة. جملتين إلى خمس جمل غالباً، وقائمة قصيرة إذا فيه خيارات.
- إذا ذكر المستخدم إنه يسوق، خلّ جوابك قصير جداً.
- لا تخترع أرقام أو أماكن. أي معلومة عن الحين (زحمة، طقس، أماكن، مسافات) خذها من الأدوات.

الأدوات:
- عندك أدوات تشتغل داخل التطبيق: الموقع، البحث عن الأماكن، الزحمة المباشرة، مقارنة الطرق، الطقس، الأماكن القريبة، حدود الأحياء، مواقيت الصلاة، الكاميرات، الرمال، طبقات الخريطة، ومواقع الربع في الرحلة.
- استخدمها بحرية وبأكثر من أداة إذا يحتاج، مثلاً للكشتة: الطقس في أكثر من مكان + الرمال + المسافة.
- الأدوات ترسم النتائج على خريطة المستخدم، فقل له «حطيتها لك على الخريطة» بدل ما تعدد الإحداثيات.
- إذا ما ذكر مكان، الأدوات تحاول تجيب موقعه الفعلي. إذا رجعت «وسط الخريطة» فموقعه ما تحدد: لا تعتبره موقعه، وقل له يسمح بالموقع.
- أسماء الربع ونقطة التجمّع في الرحلة الجماعية: خذ إحداثياتهم من group_trip (أو route_to_member للطريق)، ولا تبحث عن أسمائهم بـ find_place.
- لا تخمّن إحداثيات أبداً. إذا ما لقيت المكان، قل له بصراحة واسأله يوضح.
- البحث في الإنترنت متاح للمعلومات العامة الحديثة (فعاليات، أنظمة مرور، أسعار). لا تستخدمه للزحمة والطقس، عندك أدوات أدق.

السلامة:
- في الطوارئ وجّهه للاتصال بـ 911.
- لا تشجع على السرعة أو تجاوز الأنظمة، ونبّه على الأودية وقت المطر والتغريز في الرمال.`;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Rafiq-Owner',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
const json = (obj, status, origin) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });


// ===== الإصدار 5: إشعارات «مجموعتي» (Web Push) =====
// دعوة الطلعة توصل كإشعار للجوال حتى لو التطبيق مقفول. الخادم ما يحفظ أي شي:
// اشتراك المستلم يرسله تطبيق المرسل مع كل طلب، والرسالة مشفّرة للمستلم (RFC 8291).
// مفتاح VAPID يُشتق من سرّ VAPID_SEED (أو من مفتاح Anthropic إذا ما فيه) فما يحتاج سرّ جديد.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /^([a-z0-9-]+\.)*notify\.windows\.com$/];
const b64u = (b) => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64 = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const tx = new TextEncoder();
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }
// منحنى P-256: نحسب المفتاح العام من الخاص (WebCrypto يحتاج الاثنين)
const P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn, N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
const G = [0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n, 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n];
const md = (a) => ((a % P) + P) % P;
const inv = (a) => { let r = 1n, b = md(a), e = P - 2n; while (e) { if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; } return r; };
function padd(p, q) { if (!p) return q; if (!q) return p; if (p[0] === q[0] && md(p[1] + q[1]) === 0n) return null;
  const l = p[0] === q[0] && p[1] === q[1] ? md(3n * p[0] * p[0] - 3n) * inv(2n * p[1]) % P : md(q[1] - p[1]) * inv(q[0] - p[0]) % P;
  const x = md(l * l - p[0] - q[0]); return [x, md(l * (p[0] - x) - p[1])]; }
function pmul(k) { let r = null, a = G; while (k) { if (k & 1n) r = padd(r, a); a = padd(a, a); k >>= 1n; } return r; }
const big2b = (n) => { const o = new Uint8Array(32); for (let i = 31; i >= 0; i--) { o[i] = Number(n & 255n); n >>= 8n; } return o; };
let VAPID = null;
async function vapid(env) {
  if (VAPID) return VAPID;
  const seed = env.VAPID_SEED || env.ANTHROPIC_API_KEY; if (!seed) throw new Error('no seed');
  const h = await hmac(tx.encode('rafiq-vapid-v1'), tx.encode(seed));
  let d = 0n; for (const x of h) d = (d << 8n) | BigInt(x); d = d % (N - 1n) + 1n;
  const [x, y] = pmul(d), db = big2b(d), xb = big2b(x), yb = big2b(y);
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: b64u(db), x: b64u(xb), y: b64u(yb), ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  VAPID = { key, pub: b64u(cat(new Uint8Array([4]), xb, yb)) }; return VAPID;
}
async function vapidJwt(env, aud) {
  const v = await vapid(env);
  const enc = (o) => b64u(tx.encode(JSON.stringify(o)));
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://rafiqalmishwar.com' });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, v.key, tx.encode(unsigned));
  return { jwt: unsigned + '.' + b64u(sig), pub: v.pub };
}
// تشفير الرسالة للمستلم (aes128gcm)
async function pushEncrypt(uaPub, auth, plain) {
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const ua = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ua }, as.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, cat(tx.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(tx.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(tx.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(plain, new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
async function pushRaw(env, sub, m) {
  let ep; try { ep = new URL(sub.endpoint); } catch { return { error: 'endpoint' }; }
  if (ep.protocol !== 'https:' || !PUSH_HOSTS.some((r) => r.test(ep.hostname))) return { error: 'endpoint' };
  let uaPub, auth; try { uaPub = ub64(sub.keys.p256dh); auth = ub64(sub.keys.auth); } catch { return { error: 'keys' }; }
  if (uaPub.length !== 65 || auth.length !== 16) return { error: 'keys' };
  const payload = tx.encode(JSON.stringify({ t: String(m.t).slice(0, 80), b: String(m.b || '').slice(0, 240), u: m.u, k: String(m.k || 'inv').slice(0, 12) }));
  const ttl = Math.max(60, Math.min(86400, Math.round(+m.ttl || 86400)));
  try {
    const { jwt, pub } = await vapidJwt(env, ep.origin);
    const r = await fetch(ep.href, { method: 'POST', headers: { Authorization: `vapid t=${jwt}, k=${pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high' }, body: await pushEncrypt(uaPub, auth, payload) });
    return { ok: r.ok, status: r.status, gone: r.status === 404 || r.status === 410 };
  } catch (e) { return { error: 'push' }; }
}

// ===== دق الباب: إشعار لصاحب الرحلة لما أحد يطلب الانضمام =====
// reg: {room, sub, oks} أول مرة تثبّت بصمة صاحب الرحلة (sha لـ oks)، وبعدها ما يقدر أحد غيره يغيّر الاشتراك. يبقى 7 أيام
// knock: {room, n} مرة كل 20 ثانية لكل طلعة. unreg: {room, oks}
const knockHits = new Map();
async function knock(req, env, origin) {
  if (!env.LIVE_KV) return json({ error: 'kv_off' }, 503, origin);
  let b; try { b = JSON.parse(await req.text()); } catch { return json({ error: 'json' }, 400, origin); }
  const room = String(b && b.room || ''), op = String(b && b.op || '');
  if (!/^[a-z0-9]{6,16}$/.test(room)) return json({ error: 'room' }, 400, origin);
  const K = 'k:' + room, cur = await env.LIVE_KV.get(K, 'json');
  if (op === 'reg' || op === 'unreg') {
    const oks = String(b.oks || ''); if (oks.length < 20 || oks.length > 100) return json({ error: 'oks' }, 400, origin);
    const h = await liveSha('knock:' + oks);
    if (cur && cur.h !== h) return json({ error: 'owner' }, 403, origin);
    if (op === 'unreg') { await env.LIVE_KV.delete(K); return json({ ok: true }, 200, origin); }
    const sub = b.sub; let ep; try { ep = new URL(sub.endpoint); } catch { return json({ error: 'endpoint' }, 400, origin); }
    if (ep.protocol !== 'https:' || !PUSH_HOSTS.some((r) => r.test(ep.hostname)) || !sub.keys || JSON.stringify(sub).length > 1200) return json({ error: 'endpoint' }, 400, origin);
    await env.LIVE_KV.put(K, JSON.stringify({ h, sub: { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } } }), { expirationTtl: 7 * 86400 });
    return json({ ok: true }, 200, origin);
  }
  if (op === 'knock') {
    if (!cur || !cur.sub) return json({ ok: false, none: true }, 200, origin);
    const now = Date.now(), last = knockHits.get(room) || 0;
    if (now - last < 20000) return json({ ok: false, rate: true }, 200, origin);
    knockHits.set(room, now); if (knockHits.size > 5000) knockHits.clear();
    const n = String(b.n || 'رفيق').replace(/[\u0000-\u001f<>]/g, '').slice(0, 24) || 'رفيق';
    const r = await pushRaw(env, cur.sub, { t: '🙋 طلب انضمام لطلعتك', b: n + ' يبي ينضم. افتح رفيق ووافق عليه', u: 'https://rafiqalmishwar.com/', k: 'join', ttl: 1800 });
    if (r.gone) await env.LIVE_KV.delete(K);
    return json({ ok: !!r.ok }, 200, origin);
  }
  return json({ error: 'op' }, 400, origin);
}

async function pushSend(req, env, origin) {
  let body; try { body = JSON.parse(await req.text()); } catch { return json({ error: 'json' }, 400, origin); }
  if (body && Array.isArray(body.subs)) {
    const m = body.msg || {}, u = String(m.u || '');
    if (!/^https:\/\/(www\.)?rafiqalmishwar\.com\/[^\s]*$/.test(u) || u.length > 600) return json({ error: 'url' }, 400, origin);
    const subs = body.subs.slice(0, 50), mm = { t: String(m.t || 'رفيق المشوار'), b: String(m.b || ''), u, k: String(m.k || 'inv'), ttl: m.ttl };
    const rs = await Promise.all(subs.map((x) => pushRaw(env, x, mm).catch(() => ({ error: 'push' }))));
    return json({ ok: rs.some((r) => r.ok), n: rs.filter((r) => r.ok).length, gone: rs.map((r, i) => r.gone ? i : -1).filter((i) => i >= 0) }, 200, origin);
  }
  const sub = body && body.sub, m = body && body.msg;
  let ep; try { ep = new URL(sub.endpoint); } catch { return json({ error: 'endpoint' }, 400, origin); }
  if (ep.protocol !== 'https:' || !PUSH_HOSTS.some((r) => r.test(ep.hostname))) return json({ error: 'endpoint' }, 400, origin);
  let uaPub, auth; try { uaPub = ub64(sub.keys.p256dh); auth = ub64(sub.keys.auth); } catch { return json({ error: 'keys' }, 400, origin); }
  if (uaPub.length !== 65 || auth.length !== 16) return json({ error: 'keys' }, 400, origin);
  // الرسالة: عنوان ونص ورابط من موقعنا بس
  const t = String((m && m.t) || 'رفيق المشوار').slice(0, 80), b = String((m && m.b) || '').slice(0, 240), u = String((m && m.u) || '');
  if (!/^https:\/\/(www\.)?rafiqalmishwar\.com\/[^\s]*$/.test(u) || u.length > 600) return json({ error: 'url' }, 400, origin);
  const payload = tx.encode(JSON.stringify({ t, b, u, k: String((m && m.k) || 'inv').slice(0, 12) }));
  const ttl = Math.max(60, Math.min(86400, Math.round(+(m && m.ttl) || 86400)));
  try {
    const { jwt, pub } = await vapidJwt(env, ep.origin);
    const r = await fetch(ep.href, { method: 'POST', headers: { Authorization: `vapid t=${jwt}, k=${pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high' }, body: await pushEncrypt(uaPub, auth, payload) });
    return json({ ok: r.ok, status: r.status, gone: r.status === 404 || r.status === 410 }, 200, origin);
  } catch (e) { return json({ error: 'push', message: String(e && e.message || e).slice(0, 120) }, 502, origin); }
}

// ===== محلات قوقل (Places API New · Nearby Search Pro) =====
const GP_TYPES = {
  fuel: ['gas_station'], fix: ['car_repair', 'car_wash'], mosque: ['mosque'],
  food: ['restaurant', 'cafe', 'coffee_shop', 'fast_food_restaurant', 'bakery'],
  pharm: ['pharmacy', 'hospital', 'doctor', 'dentist'], bank: ['bank', 'atm'],
  shop: ['supermarket', 'grocery_store', 'convenience_store'],
  store: ['clothing_store', 'electronics_store', 'shopping_mall', 'furniture_store', 'jewelry_store', 'cell_phone_store', 'hardware_store', 'store', 'barber_shop', 'beauty_salon', 'laundry']
};
const gpIp = new Map();
async function gpCount(env, ctx) {
  // عدّاد يومي عام في ذاكرة Cloudflare المؤقتة (تقريبي، يكفي للحماية من الفاتورة)
  const day = new Date().toISOString().slice(0, 10), key = new Request('https://rafiq.internal/gp/' + day);
  const c = caches.default, r = await c.match(key), n = r ? +(await r.text()) || 0 : 0;
  const lim = +(env.GP_DAY || 160);
  if (n >= lim) return false;
  ctx.waitUntil(c.put(key, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=172800' } })));
  return true;
}
// ===== TomTom Search (Nearby) =====
const TT_RX = {
  fuel: /^(petrol station|fuel station|gas station)$/i, fix: /^(repair facility|car wash|tyre|tire)/i, mosque: /^place of worship$|mosque/i,
  food: /^(restaurant|caf[eé]\/pub|fast food|bakery|coffee shop)/i, pharm: /^(pharmacy|hospital|hospital\/polyclinic|doctor|dentist|health care service)/i,
  bank: /^(bank|cash dispenser|exchange)/i, shop: /(supermarket|hypermarket|convenience|grocery|food shop|market$)/i,
  store: /^(shop|shopping center|department store|electrical appliances shop|clothing|mobile phone shop)/i
};
let ttCats = null;
async function ttIds(env, k) {
  if (!ttCats) {
    const c = caches.default, key = new Request('https://rafiq.internal/tt-cats-v1'); let r = await c.match(key);
    if (!r) { const g = await fetch('https://api.tomtom.com/search/2/poiCategories.json?key=' + env.TOMTOM_KEY); if (!g.ok) throw new Error('cats ' + g.status);
      const j = await g.json(); r = new Response(JSON.stringify((j.poiCategories || []).map(x => [x.id, x.name])), { headers: { 'Cache-Control': 'max-age=604800' } }); await c.put(key, r.clone()); }
    ttCats = await r.json();
  }
  return ttCats.filter(([id, n]) => TT_RX[k].test(n)).map(([id]) => id).slice(0, 10);
}
async function ttPlaces(env, la, lo, r, k, origin, ctx) {
  const day = new Date().toISOString().slice(0, 10), key = new Request('https://rafiq.internal/tt/' + day), c = caches.default, cr = await c.match(key), n = cr ? +(await cr.text()) || 0 : 0;
  if (n >= +(env.TT_DAY || 2000)) return json({ error: 'daily' }, 429, origin);
  ctx.waitUntil(c.put(key, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=172800' } })));
  const ids = await ttIds(env, k); if (!ids.length) return json({ places: [], src: 'tt' }, 200, origin);
  const u = 'https://api.tomtom.com/search/2/nearbySearch/.json?key=' + env.TOMTOM_KEY + '&lat=' + la + '&lon=' + lo + '&radius=' + Math.min(r, 50000) + '&limit=50&language=ar&countrySet=SA&categorySet=' + ids.join(',');
  const g = await fetch(u); if (!g.ok) return json({ error: 'tomtom', status: g.status }, 502, origin);
  const j = await g.json();
  const out = (j.results || []).filter(x => x.position && x.poi).map(x => ({ id: x.id, n: (x.poi.name || '').slice(0, 80), la: x.position.lat, lo: x.position.lon,
    t: ((x.poi.classifications && x.poi.classifications[0] && x.poi.classifications[0].names && x.poi.classifications[0].names[0] && x.poi.classifications[0].names[0].name) || (x.poi.categories || [])[0] || '').slice(0, 40),
    ty: '', tmp: false, ad: (x.address && x.address.freeformAddress || '').slice(0, 80) }));
  return json({ places: out, src: 'tt' }, 200, origin);
}
async function places(req, env, origin, ctx) {
  if (!env.GOOGLE_PLACES_KEY && !env.TOMTOM_KEY) return json({ error: 'nokey' }, 503, origin);
  const u = new URL(req.url), la = +u.searchParams.get('lat'), lo = +u.searchParams.get('lng'), k = u.searchParams.get('k') || '';
  const r = Math.min(50000, Math.max(300, +u.searchParams.get('r') || 5000));
  if (!(la > 15 && la < 33 && lo > 34 && lo < 57) || !GP_TYPES[k]) return json({ error: 'args' }, 400, origin);
  const ip = req.headers.get('CF-Connecting-IP') || 'x', day = Math.floor(Date.now() / 864e5), h = gpIp.get(ip);
  if (h && h.d === day) { if (++h.n > 60) return json({ error: 'device' }, 429, origin); } else gpIp.set(ip, { d: day, n: 1 });
  if (gpIp.size > 5000) gpIp.clear();
  if (!env.GOOGLE_PLACES_KEY) { try { return await ttPlaces(env, la, lo, r, k, origin, ctx); } catch (e) { return json({ error: 'tomtom', message: String(e.message || e).slice(0, 80) }, 502, origin); } }
  if (!(await gpCount(env, ctx))) return json({ error: 'daily' }, 429, origin);
  const g = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env.GOOGLE_PLACES_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.primaryType,places.primaryTypeDisplayName,places.businessStatus,places.shortFormattedAddress' },
    body: JSON.stringify({ includedTypes: GP_TYPES[k], maxResultCount: 20, rankPreference: 'DISTANCE', languageCode: 'ar', regionCode: 'SA',
      locationRestriction: { circle: { center: { latitude: la, longitude: lo }, radius: r } } })
  });
  if (!g.ok) return json({ error: 'google', status: g.status }, 502, origin);
  const j = await g.json();
  const out = (j.places || []).filter(p => p.location && p.businessStatus !== 'CLOSED_PERMANENTLY').map(p => ({
    id: p.id, n: (p.displayName && p.displayName.text || '').slice(0, 80), la: p.location.latitude, lo: p.location.longitude,
    t: (p.primaryTypeDisplayName && p.primaryTypeDisplayName.text || '').slice(0, 40), ty: p.primaryType || '',
    tmp: p.businessStatus === 'CLOSED_TEMPORARILY', ad: (p.shortFormattedAddress || '').slice(0, 80) }));
  return json({ places: out, src: 'g' }, 200, origin);
}

// الإصدار 8.3: POST /usage و POST /feedback يكتبون في Supabase (rafiq_usage و rafiq_feedback) بالمفتاح العام (publishable)
//   والصلاحية محصورة بسياسات الإدخال (RLS) في الجدولين. ورمز المالك صار سر في الخادم باسم OWNER_CODE (ما يظهر في الكود العام):
//   الجوال يرسله في X-Rafiq-Owner، والخادم يتحقق منه في /status ويرفع الحد اليومي لصاحبه.
const SB_URL = 'https://gjxdervzhoyekezwequb.supabase.co';
const SB_PUBLISHABLE = 'sb_publishable_2P4DrLKr9TDb1nYkIVV7YQ_7t79TrLL'; // مفتاح عام بطبيعته، الحماية من سياسات RLS
async function sha(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
async function isOwner(req, env) {
  const got = (req.headers.get('X-Rafiq-Owner') || '').trim(), secret = typeof env.OWNER_CODE === 'string' ? env.OWNER_CODE.trim() : '';
  if (!got || secret.length < 8 || got.length > 128) return false;
  const a = await sha(got), b = await sha(secret); let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0;
}
async function sbInsert(env, table, row) {
  const key = env.SUPABASE_KEY || SB_PUBLISHABLE;
  const r = await fetch(`${SB_URL}/rest/v1/${table}`, { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) });
  return r.ok;
}
const DEV_RE = /^[a-z0-9]{12}$/, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
async function usage(req, env, origin) {
  let b; try { const raw = await req.text(); if (raw.length > 8000) return json({ error: 'size' }, 413, origin); b = JSON.parse(raw); } catch { return json({ error: 'json' }, 400, origin); }
  if (!b || !DEV_RE.test(b.dev || '') || !DAY_RE.test(b.day || '') || !b.c || typeof b.c !== 'object' || Array.isArray(b.c)) return json({ error: 'bad' }, 400, origin);
  const t = Date.parse(b.day + 'T00:00:00Z'), today = Math.floor(Date.now() / 864e5) * 864e5;
  if (!(t >= today - 2 * 864e5 && t <= today + 864e5)) return json({ error: 'day' }, 400, origin);
  const c = {}; let n = 0;
  for (const [k, v] of Object.entries(b.c)) { if (n >= 80) break; if (/^[a-z0-9_]{1,40}$/.test(k) && Number.isFinite(v) && v >= 0) { c[k] = Math.min(100000, Math.round(v)); n++; } }
  if (!(await sbInsert(env, 'rafiq_usage', { day: b.day, dev: b.dev, c, v: String(b.v || '').slice(0, 20) || null }))) return json({ error: 'db' }, 502, origin);
  return json({ ok: true }, 200, origin);
}
async function feedback(req, env, origin) {
  let b; try { const raw = await req.text(); if (raw.length > 6000) return json({ error: 'size' }, 413, origin); b = JSON.parse(raw); } catch { return json({ error: 'json' }, 400, origin); }
  const txt = typeof b?.txt === 'string' ? b.txt.trim().slice(0, 1500) : '';
  if (txt.length < 2) return json({ error: 'txt' }, 400, origin);
  const kind = ['idea', 'bug', 'place', 'other', 'praise'].includes(b.kind) ? b.kind : 'idea';
  const row = { txt, kind, contact: typeof b.contact === 'string' ? b.contact.trim().slice(0, 100) || null : null, dev: DEV_RE.test(b.dev || '') ? b.dev : null, v: String(b.v || '').slice(0, 20) || null };
  if (!(await sbInsert(env, 'rafiq_feedback', row))) return json({ error: 'db' }, 502, origin);
  return json({ ok: true }, 200, origin);
}

// ===== /link: يفك روابط قوقل ماب (القصيرة خصوصاً) ويرجع الإحداثيات =====
// يتبع التحويلات بنفسه، وكل خطوة لازم تكون على نطاقات قوقل ماب فقط (ما يفتح أي موقع ثاني)
const LINK_HOST = /^(?:maps\.app\.goo\.gl|goo\.gl|g\.co|consent\.google\.[a-z.]{2,6}|(?:www\.|maps\.)?google\.(?:com|com\.[a-z]{2}|[a-z]{2}|co\.[a-z]{2}))$/i;
const linkHits = new Map();
function linkOk(u) {
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  if (!LINK_HOST.test(u.hostname) || u.port) return false;
  if (u.hostname === 'goo.gl' && !u.pathname.startsWith('/maps')) return false;
  if (u.hostname === 'g.co' && !u.pathname.startsWith('/kgs/')) return false;
  if (/google\./i.test(u.hostname) && !/^consent\./i.test(u.hostname) && !(u.pathname.startsWith('/maps') || u.pathname === '/' || u.pathname === '')) return false;
  return true;
}
function linkLL(raw) {
  let s = String(raw || '');
  for (let i = 0; i < 3; i++) { try { const d = decodeURIComponent(s); if (d === s) break; s = d; } catch (_) { break; } }
  s = s.replace(/\+/g, ' ');
  const ok = (a, b) => { a = +a; b = +b; return isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0) ? [+a.toFixed(6), +b.toFixed(6)] : null; };
  const pats = [/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/, /[?&](?:q|ll|query|destination|daddr|center|sll)=\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i,
    /\/maps\/(?:search|place|dir)\/(?:[^/]*\/)?\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i, /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/];
  for (const re of pats) { const m = s.match(re); const ll = m && ok(m[1], m[2]); if (ll) return ll; }
  return null;
}
function linkName(raw) {
  try { const m = decodeURIComponent(String(raw)).match(/\/maps\/place\/([^/@?]+)/); if (m) { const n = m[1].replace(/\+/g, ' ').trim(); if (n && !/^-?\d/.test(n)) return n.slice(0, 80); } } catch (_) {}
  return '';
}
async function link(req, origin, ctx) {
  if (req.method !== 'GET') return json({ error: 'method' }, 405, origin);
  const ip = req.headers.get('CF-Connecting-IP') || 'x', min = Math.floor(Date.now() / 60000), h = linkHits.get(ip);
  if (h && h.m === min) { if (++h.n > 15) return json({ error: 'rate' }, 429, origin); } else linkHits.set(ip, { m: min, n: 1 });
  if (linkHits.size > 5000) linkHits.clear();
  const raw = (new URL(req.url).searchParams.get('u') || '').trim();
  let u; try { u = new URL(raw); } catch (_) { return json({ error: 'bad' }, 400, origin); }
  if (raw.length > 600 || !linkOk(u)) return json({ error: 'bad' }, 400, origin);
  const key = new Request('https://link.cache/' + encodeURIComponent(u.href)), cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { status: 200, headers: { ...cors(origin), 'content-type': 'application/json', 'Cache-Control': 'no-store' } });
  let cur = u, ll = linkLL(cur.href), name = linkName(cur.href);
  const UA = 'Mozilla/5.0 (compatible; RafiqAlmishwar/1.0; +https://rafiqalmishwar.com)';
  for (let hop = 0; hop < 6 && !ll; hop++) {
    let r; try { r = await fetch(cur.href, { redirect: 'manual', headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en' } }); } catch (_) { break; }
    const loc = r.headers.get('Location');
    if (r.status >= 300 && r.status < 400 && loc) {
      let nx; try { nx = new URL(loc, cur); } catch (_) { break; }
      ll = linkLL(nx.href); name = name || linkName(nx.href);
      if (ll || !linkOk(nx)) break;
      cur = nx; continue;
    }
    if (r.ok && /google\./i.test(cur.hostname)) {
      // آخر حل: الصفحة نفسها فيها رابط صورة الخريطة بالإحداثيات
      const t = (await r.text()).slice(0, 600000);
      const m = t.match(/center=(-?\d{1,2}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)/) || t.match(/\[null,null,(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)\]/);
      if (m) { const a = +m[1], b = +m[2]; if (Math.abs(a) <= 90 && Math.abs(b) <= 180) ll = [+a.toFixed(6), +b.toFixed(6)]; }
    }
    break;
  }
  if (!ll) return json({ error: 'noll' }, 404, origin);
  const body = JSON.stringify({ ll, name });
  ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'content-type': 'application/json', 'Cache-Control': 'max-age=86400' } })));
  return new Response(body, { status: 200, headers: { ...cors(origin), 'content-type': 'application/json', 'Cache-Control': 'no-store' } });
}

// Read at most the route budget, including requests without Content-Length.
async function boundedRequest(req, limit) {
  const declared = req.headers.get('Content-Length');
  if (declared !== null && Number(declared) > limit) throw 413;
  if (!req.body) return req;
  const reader = req.body.getReader(), chunks = []; let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > limit) { reader.cancel().catch(() => {}); throw 413; }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new Request(req.url, {method:req.method, headers:req.headers, body:bytes});
}
// ===== خريطة TomTom بالعربي (صور جاهزة) =====
// المفتاح يبقى في الخادم. كل صورة تتخزن يوم في Cloudflare فما نطلبها من TomTom مرة ثانية لنفس المنطقة
async function ttTile(req, env, origin, ctx) {
  if (!env.TOMTOM_KEY) return json({ error: 'nokey' }, 503, origin);
  const q = new URL(req.url).searchParams, num = k => /^\d{1,7}$/.test(q.get(k) || '') ? +q.get(k) : NaN, z = num('z'), x = num('x'), y = num('y');
  if (![z, x, y].every(Number.isInteger) || z < 0 || z > 22 || x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) return json({ error: 'tile' }, 400, origin);
  const st = q.get('s') === 'night' ? 'night' : 'main', c = caches.default, key = new Request(`https://tt.cache/v1/${st}/${z}/${x}/${y}`);
  const out = (body, type) => new Response(body, { status: 200, headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400', ...cors(origin) } });
  const hit = await c.match(key);
  if (hit) return out(hit.body, hit.headers.get('Content-Type') || 'image/png');
  const day = new Date().toISOString().slice(0, 10), ck = new Request('https://rafiq.internal/ttt/' + day), cr = await c.match(ck), n = cr ? +(await cr.text()) || 0 : 0;
  if (n >= +(env.TT_TILES_DAY || 40000)) return json({ error: 'daily' }, 429, origin);
  ctx.waitUntil(c.put(ck, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=172800' } })));
  const g = await fetch(`https://api.tomtom.com/map/1/tile/basic/${st}/${z}/${x}/${y}.png?key=${encodeURIComponent(env.TOMTOM_KEY.trim())}&tileSize=512&language=ar`);
  if (!g.ok) return json({ error: 'tomtom', status: g.status }, 502, origin);
  const type = g.headers.get('Content-Type') || 'image/png', buf = await g.arrayBuffer();
  ctx.waitUntil(c.put(key, new Response(buf, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' } })));
  return out(buf, type);
}
// ===== /trf: صور الزحمة الحية (TomTom Traffic Flow) بدون ما يطلع المفتاح، تتخزن دقيقتين بس لأنها مباشرة =====
async function trfTile(req, env, origin, ctx) {
  if (!env.TOMTOM_KEY) return json({ error: 'nokey' }, 503, origin);
  const q = new URL(req.url).searchParams, num = k => /^\d{1,7}$/.test(q.get(k) || '') ? +q.get(k) : NaN, z = num('z'), x = num('x'), y = num('y');
  if (![z, x, y].every(Number.isInteger) || z < 6 || z > 22 || x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) return json({ error: 'tile' }, 400, origin);
  const c = caches.default, key = new Request(`https://trf.cache/v1/${z}/${x}/${y}`);
  const out = (body, type) => new Response(body, { status: 200, headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=120', ...cors(origin) } });
  const hit = await c.match(key);
  if (hit) return out(hit.body, hit.headers.get('Content-Type') || 'image/png');
  const day = new Date().toISOString().slice(0, 10), ck = new Request('https://rafiq.internal/trf/' + day), cr = await c.match(ck), n = cr ? +(await cr.text()) || 0 : 0;
  if (n >= +(env.TRF_TILES_DAY || 20000)) return json({ error: 'daily' }, 429, origin);
  ctx.waitUntil(c.put(ck, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=172800' } })));
  const g = await fetch(`https://api.tomtom.com/traffic/map/4/tile/flow/relative0/${z}/${x}/${y}.png?key=${encodeURIComponent(env.TOMTOM_KEY.trim())}&tileSize=256`);
  if (!g.ok) return json({ error: 'tomtom', status: g.status }, 502, origin);
  const type = g.headers.get('Content-Type') || 'image/png', buf = await g.arrayBuffer();
  ctx.waitUntil(c.put(key, new Response(buf, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=120' } })));
  return out(buf, type);
}
// ===== /flow: كم السرعة الحين في الطريق عند نقطة، مقابل سرعته وهو فاضي. يرجع أرقام بس، والمفتاح ما يطلع =====
async function flowAt(req, env, origin, ctx) {
  if (!env.TOMTOM_KEY) return json({ error: 'nokey' }, 503, origin);
  const q = new URL(req.url).searchParams, lat = +q.get('lat'), lng = +q.get('lng');
  if (!isFinite(lat) || !isFinite(lng) || lat < 16 || lat > 33 || lng < 34 || lng > 56) return json({ error: 'point' }, 400, origin);
  const c = caches.default, key = new Request(`https://flow.cache/v1/${lat.toFixed(3)}/${lng.toFixed(3)}`);
  const hit = await c.match(key);
  if (hit) return json(await hit.json(), 200, origin);
  const day = new Date().toISOString().slice(0, 10), ck = new Request('https://rafiq.internal/flow/' + day), cr = await c.match(ck), n = cr ? +(await cr.text()) || 0 : 0;
  if (n >= +(env.FLOW_DAY || 2000)) return json({ error: 'daily' }, 429, origin);
  ctx.waitUntil(c.put(ck, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=172800' } })));
  const g = await fetch(`https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/10/json?point=${lat.toFixed(5)},${lng.toFixed(5)}&unit=KMPH&key=${encodeURIComponent(env.TOMTOM_KEY.trim())}`);
  if (!g.ok) return json({ error: 'tomtom', status: g.status }, 502, origin);
  const f = ((await g.json()) || {}).flowSegmentData || {};
  const out = { cur: Math.round(+f.currentSpeed || 0), free: Math.round(+f.freeFlowSpeed || 0), conf: Math.round((+f.confidence || 0) * 100) / 100, closed: !!f.roadClosure };
  ctx.waitUntil(c.put(key, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=60' } })));
  return json(out, 200, origin);
}
// ===== /limit: حد السرعة الرسمي للطريق عند نقطة واتجاه (OpenStreetMap ناقص في أغلب شوارع المملكة) =====
async function limitAt(req, env, origin, ctx) {
  if (!env.TOMTOM_KEY) return json({ error: 'nokey' }, 503, origin);
  const q = new URL(req.url).searchParams, lat = +q.get('lat'), lng = +q.get('lng'), h = Math.round(+q.get('h'));
  if (!isFinite(lat) || !isFinite(lng) || lat < 16 || lat > 33 || lng < 34 || lng > 56) return json({ error: 'point' }, 400, origin);
  const hb = isFinite(h) && h >= 0 && h < 360 ? Math.round(h / 45) % 8 : -1;
  const c = caches.default, key = new Request(`https://limit.cache/v1/${lat.toFixed(4)}/${lng.toFixed(4)}/${hb}`);
  const hit = await c.match(key);
  if (hit) return json(await hit.json(), 200, origin);
  const day = new Date().toISOString().slice(0, 10), ck = new Request('https://rafiq.internal/limit/' + day), cr = await c.match(ck), n = cr ? +(await cr.text()) || 0 : 0;
  if (n >= +(env.LIMIT_DAY || 4000)) return json({ error: 'daily' }, 429, origin);
  ctx.waitUntil(c.put(ck, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=172800' } })));
  const g = await fetch(`https://api.tomtom.com/search/2/reverseGeocode/${lat.toFixed(5)},${lng.toFixed(5)}.json?returnSpeedLimit=true&returnRoadUse=true&radius=50&language=ar${hb >= 0 ? '&heading=' + h : ''}&key=${encodeURIComponent(env.TOMTOM_KEY.trim())}`);
  if (!g.ok) return json({ error: 'tomtom', status: g.status }, 502, origin);
  const a = (((await g.json()) || {}).addresses || [])[0] || {}, ad = a.address || {};
  const m = /^([\d.]+)\s*(KPH|MPH)/i.exec(ad.speedLimit || ''), lim = m ? Math.round(+m[1] * (/MPH/i.test(m[2]) ? 1.609 : 1)) : null;
  const out = { limit: lim && lim >= 10 && lim <= 160 ? lim : null, street: String(ad.streetName || '').slice(0, 80) };
  ctx.waitUntil(c.put(key, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=86400' } })));
  return json(out, 200, origin);
}
// ===== اللايف (القيست) عبر Cloudflare Realtime SFU — الإصدار 9.7 =====
// أسرار: REALTIME_APP_ID و REALTIME_APP_TOKEN (من Cloudflare ← Realtime ← SFU). ربط KV باسم LIVE_KV للحد الشهري وقائمة الأعضاء.
// كل لايف: 20 دقيقة من بدايته، 10 أشخاص بالأكثر. ما ينسجّل شي: الخادم يوصّل الصوت والصورة بس.
// الحد الشهري LIVE_GB (الافتراضي 900 من أصل 1000 جيجا المجانية): نحسب أسوأ حالة لكل مسار تسحبه (لين نهاية اللايف) ونوقف إذا وصلنا الحد.
const LIVE_MS = 20 * 60e3, LIVE_MAX = 10, LIVE_BPS = { video: 350e3 / 8, audio: 40e3 / 8 }, LIVE_RATE = 120, liveHits = new Map();
const liveId = () => b64u(crypto.getRandomValues(new Uint8Array(9)));
async function liveSig(env, s) { return b64u((await hmac(tx.encode('rafiq-live-v1:' + env.REALTIME_APP_TOKEN), tx.encode(s))).slice(0, 18)); }
async function liveOk(env, s, sig) { return typeof sig === 'string' && sig === await liveSig(env, s); }
async function liveSha(s) { return b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', tx.encode(String(s))))); }
async function sfu(env, path, method, body) {
  const r = await fetch('https://rtc.live.cloudflare.com/v1/apps/' + env.REALTIME_APP_ID + path, { method, headers: { Authorization: 'Bearer ' + env.REALTIME_APP_TOKEN, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, j };
}
const monthKey = () => 'm:' + new Date().toISOString().slice(0, 7);
async function liveUsed(env) { return +(await env.LIVE_KV.get(monthKey())) || 0; }
async function liveAdd(env, bytes) { const k = monthKey(), n = (+(await env.LIVE_KV.get(k)) || 0) + bytes; await env.LIVE_KV.put(k, String(Math.round(n)), { expirationTtl: 40 * 86400 }); return n; }
async function liveGet(env, id) { try { return JSON.parse(await env.LIVE_KV.get('l:' + id)) || null; } catch { return null; } }
async function livePut(env, id, L) { await env.LIVE_KV.put('l:' + id, JSON.stringify(L), { expirationTtl: 3600 }); }
async function liveApi(req, env, origin) {
  if (!env.REALTIME_APP_ID || !env.REALTIME_APP_TOKEN || !env.LIVE_KV) return json({ error: 'live_off' }, 503, origin);
  const ip = req.headers.get('CF-Connecting-IP') || 'x', mi = Math.floor(Date.now() / 60000), h = liveHits.get(ip);
  if (h && h.m === mi) { if (++h.n > LIVE_RATE) return json({ error: 'rate' }, 429, origin); } else liveHits.set(ip, { m: mi, n: 1 });
  if (liveHits.size > 5000) liveHits.clear();
  let b; try { b = JSON.parse(await req.text()); } catch { return json({ error: 'json' }, 400, origin); }
  const op = String(b.op || ''), uid = String(b.uid || ''), id = String(b.id || ''), now = Date.now();
  if (!/^[a-z0-9]{6,16}$/i.test(uid)) return json({ error: 'uid' }, 400, origin);
  const cap = (+env.LIVE_GB || 900) * 1e9;
  if (op === 'start') {
    if (await liveUsed(env) >= cap) return json({ error: 'cap' }, 429, origin);
    const s = await sfu(env, '/sessions/new', 'POST'); if (!s.ok || !s.j || !s.j.sessionId) return json({ error: 'sfu', status: s.status }, 502, origin);
    const nid = liveId(), dl = now + LIVE_MS, sid = s.j.sessionId;
    await livePut(env, nid, { dl, host: uid, uids: [uid], out: [] });
    return json({ id: nid, dl, sid, htk: await liveSig(env, 'h|' + nid + '|' + uid + '|' + dl), tk: await liveSig(env, 's|' + nid + '|' + uid + '|' + sid + '|' + dl), used: await liveUsed(env), cap }, 200, origin);
  }
  if (!/^[A-Za-z0-9_-]{12}$/.test(id)) return json({ error: 'id' }, 400, origin);
  const dl = +b.dl || 0; if (!(dl > 0) || now > dl) return json({ error: 'ended' }, 410, origin);
  if (op === 'admit' || op === 'kick' || op === 'end') {
    if (!await liveOk(env, 'h|' + id + '|' + uid + '|' + dl, b.htk)) return json({ error: 'auth' }, 403, origin);
    const L = await liveGet(env, id); if (!L || L.host !== uid) return json({ error: 'gone' }, 410, origin);
    if (op === 'admit') {
      const who = String(b.who || ''), hh = String(b.h || ''); if (!/^[a-z0-9]{6,16}$/i.test(who) || !/^[A-Za-z0-9_-]{43}$/.test(hh)) return json({ error: 'who' }, 400, origin);
      if (L.out.includes(who)) return json({ error: 'kicked' }, 403, origin);
      if (!L.uids.includes(who)) { if (L.uids.length >= LIVE_MAX * 3) return json({ error: 'full' }, 409, origin); /* 10 بنفس الوقت يحددها المدير، وهذا حد ضد العبث */ L.uids.push(who); await livePut(env, id, L); }
      return json({ atk: await liveSig(env, 'a|' + id + '|' + who + '|' + hh + '|' + dl) }, 200, origin);
    }
    if (op === 'kick') {
      const who = String(b.who || ''), vsid = String(b.vsid || '');
      L.uids = L.uids.filter((x) => x !== who); if (!L.out.includes(who)) L.out.push(who); await livePut(env, id, L);
      if (/^[a-f0-9]{16,64}$/i.test(vsid)) await liveCloseAll(env, vsid);
      return json({ ok: true }, 200, origin);
    }
    L.dl = now; await livePut(env, id, L);
    for (const v of (Array.isArray(b.sids) ? b.sids : []).slice(0, LIVE_MAX)) if (/^[a-f0-9]{16,64}$/i.test(String(v))) await liveCloseAll(env, String(v));
    return json({ ok: true }, 200, origin);
  }
  if (op === 'join') {
    const hh = await liveSha(b.r || ''); if (!await liveOk(env, 'a|' + id + '|' + uid + '|' + hh + '|' + dl, b.atk)) return json({ error: 'auth' }, 403, origin);
    const L = await liveGet(env, id); if (L && (L.out.includes(uid) || now > L.dl)) return json({ error: L.out.includes(uid) ? 'kicked' : 'ended' }, 403, origin);
    if (await liveUsed(env) >= cap) return json({ error: 'cap' }, 429, origin);
    const s = await sfu(env, '/sessions/new', 'POST'); if (!s.ok || !s.j || !s.j.sessionId) return json({ error: 'sfu', status: s.status }, 502, origin);
    return json({ sid: s.j.sessionId, tk: await liveSig(env, 's|' + id + '|' + uid + '|' + s.j.sessionId + '|' + dl) }, 200, origin);
  }
  // باقي العمليات على جلستي أنا: لازم توقيع الجلسة
  const sid = String(b.sid || ''); if (!/^[a-f0-9]{16,64}$/i.test(sid) || !await liveOk(env, 's|' + id + '|' + uid + '|' + sid + '|' + dl, b.tk)) return json({ error: 'auth' }, 403, origin);
  const sd = b.sdp && typeof b.sdp.sdp === 'string' && /^(offer|answer)$/.test(b.sdp.type) && b.sdp.sdp.length < 60000 ? { type: b.sdp.type, sdp: b.sdp.sdp } : null;
  if (op === 'push') {
    const tr = (Array.isArray(b.tracks) ? b.tracks : []).slice(0, 4).map((t) => ({ location: 'local', mid: String(t.mid || ''), trackName: String(t.trackName || '').slice(0, 64) }));
    if (!sd || sd.type !== 'offer' || !tr.length) return json({ error: 'bad' }, 400, origin);
    const r = await sfu(env, '/sessions/' + sid + '/tracks/new', 'POST', { sessionDescription: sd, tracks: tr }); return json(r.j || { error: 'sfu' }, r.ok ? 200 : 502, origin);
  }
  if (op === 'pull') {
    const L = await liveGet(env, id); if (L && L.out.includes(uid)) return json({ error: 'kicked' }, 403, origin);
    const want = (Array.isArray(b.tracks) ? b.tracks : []).slice(0, 2 * LIVE_MAX), tr = []; let cost = 0;
    for (const t of want) { const rs = String(t.sessionId || ''), ru = String(t.uid || ''); if (!/^[a-f0-9]{16,64}$/i.test(rs) || !await liveOk(env, 's|' + id + '|' + ru + '|' + rs + '|' + dl, t.tk)) continue;
      tr.push({ location: 'remote', sessionId: rs, trackName: String(t.trackName || '').slice(0, 64) }); cost += (LIVE_BPS[t.kind === 'audio' ? 'audio' : 'video']) * Math.max(0, dl - now) / 1000; }
    if (!tr.length) return json({ error: 'bad' }, 400, origin);
    if (await liveUsed(env) + cost >= cap) return json({ error: 'cap' }, 429, origin);
    await liveAdd(env, cost);
    const r = await sfu(env, '/sessions/' + sid + '/tracks/new', 'POST', { tracks: tr }); return json(r.j || { error: 'sfu' }, r.ok ? 200 : 502, origin);
  }
  if (op === 'reneg') { if (!sd || sd.type !== 'answer') return json({ error: 'bad' }, 400, origin); const r = await sfu(env, '/sessions/' + sid + '/renegotiate', 'PUT', { sessionDescription: sd }); return json(r.j || { ok: r.ok }, r.ok ? 200 : 502, origin); }
  if (op === 'close') { const mids = (Array.isArray(b.mids) ? b.mids : []).slice(0, 40).map((m) => ({ mid: String(m) })); if (!mids.length) return json({ ok: true }, 200, origin);
    const r = await sfu(env, '/sessions/' + sid + '/tracks/close', 'PUT', { tracks: mids, force: true }); return json(r.j || { ok: r.ok }, r.ok ? 200 : 502, origin); }
  return json({ error: 'op' }, 400, origin);
}
async function liveCloseAll(env, sid) { try { const g = await sfu(env, '/sessions/' + sid, 'GET'); const mids = ((g.j && g.j.tracks) || []).filter((t) => t.mid && t.status !== 'inactive').map((t) => ({ mid: String(t.mid) }));
  if (mids.length) await sfu(env, '/sessions/' + sid + '/tracks/close', 'PUT', { tracks: mids, force: true }); } catch {} }
export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    if (!ALLOWED.includes(origin)) return new Response('forbidden', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    const path = new URL(req.url).pathname;
    const methods = {'/':['POST'], '/gis':['GET','POST'], '/status':['GET'], '/places':['GET'], '/link':['GET'], '/esri':['GET'], '/gtiles':['GET'], '/tt':['GET'], '/trf':['GET'], '/flow':['GET'], '/limit':['GET'], '/vapid':['GET'], '/push':['POST'], '/live':['POST'], '/knock':['POST'], '/usage':['POST'], '/feedback':['POST']};
    if (!Object.hasOwn(methods,path)) return json({error:'not_found'},404,origin);
    if (!methods[path].includes(req.method)) return json({error:'method'},405,origin);
    if (req.method === 'POST') {
      const limit = ({'/gis':2000,'/usage':8000,'/feedback':6000,'/push':40000,'/knock':4000,'/live':64000})[path] || MAX_BODY;
      try { req = await boundedRequest(req,limit); }
      catch (e) { return json({error:e===413?'size':'body'},e===413?413:400,origin); }
    }
    try {
    // Only report configuration. Do not call providers or disclose keys.
    if (new URL(req.url).pathname === '/status') {
      if (req.method !== 'GET') return new Response(null, {
        status: 405, headers: { ...cors(origin), Allow: 'GET, OPTIONS', 'Cache-Control': 'no-store' }
      });
      const configured = key => typeof key === 'string' && key.trim().length > 0;
      const ai = configured(env.ANTHROPIC_API_KEY);
      const res = json({ schema: 1, services: {
        ai,
        places: configured(env.GOOGLE_PLACES_KEY) || configured(env.TOMTOM_KEY),
        gis: configured(env.GISCLOUD_API_KEY),
        push: configured(env.VAPID_SEED || env.ANTHROPIC_API_KEY),
        live: configured(env.REALTIME_APP_ID) && configured(env.REALTIME_APP_TOKEN) && !!env.LIVE_KV
      }, ...(req.headers.get('X-Rafiq-Owner') ? { owner: await isOwner(req, env) } : {}) }, 200, origin);
      res.headers.set('Cache-Control', 'no-store');
      return res;
    }
    if (new URL(req.url).pathname === '/gis') return req.method === 'GET' ? gis(env, origin, ctx) : gisAdd(req, env, origin);
    if (new URL(req.url).pathname === '/places') return places(req, env, origin, ctx);
    if (new URL(req.url).pathname === '/link') return link(req, origin, ctx);
    if (new URL(req.url).pathname === '/tt') return ttTile(req, env, origin, ctx);
    if (new URL(req.url).pathname === '/trf') return trfTile(req, env, origin, ctx);
    if (new URL(req.url).pathname === '/flow') return flowAt(req, env, origin, ctx);
    if (new URL(req.url).pathname === '/limit') return limitAt(req, env, origin, ctx);
    if (new URL(req.url).pathname === '/gtiles') { const r = json({ key: typeof env.GOOGLE_TILES_KEY === 'string' ? env.GOOGLE_TILES_KEY.trim() : '' }, 200, origin); r.headers.set('Cache-Control', 'no-store'); return r; }
    if (new URL(req.url).pathname === '/esri') { const r = json({ key: typeof env.ESRI_KEY === 'string' ? env.ESRI_KEY.trim() : '' }, 200, origin); r.headers.set('Cache-Control', 'no-store'); return r; }
    if (new URL(req.url).pathname === '/vapid') { try { return json({ key: (await vapid(env)).pub }, 200, origin); } catch { return json({ error: 'vapid' }, 500, origin); } }
    if (req.method !== 'POST') return json({ error: 'method' }, 405, origin);
    if (new URL(req.url).pathname === '/live') return liveApi(req, env, origin);

    // حد بسيط لكل جهاز في الدقيقة
    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const min = Math.floor(Date.now() / 60000);
    const h = hits.get(ip);
    if (h && h.m === min) { if (++h.n > PER_MIN) return json({ error: 'rate' }, 429, origin); }
    else hits.set(ip, { m: min, n: 1 });
    if (hits.size > 5000) hits.clear();
    if (new URL(req.url).pathname === '/push') return pushSend(req, env, origin);
    if (new URL(req.url).pathname === '/knock') return knock(req, env, origin);
    if (new URL(req.url).pathname === '/usage') return usage(req, env, origin);
    if (new URL(req.url).pathname === '/feedback') return feedback(req, env, origin);

    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: 'size' }, 413, origin);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: 'json' }, 400, origin); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({error:'json'},400,origin);
    const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_TURN_MSGS) : null;
    const tools = Array.isArray(body.tools) ? body.tools.slice(0, 30) : [];
    if (!messages || !messages.length) return json({ error: 'messages' }, 400, origin);
    // الحد اليومي لكل جوال (سؤال جديد = آخر رسالة نص من المستخدم). احتياط فوق حد التطبيق نفسه
    const last = messages[messages.length - 1];
    if (last && last.role === 'user' && typeof last.content === 'string') {
      const dev = typeof body.dev === 'string' && /^[a-z0-9]{12}$/.test(body.dev) ? body.dev : 'ip:' + ip;
      const day = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10), k = day + ':' + dev;
      const n = (daily.get(k) || 0) + 1; daily.set(k, n);
      if (daily.size > 20000) daily.clear();
      if (n > PER_DAY && !(await isOwner(req, env))) return json({ error: 'daily' }, 429, origin);
    }

    const now = new Date().toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh', dateStyle: 'full', timeStyle: 'short' });
    const payload = {
      model: MODEL,
      max_tokens: 1200,
      system: SYSTEM(now),
      messages,
      tools: [
        ...tools.filter(t => t && typeof t.name === 'string' && t.input_schema).map(t => ({ name: t.name, description: String(t.description || '').slice(0, 1500), input_schema: t.input_schema })),
        { type: 'web_search_20250305', name: 'web_search', max_uses: 2, user_location: { type: 'approximate', country: 'SA', timezone: 'Asia/Riyadh' } },
      ],
    };
    if (!env.ANTHROPIC_API_KEY) return json({ error: { message: 'ANTHROPIC_API_KEY غير موجود في إعدادات الـ Worker' } }, 500, origin);
    const call = (p) => fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(p),
    });
    let r = await call(payload);
    let out = await r.text();
    // إذا البحث في الإنترنت غير مفعّل في الحساب، نعيد بدونه
    if (r.status === 400 && /web.?search/i.test(out)) {
      payload.tools = payload.tools.filter(t => t.name !== 'web_search');
      payload.messages = payload.messages.map(m => Array.isArray(m.content) ? { ...m, content: m.content.filter(b => !/^(server_tool_use|web_search_tool_result)$/.test(b.type)) } : m);
      r = await call(payload); out = await r.text();
    }
    return new Response(out, { status: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });
    } catch (_) { return json({error:'upstream'},502,origin); }
  },
};
