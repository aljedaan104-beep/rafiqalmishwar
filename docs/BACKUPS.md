# النسخ الاحتياطي لرفيق المشوار

## 1) الكود: Git tags

- كل نسخة تنشر لها tag باسم رقمها، مثل `v34.0`.
- سير العمل `backup-tags` يسوّي الـ tag كل يوم من رقم النسخة في فرع النشر `pilot-phase10-20261225`.
- الفروع القديمة `backup-*` تحوّلت إلى tags على نفس الـ commits، والخريطة في `tools/backup-tags.txt`.
- **الاسترجاع:** `git fetch --tags && git checkout v34.0`، أو من صفحة Tags في GitHub تنزّل الملف مضغوط.

## 2) قاعدة البيانات: نسخة مشفّرة كل ليلة في Cloudflare R2

- سير العمل `db-backup` يشتغل كل ليلة الساعة 02:41 بتوقيت الرياض:
  1. يصدّر كل جداول `public` من Supabase بـ `pg_dump`.
  2. يجرّب يسترجعها في قاعدة مؤقتة، ويتأكد إن عدد الجداول نفس المصدر.
  3. يشفّرها بأداة age.
  4. يرفعها إلى الحاوية الخاصة `rafiq-db-backups` في R2.
- **المسارات:** `daily/rafiq-db-YYYY-MM-DD.dump.age` تنحذف بعد 30 يوم، و`monthly/rafiq-db-YYYY-MM.dump.age` تنحذف بعد 365 يوم.
- **المفتاح الخاص** اللي يفك التشفير عند صاحب المشروع بس. ما هو في GitHub ولا في أي مكان ثاني.

### استرجاع القاعدة

1. نزّل الملف من R2: لوحة Cloudflare ← R2 ← `rafiq-db-backups`.
2. فك التشفير. يحتاج age 1.4 أو أحدث، لأن المفتاح من نوع `age1pq`. للتثبيت على ويندوز: `winget install FiloSottile.age`
   `age -d -i rafiq-backup-key.txt -o rafiq.dump rafiq-db-YYYY-MM-DD.dump.age`
3. استرجع في قاعدة جديدة أو مشروع Supabase جديد، ولا تسترجع فوق القاعدة الحية إلا إذا كنت متأكد:
   `pg_restore --no-owner -d "رابط القاعدة" rafiq.dump`
4. **لو كانت قاعدة Postgres عادية مو Supabase،** سوّ الأدوار قبل الاسترجاع:
   `create role anon nologin; create role authenticated nologin; create role service_role nologin;`

### ما ينرفع لـ GitHub

لا تصدير للقاعدة ولا ملفات zip فيها بيانات. النسخ المشفّرة في R2 بس.
