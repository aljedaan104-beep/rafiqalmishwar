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
