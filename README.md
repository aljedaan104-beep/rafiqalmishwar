# رفيق المشوار — تطبيق الجوال (آيفون وأندرويد)

هذا الفرع (`app-native`) فيه مشروع التطبيق الأصلي فقط. **كود التطبيق نفسه** في فرع الموقع `pilot-phase10-20261225`، والبناء ينسخه وقت التجهيز.

- المعرّف: `com.fadaa4.rafiq` — الاسم: رفيق المشوار — Capacitor 9
- الأصل داخل التطبيق: أندرويد `https://rafiqalmishwar.com` · آيفون `capacitor://rafiqalmishwar.com` (لازم تكون في `ALLOWED` بالخادم)
- الميزات الأصلية في `js/39-native.js` (في فرع الموقع): تسجيل المسار بالخلفية، منبهات الصلاة كإشعارات، الشاشة شغالة في القيادة، المشاركة.

## البناء
كل دفع لهذا الفرع يشغّل `.github/workflows/app.yml`:
- **أندرويد:** APK للتجربة دائماً (في Artifacts باسم `rafiq-android`)، وAAB موقّع للمتجر إذا انضافت الأسرار:
  `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- **آيفون:** يتأكد إن المشروع يبني على المحاكي، ويرفع لـ TestFlight إذا انضافت:
  `ASC_KEY_P8_BASE64`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `APPLE_TEAM_ID`

الأسرار تنحط من GitHub ← Settings ← Secrets and variables ← Actions. **لا تنحط في الكود ولا في المحادثة.**

## محلياً
```
npm ci
SITE_DIR=../site node scripts/sync-web.mjs   # ../site = نسخة من فرع الموقع
npx cap sync
```
الأيقونات من `assets/` عن طريق `npx capacitor-assets generate --ios --android`.
