# متجر ميقا موبايل بعدّاد زيارات

نسخة من المتجر تشتغل على Cloudflare Workers، ومعاها صفحة زيارات خاصة على `/stats`.

## شن يتحسب

- الزيارات: مرة لكل جلسة، والتحديث ما ينحسبش.
- الزوار: عدد تقريبي للأجهزة المختلفة في اليوم.
- فتح تفاصيل كل جهاز، والإضافة للسلة، وضغطات زر واتساب.

ما ينحفظ لا اسم ولا رقم ولا عنوان IP. اليوم بتوقيت طرابلس.

## النشر

```bash
npm install
npx wrangler login
npx wrangler secret put STATS_PASSWORD   # كلمة سر طويلة لصفحة الزيارات
npm run deploy
```

لو طلب منك `secret put` ينشئ الـ Worker، وافق. بعد النشر يطلع لك رابط المتجر، وصفحة الزيارات على نفس الرابط وبعده `/stats`.

## تعديل الأسعار

لوحة المالك تشتغل على claude.ai بس. هني الأسعار في `public/index.html` داخل `<script id="data">`، وبعد التعديل: `npm run deploy`.

## التجربة

```bash
cp .dev.vars.example .dev.vars   # واكتب فيه كلمة سر للتجربة
npm run dev
npm test
npm run typecheck
```
