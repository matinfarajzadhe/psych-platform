# یادداشت ارتقای Prisma و وابستگی‌ها

## تصمیم نسخه
- Prisma ORM: 7.10.1
- Next.js: 15.5.31 (شاخه Maintenance LTS وصله‌شده)
- Node.js CI: 22

## چرا Prisma 7؟
Prisma ORM 8 در 22 دسامبر 2026 منتشر شده و Prisma 7 برای 18 ماه پس از انتشار نسخه 8 پشتیبانی امنیتی و رفع باگ دریافت می‌کند. در این مخزن، Prisma 7.10.1 انتخاب شده تا از مسیر پشتیبانی‌شده استفاده شود و در عین حال مهاجرت بزرگ‌تر Prisma 8 به‌صورت مرحله‌ای و با تست انجام گیرد.

## تغییرات مهاجرت
- استفاده از generator جدید `prisma-client` با خروجی `src/generated/prisma`
- انتقال `DATABASE_URL` از `schema.prisma` به `prisma.config.ts`
- استفاده از `@prisma/adapter-pg` برای اتصال PostgreSQL
- مهاجرت importهای Prisma Client به مسیر تولیدشده
- اجرای seed با TypeScript/tsx
- افزودن مسیر generated client به .gitignore؛ خروجی باید در build تولید شود.

## دستورات محلی
```bash
npm install
npm run db:generate
npx prisma validate
npm run db:migrate
npm run db:seed
npm run typecheck
npm test
npm run lint
npm run build
```

## منابع رسمی
- Prisma 7 upgrade guide: https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7
- Prisma 7 release/support status: https://www.prisma.io/docs/orm/release-status
- PostgreSQL driver adapter: https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers
- Next.js December 2026 security release: https://nextjs.org/blog/december-2026-security-release

## نکته انتشار
قبل از راه‌اندازی عمومی، CI باید موفق شود و migration/seed روی PostgreSQL واقعی اجرا و بازبینی شود. پشتیبانی نسخه به‌تنهایی جایگزین تست مهاجرت و کنترل سازگاری runtime نیست.
