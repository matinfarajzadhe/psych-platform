import Link from "next/link";
import { ArrowLeft, Activity, ClipboardList, CreditCard, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [users, assessmentCount, publishedCount, draftCount, attempts, activeAttempts, orders, pendingOrders] = await Promise.all([
    prisma.user.count(),
    prisma.assessment.count(),
    prisma.assessment.count({ where: { status: "PUBLISHED" } }),
    prisma.assessment.count({ where: { status: "DRAFT" } }),
    prisma.assessmentAttempt.count(),
    prisma.assessmentAttempt.count({ where: { status: "IN_PROGRESS" } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
  ]);
  const cards = [
    { label: "کاربران", value: users, icon: Users, hint: "حساب‌های ثبت‌شده" },
    { label: "کل آزمون‌ها", value: assessmentCount, icon: ClipboardList, hint: publishedCount + " منتشرشده · " + draftCount + " پیش‌نویس" },
    { label: "تلاش‌های آزمون", value: attempts, icon: Activity, hint: activeAttempts + " در حال انجام" },
    { label: "سفارش‌ها", value: orders, icon: CreditCard, hint: pendingOrders + " در انتظار بررسی" },
  ];
  return <div>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">نمای کلی</p><h1 className="mt-2 text-3xl font-extrabold">داشبورد مدیریت</h1><p className="mt-2 text-sm text-[#7d8983]">وضعیت عملیاتی پلتفرم آگاه</p></div><Link href="/admin/assessments/new" className="inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white">ایجاد آزمون <ArrowLeft size={15}/></Link></div>
    <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({label,value,icon:Icon,hint})=><article key={label} className="rounded-[22px] border border-[#e8e8e1] bg-white p-6"><div className="flex items-center justify-between"><span className="text-sm font-bold text-[#718078]">{label}</span><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf2ed] text-[#648270]"><Icon size={19}/></div></div><p className="mt-5 text-3xl font-extrabold tabular-nums">{new Intl.NumberFormat("fa-IR").format(value)}</p><p className="mt-2 text-xs text-[#8b9690]">{hint}</p></article>)}</div>
    <div className="mt-8 grid gap-5 lg:grid-cols-2">
      <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6"><h2 className="font-extrabold">مدیریت ارزیابی‌ها</h2><p className="mt-2 text-sm leading-7 text-[#7b8780]">دسته‌بندی بساز، آزمون را به‌صورت پیش‌نویس ثبت کن و سؤال‌ها و ابعاد آن را تعریف کن. انتشار علمی هنوز نیازمند گردش بازبینی مستقل است.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/admin/assessments" className="rounded-full bg-[#f0f4ef] px-5 py-3 text-xs font-bold text-[#597365]">فهرست آزمون‌ها</Link><Link href="/admin/categories" className="rounded-full border border-[#e8e8e1] px-5 py-3 text-xs font-bold text-[#63736a]">دسته‌بندی‌ها</Link></div></section>
      <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6"><h2 className="font-extrabold">محدودیت‌های فعلی</h2><ul className="mt-3 space-y-2 text-sm leading-7 text-[#7b8780]"><li>• آزمون‌ها در وضعیت پیش‌نویس ذخیره می‌شوند.</li><li>• انتشار عمومی بدون تأیید علمی و حقوق استفاده فعال نیست.</li><li>• درگاه پرداخت و پنل پیامک هنوز متصل نشده‌اند.</li></ul></section>
    </div>
  </div>;
}
