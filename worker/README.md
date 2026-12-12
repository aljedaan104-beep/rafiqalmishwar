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
