# CF-Gemini

پروژه‌ای ماژولار برای راه‌اندازی تونل‌های **VLESS**، **Trojan** و **Shadowsocks** روی بستر **Cloudflare Workers (WebSocket + TLS)** همراه با **پنل مدیریت گرافیکی**، **تولید خودکار لینک اشتراک (Subscription)** و **QR Code** برای دسترسی پایدار به **جمینی (Gemini)**.

ویژگی اصلی این معماری این است که پس از دیپلوی اولیه، نیازی به ویرایش کد برای تطبیق با شرایط شبکه، **DPI** یا وضعیت دسترسی به **جمینی** ندارید؛ مقادیر **Clean IP**، **Proxy IP**، **Port**، **Host/SNI** و وضعیت پروتکل‌ها در **Cloudflare KV** ذخیره و از طریق پنل مدیریت می‌شوند.

---

## روش اول: دیپلوی مستقیم از خود داشبورد کلودفلر

این روش برای زمانی مناسب است که می‌خواهید بدون نصب ابزار خاصی روی سیستم یا اتصال مخزن گیت، سریعاً Worker را بالا بیاورید.

### ۱. ساخت KV Namespace در کلودفلر
1. وارد داشبورد **Cloudflare** شوید و از منوی سمت راست به بخش **Storage & Databases > KV** (یا **Workers & Pages > KV**) بروید.
2. روی **Create** کلیک کنید و یک Namespace با نام دلخواه (مثلاً `CF_GEMINI_KV`) بسازید.
3. پس از ساخت، `Namespace ID` آن را یادداشت کنید.

### ۲. ساخت Worker و اتصال KV
1. به بخش **Workers & Pages** بروید و روی **Create** کلیک کنید.
2. گزینه **Create Worker** را انتخاب کنید، یک نام برای Worker (مثلاً `cf-gemini`) بگذارید و **Deploy** را بزنید.
3. وارد تنظیمات Worker ساخته‌شده شوید و به تب **Settings > Bindings** بروید.
4. یک Binding جدید از نوع **KV Namespace** اضافه کنید:
   * **Variable name:** دقیقاً `CF_GEMINI_KV` قرار دهید.
   * **KV namespace:** همان `CF_GEMINI_KV` که ساختید را انتخاب کنید و ذخیره کنید.
5. *(اختیاری)* در همان بخش **Variables and Secrets** می‌توانید متغیرهای `PANEL_PATH` (مقدار `/panel`) و `SUB_PATH` (مقدار `/sub`) را نیز تنظیم کنید.

### ۳. قرار دادن کد و انتشار (Deploy)
1. وارد بخش **Edit code** (یا **Quick Edit**) در صفحه Worker شوید.
2. فایل‌های ماژولار (`config`، `storage`، `generator`، `panel`، `protocols` و `index.ts`) را در ساختار پروژه قرار دهید و **Deploy** را بزنید.

---

## روش دوم: دیپلوی از مخزن GitHub (پیشنهادی برای نگهداری بلندمدت)

با اتصال ریپوزیتوری `CF-Gemini` به **GitHub**، هر تغییر کد در مخزن به‌صورت خودکار روی Cloudflare Workers منتشر می‌شود.

### ۱. آماده‌سازی مخزن در GitHub و ساخت KV
1. کدهای پروژه `CF-Gemini` را در یک ریپوزیتوری در **GitHub** قرار دهید و مطمئن شوید فایل `wrangler.toml` در ریشه‌ی ریپوزیتوری وجود دارد.
2. در داشبورد کلودفلر، یک **KV Namespace** با نام `CF_GEMINI_KV` بسازید و شناسه (`id`) آن را در فایل `wrangler.toml` در بخش `[[kv_namespaces]]` وارد کنید:
   ```toml
   [[kv_namespaces]]
   binding = "CF_GEMINI_KV"
   id = "YOUR_KV_NAMESPACE_ID"
