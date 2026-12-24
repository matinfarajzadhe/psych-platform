# پلتفرم آگاه — نسخه فارسی

مخزن توسعه پلتفرم ارزیابی شخصیت، خودشناسی و رشد فردی. سند مرجع در [docs/MASTER_PROMPT.md](docs/MASTER_PROMPT.md)، قرارداد اجرای آزمون در [docs/ASSESSMENT_API.md](docs/ASSESSMENT_API.md) و وضعیت اجرایی در [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) قرار دارد.

## پیش‌نیازها
- Node.js 22+
- PostgreSQL 15+
- npm

## راه‌اندازی محلی
1. فایل `.env.example` را به `.env` کپی کنید.
2. مقدار `DATABASE_URL` را برای PostgreSQL محلی تنظیم کنید.
3. برای آزمایش OTP بدون پنل پیامکی، فقط در محیط توسعه این دو مقدار را تنظیم کنید:
   ```env
   SMS_PROVIDER="console"
   OTP_DEV_MODE="true"
   ```
   در حالت توسعه، کد در ترمینال سرور نمایش داده می‌شود و در صورت فعال بودن صریح `OTP_DEV_MODE` در پاسخ درخواست نیز برگردانده می‌شود. این تنظیمات را در production فعال نکنید.
4. نصب وابستگی‌ها:
   ```bash
   npm install
   ```
5. تولید Prisma Client، اجرای migration و seed:
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
6. اجرای سایت:
   ```bash
   npm run dev
   ```

این پروژه از Next.js 16 و Prisma 7 استفاده می‌کند. Prisma 7 از Driver Adapter برای PostgreSQL استفاده می‌کند و پیکربندی CLI در `prisma.config.ts` قرار دارد. خروجی Prisma Client در `src/generated/prisma` تولید می‌شود و نباید به‌صورت دستی ویرایش یا commit شود.

## فرمان‌ها
- `npm run dev`: توسعه محلی
- `npm run build`: ساخت production
- `npm run typecheck`: بررسی TypeScript
- `npm test`: تست‌های واحد
- `npm run lint`: بررسی ESLint
- `npm run db:generate`: تولید Prisma Client
- `npm run db:migrate`: اجرای migration در محیط توسعه
- `npm run db:migrate:deploy`: اجرای migrationهای منتشرشده
- `npm run db:seed`: ساخت دسته‌بندی‌های آغازین

## وضعیت فعلی
- صفحه اصلی فارسی RTL و فهرست ارزیابی‌های منتشرشده
- صفحه معرفی، شروع و اجرای آزمون مهمان
- ذخیره پاسخ و نهایی‌سازی با کلید موقت امن
- ورود/ساخت حساب با موبایل و OTP، نشست HttpOnly و خروج
- داشبورد مدیریت پایه، مدیریت دسته‌بندی‌ها و ایجاد آزمون پیش‌نویس
- ثبت رخدادهای ایجاد دسته و آزمون در AuditLog
- مدل اولیه Prisma و migration اولیه PostgreSQL
- موتور امتیازدهی قطعی عمومی و تست‌های واحد
- GitHub Actions برای اعتبارسنجی schema، lint، typecheck، تست و build

## هشدارهای انتشار
- درگاه پیامک واقعی هنوز انتخاب و متصل نشده است؛ OTP در production عمداً fail-closed است.
- کلیدهای `AUTH_SECRET` و `OTP_SECRET` باید در محیط واقعی به‌صورت تصادفی و محرمانه تنظیم شوند.
- rate limit فعلی بر مبنای دیتابیس است؛ برای بار بالا باید به Redis ارتقا یابد.
- هیچ آزمون روان‌سنجی واقعی پیش از بررسی علمی، نسخه فارسی، مجوز استفاده و روش نمره‌گذاری تأییدشده منتشر نشود.
- پنل مدیریت پیشرفته، گردش تأیید و انتشار علمی، پرداخت، AI، PDF، تلگرام و پورتال سازمانی هنوز کامل نشده‌اند.
- پروژه برای استفاده عمومی/تجاری آماده نیست تا همه مسیرهای امنیت، تست، محتوا و عملیات تکمیل شوند.
