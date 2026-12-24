# پلتفرم آگاه — نسخه فارسی

مخزن توسعه پلتفرم ارزیابی شخصیت، خودشناسی و رشد فردی. سند مرجع الزامات در [docs/MASTER_PROMPT.md](docs/MASTER_PROMPT.md) و وضعیت اجرایی در [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) قرار دارد.

## پیش‌نیازها
- Node.js 20+
- PostgreSQL 15+
- npm

## راه‌اندازی محلی
1. فایل `.env.example` را به `.env` کپی و `DATABASE_URL` را تنظیم کنید.
2. نصب وابستگی‌ها:
   ```bash
   npm install
   ```
3. تولید Prisma Client:
   ```bash
   npm run db:generate
   ```
4. اعتبارسنجی schema:
   ```bash
   npx prisma validate
   ```
5. اجرای سایت:
   ```bash
   npm run dev
   ```

## فرمان‌ها
- `npm run dev`: توسعه محلی
- `npm run build`: ساخت نسخه production
- `npm run typecheck`: بررسی TypeScript
- `npm test`: تست‌های واحد
- `npm run lint`: بررسی lint با Next.js
- `npm run db:generate`: تولید Prisma Client
- `npm run db:migrate`: اجرای migration در محیط توسعه

## وضعیت فعلی
- صفحه اصلی اولیه فارسی و RTL
- سیستم استایل پایه با پشتیبانی از reduced motion
- مدل اولیه کاربران، دسته‌بندی، آزمون، نسخه آزمون، ابعاد، سؤال، گزینه، تلاش و سفارش
- primitive امتیازدهی قطعی عمومی با وزن و reverse scoring و تست‌های واحد
- سند مرجع جامع نیازمندی‌ها و وضعیت پیاده‌سازی
- GitHub Actions برای اعتبارسنجی Prisma، typecheck، unit test و build

## هشدار علمی
امتیازدهی عمومی موجود صرفاً یک primitive فنی است و کلید نمره‌گذاری معتبر هیچ آزمون مشخصی نیست. هیچ ابزار روان‌سنجی نباید قبل از بررسی نسخه فارسی، مجوز استفاده، شواهد روایی/پایایی و تأیید متخصص منتشر شود.

## وضعیت انتشار
این مخزن هنوز در مرحله توسعه اولیه است و برای استفاده عمومی/تجاری آماده نیست. احراز هویت، OTP، پنل مدیریت، پرداخت، AI، PDF، تلگرام و پورتال سازمانی هنوز به‌صورت end-to-end پیاده‌سازی نشده‌اند.
