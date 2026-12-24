# مهاجرت به Next.js 16

## نسخه انتخاب‌شده
Next.js 16.5.2 از شاخه Active LTS و نسخه وصله‌شده امنیتی 15 دسامبر 2026 است.

## تغییرات کد
- ارتقای `next` و `eslint-config-next` به 16.5.2
- ارتقای ESLint به شاخه 9 و مهاجرت از `.eslintrc.json` به `eslint.config.mjs`
- جایگزینی دستور حذف‌شده `next lint` با `eslint .`
- حفظ Node.js 22 در CI
- APIهای `params` و `cookies()` در مسیرهای فعلی به‌صورت async استفاده می‌شوند.

## بررسی لازم پس از ارتقا
- lint
- typecheck
- تست‌های واحد
- production build
- تست مسیرهای شروع/ذخیره/نهایی‌سازی آزمون و ورود OTP در مرورگر

## منابع رسمی
- Next.js December 2026 Security Release: https://nextjs.org/blog/december-2026-security-release
- Next.js 16 Upgrade Guide: https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js Support Policy: https://nextjs.org/support-policy

نسخه 15 وصله‌شده در دوره Maintenance LTS تا 31 ژانویه 2027 پشتیبانی می‌شود، اما نسخه 16 شاخه Active LTS است؛ بنابراین نسخه 16 برای ادامه توسعه بلندمدت انتخاب شده است.
