# بوت واتساب — ميقا موبايل

يستقبل رسائل زبائن المحل على واتساب، ويرد عليها Claude باللهجة الليبية من المعلومات الموجودة في `src/shop.ts` فقط، ويبلّغ الموظف لما الزبون يبي يشتري أو يسأل على حاجة مش مسجّلة.

## تعديل الأجهزة والأسعار

عدّل `src/shop.ts` ثم أعد النشر بـ `npm run deploy`. أي قيمة `null` معناها أن البوت لا يخمّن، ويحوّل السؤال للموظف.

## التركيب

1. **Meta:** من [developers.facebook.com](https://developers.facebook.com) أنشئ تطبيق من نوع Business وأضف له WhatsApp. من صفحة API Setup خذ **Phone Number ID**، ومن App settings > Basic خذ **App Secret**. أنشئ System User في Business Settings، واستخرج له token دائم بصلاحية `whatsapp_business_messaging` و `whatsapp_business_management` (الـ token الموجود في صفحة API Setup مؤقت).
2. **Claude:** مفتاح API من [platform.claude.com](https://platform.claude.com).
3. في `wrangler.jsonc` عبّي `PHONE_NUMBER_ID` و `STAFF_PHONE` (بالصيغة الدولية من غير +).
4. انشر وخزّن المفاتيح. `WHATSAPP_VERIFY_TOKEN` كلمة سر تختارها أنت:

   ```sh
   npm install
   cp .dev.vars.example .dev.vars   # عبّي القيم؛ الملف لا يُرفع على GitHub
   npx wrangler login
   npx wrangler deploy --secrets-file .dev.vars
   ```

5. **Webhook:** في إعدادات WhatsApp > Configuration حط الرابط `https://<رابط الـ worker>/webhook` ونفس كلمة `WHATSAPP_VERIFY_TOKEN`، وفعّل الاشتراك في `messages`.

### تنبيه الموظف

واتساب لا يسمح برسالة نصية عادية إلا خلال 24 ساعة من آخر رسالة بعتها الموظف لرقم البوت. باش التنبيه يوصل ديما، أنشئ قالب (template) من نوع Utility فيه متغير واحد، مثلاً: `زبون يحتاج متابعة: {{1}} الرجاء التواصل معه.` وبعد الموافقة عليه حط اسمه في `STAFF_TEMPLATE`.

## كيف يشتغل

- `src/index.ts`: يتأكد من توقيع Meta ويسلّم الرسالة لمحادثة الزبون.
- `src/conversation.ts`: محادثة مستقلة لكل زبون (Durable Object). ينتظر 3 ثواني ليجمع الرسائل المتتابعة، ويعيد المحاولة لو صار خطأ. حد أقصى 80 رسالة للزبون في اليوم، وتنمسح المحادثة بعد 30 يوم.
- `src/claude.ts` و `src/prompt.ts`: طلب Claude والتعليمات. النموذج يتغيّر من `CLAUDE_MODEL` في `wrangler.jsonc`.
- `src/whatsapp.ts`: قراءة رسائل واتساب والإرسال.

الصور والرسائل الصوتية غير مدعومة حالياً؛ البوت يطلب من الزبون يكتب.

## الاختبار

```sh
npm test
npm run typecheck
```
