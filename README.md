# خبر — TheKhbr

موقع عربي ثابت للمعرفة والتصميم والمشاريع، مبني بـ Astro وTypeScript وTailwind CSS. الواجهة العامة لا تستخدم React ولا تعمل عبر SSR؛ ملفات HTML تُبنى مسبقاً إلى `dist/`. يستخدم Decap CMS لوحة الإدارة تحت `/admin`، ويُحفظ المحتوى في ملفات Markdown وJSON داخل المستودع.

## التطوير المحلي

```sh
npm ci
npm run dev
```

يفتح الموقع عادةً على `http://localhost:4321`. لإنتاج الملفات الثابتة محلياً:

```sh
npm run build
npm run preview
```

تُعرّف مجموعات المشاريع والمقالات والتصنيفات وصفحات الرئيسية و«عن خبر» في `src/content.config.ts`. الخطوط المحلية محفوظة في `public/fonts`، والصور التي يرفعها Decap توضع في `public/uploads`.

## لوحة Decap والمصادقة

إعداد اللوحة في `public/admin/config.yml` مربوط بالمستودع `Ciyoku/thekhbr.top` والفرع `main`. عامل OAuth يسمح فقط لحساب GitHub المحدد في `GITHUB_ALLOWED_USERNAME` (حالياً `Ciyoku`) بإكمال تسجيل الدخول؛ ويجب أن يملك هذا الحساب صلاحية الكتابة إلى المستودع. تحفظ اللوحة التغييرات مباشرة في `main`، وبعد ربط Cloudflare Pages بـ GitHub سيؤدي كل commit إلى بناء ونشر جديد.

أسماء الحقول والمحتوى في اللوحة عربية، بينما بعض عناصر واجهة Decap العامة تظهر بالإنجليزية لعدم توفر ترجمة عربية مدمجة في الإصدار الحالي.

تتطلب مصادقة GitHub OAuth Worker منفصلاً عن الموقع الثابت:

1. أنشئ GitHub OAuth App واجعل عنوان الصفحة `https://auth.thekhbr.top` وعنوان callback `https://auth.thekhbr.top/callback`.
2. أضف `GITHUB_OAUTH_ID` و`GITHUB_OAUTH_SECRET` إلى أسرار Worker في Cloudflare.
3. أو أضفهما من الطرفية بالأمرين `npx wrangler secret put GITHUB_OAUTH_ID --config cms-auth/wrangler.jsonc` و`npx wrangler secret put GITHUB_OAUTH_SECRET --config cms-auth/wrangler.jsonc`.
4. انشره بالأمر `npm run auth:deploy` من جذر المستودع.
5. إذا كان المستودع خاصاً، غيّر `GITHUB_REPO_PRIVATE` إلى `true` في `cms-auth/wrangler.jsonc` ثم أعد نشر Worker.

لا تحفظ أسرار OAuth في المستودع. يتضمن `cms-auth/README.md` تفاصيل إعداد Worker المحلي والنشر.

## Cloudflare Pages

اربط مشروع Pages بالمستودع `Ciyoku/thekhbr.top`، واختر الفرع `main`، واضبط أمر البناء على `npm run build` ومجلد المخرجات على `dist`. يثبت `.nvmrc` إصدار Node.js `22.23.4` المتوافق مع Astro. أضف `thekhbr.top` كنطاق مخصص في إعدادات Pages، وتأكد من أن منطقة DNS موجودة في حساب Cloudflare نفسه الذي ينشر Worker.

## المحتوى الافتتاحي

محتوى المشاريع الموجود أمثلة توضيحية وليست ادعاءً بأعمال منجزة؛ يمكن استبداله أو حذفه من اللوحة. المقالات الافتتاحية أصلية وقابلة للتحرير.
