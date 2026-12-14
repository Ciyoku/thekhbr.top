# دليل تشغيل ونشر خبر

## ما أُنجز في المشروع

- الموقع مبني بـ Astro وTypeScript وTailwind، ويُنتج صفحات ثابتة في `dist`، ومضبوط على `https://thekhbr.top`.
- إعداد Decap CMS موجود في `public/admin/config.yml`، ويرتبط بمستودع `Ciyoku/thekhbr.top` وفرع `main`، ولوحة الإدارة على `/admin/`.
- عامل OAuth موجود في `cms-auth/`، ومُعدّ للعمل على `auth.thekhbr.top`. سكربت نشره هو `npm run auth:deploy`.
- إعدادات Cloudflare Pages وDNS، تطبيق GitHub OAuth، أسرار OAuth، ونشر العامل تتطلب إعداداً من حساباتك.

## خطوات التنفيذ

1. **ادفع المشروع إلى GitHub**
   - تأكد من وجود أحدث الملفات في مستودع `Ciyoku/thekhbr.top` على فرع `main`؛ عنوان المستودع مهيأ مسبقاً في المشروع.
   - إذا كانت الملفات محلية ولم تُرفع بعد، ادفعها إلى GitHub. ستحتاج لاحقاً إلى صلاحية كتابة على المستودع للحساب الذي ستستخدمه في لوحة الإدارة.

2. **أنشئ موقع Cloudflare Pages واربط النطاق**
   - من Cloudflare Pages أنشئ مشروعاً مرتبطاً بمستودع GitHub `Ciyoku/thekhbr.top`، واجعل فرع الإنتاج `main`.
   - استخدم أمر البناء `npm run build` ومجلد الإخراج `dist`، واضبط متغير البيئة `NODE_VERSION` على `22.23.4`.
   - أضف `thekhbr.top` كنطاق مخصص للمشروع. أضف النطاق إلى Cloudflare ووجّه خوادم الأسماء إليه لدى مسجّل النطاق إذا لم يكن ذلك قد تم. اتبع سجلات DNS التي يعرضها Pages، وانتظر تفعيل شهادة HTTPS.
   - بعد الربط، كل تحديث يُدفع إلى `main` سيطلق بناءً ونشراً تلقائيين.

3. **أنشئ تطبيق GitHub OAuth**
   - من إعدادات GitHub أنشئ OAuth App، واستخدم:
     - **Homepage URL:** `https://auth.thekhbr.top`
     - **Authorization callback URL:** `https://auth.thekhbr.top/callback`
   - احتفظ بـ **Client ID** و**Client secret** لإضافتهما إلى العامل في الخطوة التالية؛ لا تضعهما في ملفات المشروع.

4. **أضف أسرار OAuth وانشر العامل**
   - سجّل الدخول إلى Cloudflare من جذر المشروع: `npx wrangler login`.
   - أضف القيمتين بأوامر Wrangler؛ سيطلب كل أمر القيمة:

     ```sh
     npx wrangler secret put GITHUB_OAUTH_ID --config cms-auth/wrangler.jsonc
     npx wrangler secret put GITHUB_OAUTH_SECRET --config cms-auth/wrangler.jsonc
     ```

   - انشر العامل: `npm run auth:deploy`. يتطلب النطاق `auth.thekhbr.top` أن يكون مضافاً إلى حساب Cloudflare نفسه.
   - الإعداد الحالي يفترض أن مستودع GitHub **عام**. إذا جعلته خاصاً، غيّر `GITHUB_REPO_PRIVATE` إلى `"true"` في `cms-auth/wrangler.jsonc` ثم أعد نشر العامل.

5. **تحقق من الموقع ولوحة الإدارة**
   - افتح `https://thekhbr.top` ثم `https://thekhbr.top/admin/` وسجّل الدخول بحساب GitHub المحدد في `GITHUB_ALLOWED_USERNAME` (حالياً `Ciyoku`)؛ لن تُقبل الحسابات الأخرى حتى لو كان لديها حساب GitHub.
   - جرّب حفظ تعديل محتوى، وتأكد من ظهوره كالتزام في `main`، ثم من اكتمال بناء Pages وظهور التعديل على الموقع.

## تشغيل محلي

يتطلب المشروع Node.js بالإصدار `22.23.4` أو أحدث ضمن السلسلة المطلوبة في `package.json`:

```sh
npm ci
npm run dev
```

للتأكد من نسخة الإنتاج محلياً: `npm run build` ثم `npm run preview`.

## مراجع الإعداد الرسمية

- [ربط Git بـ Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/git-integration/) و[النطاقات المخصصة](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [أسرار Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/secrets/)
- [إنشاء GitHub OAuth App](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)
- [إعداد Decap CMS مع GitHub](https://decapcms.org/docs/github-backend/)
