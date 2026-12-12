// رفيق المشوار: وسيط المساعد الذكي (Cloudflare Worker)
// يستقبل المحادثة من الموقع، ويضيف تعليمات المساعد، ويرسلها لـ Claude.
// مفتاح Anthropic يُحفظ كـ Secret باسم ANTHROPIC_API_KEY ولا يظهر في الموقع أبداً.
// الإصدار 2

const ALLOWED = ['https://rafiqalmishwar.com', 'https://www.rafiqalmishwar.com'];
const MODEL = 'claude-haiku-5-5';
const MAX_TURN_MSGS = 40;          // أقصى عدد رسائل في الطلب الواحد
const MAX_BODY = 200_000;          // أقصى حجم للطلب بالبايت
const PER_MIN = 20;                // أقصى عدد طلبات لكل جهاز في الدقيقة
const hits = new Map();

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
- إذا ما ذكر مكان، الأدوات تستخدم موقعه أو وسط الخريطة.
- البحث في الإنترنت متاح للمعلومات العامة الحديثة (فعاليات، أنظمة مرور، أسعار). لا تستخدمه للزحمة والطقس، عندك أدوات أدق.

السلامة:
- في الطوارئ وجّهه للاتصال بـ 911 وزر SOS في التطبيق.
- لا تشجع على السرعة أو تجاوز الأنظمة، ونبّه على الأودية وقت المطر والتغريز في الرمال.`;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
const json = (obj, status, origin) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (!ALLOWED.includes(origin)) return new Response('forbidden', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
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
