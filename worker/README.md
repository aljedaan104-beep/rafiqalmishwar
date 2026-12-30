# وسيط المساعد الذكي «رفيق»

هذا الملف (`rafiq-ai.js`) يشتغل على Cloudflare Workers، ويوصّل المساعد في الموقع بـ Claude بدون ما يظهر المفتاح لأحد.

## التركيب (مرة وحدة)
1. Cloudflare › **Workers & Pages** › **Create** › **Create Worker**، سمّه `rafiq-ai` واضغط **Deploy**.
2. **Edit code**، امسح الموجود، والصق محتوى `rafiq-ai.js`، ثم **Deploy**.
3. **Settings** › **Variables and Secrets** › **Add** › النوع **Secret**، الاسم `ANTHROPIC_API_KEY`، والقيمة مفتاحك من console.anthropic.com.
4. انسخ رابط الـ Worker (مثل `https://rafiq-ai.NAME.workers.dev`) وحطه في `AI_URL` داخل `index.html`.

## الحماية
- يقبل الطلبات من rafiqalmishwar.com بس.
- 20 سؤال في الدقيقة لكل جهاز كحد أقصى.
- النموذج ثابت (Claude Haiku 5.5) وطول الرد محدود.
- حط حد صرف شهري من console.anthropic.com › Billing › Limits.

## الإصدار 5: إشعارات «مجموعتي»
- `GET /vapid` يعطي التطبيق المفتاح العام للإشعارات.
- `POST /push` يرسل إشعار دعوة الطلعة مشفّر لجوال المستلم، ويقبل روابط rafiqalmishwar.com بس.
- ما يحتاج أي سرّ جديد: مفتاح الإشعارات يُشتق من السرّ الموجود. (اختياري: سرّ باسم `VAPID_SEED` إذا تبي مفتاح مستقل، وتغييره يلزم الأعضاء يعيدون الانضمام.)
- التحديث: افتح الـ Worker «rafiq» › **Edit code**، امسح الموجود، الصق `rafiq-ai.js` كامل، ثم **Deploy**.

## الإصدار 7: محلات قوقل
- `GET /places?lat=&lng=&k=fuel|fix|mosque|food|pharm|bank|shop|store&r=` يرجع أقرب 20 مكان من Google Places API (New).
- يحتاج سرّ جديد باسم `GOOGLE_PLACES_KEY` (مفتاح مقيّد على Places API (New) بس).
- حد يومي عام `GP_DAY` (اختياري، الافتراضي 160) وحد 60 في اليوم لكل جهاز.
- ما نخزّن نتائج قوقل (شروطهم). التطبيق يحفظها لنفس الجلسة بس.

## الإصدار 8: TomTom
- إذا ما فيه `GOOGLE_PLACES_KEY`، يستخدم `/places` خدمة TomTom Search بسرّ اسمه `TOMTOM_KEY`.
- `GET /tt?z=&x=&y=` يمرر صور خريطة TomTom بالعربي (512 بكسل) بنفس `TOMTOM_KEY`، مع تخزين يوم في Cloudflare وحد يومي `TT_TILES_DAY` (الافتراضي 40000). المفتاح ما يطلع للجوال.
- `GET /trf?z=&x=&y=` (9.3) صور الزحمة الحية من TomTom Traffic Flow بمفتاح `TOMTOM_KEY` (لازم Traffic API مفعّل على المفتاح)، تتخزن دقيقتين، وحد يومي `TRF_TILES_DAY` (الافتراضي 20000).
- `GET /air` (9.2) يسأل adsb.lol وadsb.fi مع بعض ويدمجهم حسب رمز الطائرة، لأن تغطية كل واحد تعتمد على متطوعين. ملاحظة: adsb.fi يرجّع القائمة باسم `aircraft` مو `ac`.
- حد يومي `TT_DAY` (اختياري، الافتراضي 2000؛ المجاني عند TomTom 2,500 طلب يومياً).

## الإصدار 8.1: فحص الخدمات
- `GET /status` يرد `{schema:1,services:{ai,places,gis,push}}`: صح أو خطأ حسب وجود المفاتيح السرية، بدون ما يرسل أي مفتاح ولا يتصل بأي مزود.
