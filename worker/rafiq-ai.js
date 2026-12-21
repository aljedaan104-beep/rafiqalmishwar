// رفيق المشوار: وسيط المساعد الذكي (Cloudflare Worker)
// يستقبل المحادثة من الموقع، ويضيف تعليمات المساعد، ويرسلها لـ Claude.
// مفتاح Anthropic يُحفظ كـ Secret باسم ANTHROPIC_API_KEY ولا يظهر في الموقع أبداً.
// الإصدار 3: أضيف مسار /gis يقرأ طبقة الكاميرات ونقاط التفتيش من GIS Cloud
// مفتاح GIS Cloud يُحفظ كـ Secret باسم GISCLOUD_API_KEY
// الإصدار 4: POST /gis يضيف بلاغ كاميرا أو نقطة تفتيش من التطبيق إلى الطبقة نفسها

const ALLOWED = ['https://rafiqalmishwar.com', 'https://www.rafiqalmishwar.com'];
const MODEL = 'claude-haiku-5-5';
const MAX_TURN_MSGS = 40;          // أقصى عدد رسائل في الطلب الواحد
const MAX_BODY = 200_000;          // أقصى حجم للطلب بالبايت
const PER_MIN = 20;                // أقصى عدد طلبات لكل جهاز في الدقيقة
const hits = new Map();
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
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
const json = (obj, status, origin) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    if (!ALLOWED.includes(origin)) return new Response('forbidden', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (new URL(req.url).pathname === '/gis') return req.method === 'GET' ? gis(env, origin, ctx) : gisAdd(req, env, origin);
    if (req.method !== 'POST') return json({ error: 'method' }, 405, origin);

    // حد بسيط لكل جهاز في الدقيقة
    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const min = Math.floor(Date.now() / 60000);
    const h = hits.get(ip);
    if (h && h.m === min) { if (++h.n > PER_MIN) return json({ error: 'rate' }, 429, origin); }
    else hits.set(ip, { m: min, n: 1 });
    if (hits.size > 5000) hits.clear();

    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: 'size' }, 413, origin);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: 'json' }, 400, origin); }
    const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_TURN_MSGS) : null;
    const tools = Array.isArray(body.tools) ? body.tools.slice(0, 30) : [];
    if (!messages || !messages.length) return json({ error: 'messages' }, 400, origin);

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
  },
};
