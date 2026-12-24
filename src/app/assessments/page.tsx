import Link from "next/link";
import { ArrowLeft, Brain, Compass, HeartHandshake, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const categoryIcons = [Brain, HeartHandshake, Compass, Sparkles];

export default async function AssessmentsPage() {
  const assessments = await prisma.assessment.findMany({
    where: { status: "PUBLISHED", versions: { some: { isPublished: true } } },
    orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
    include: {
      category: true,
      versions: {
        where: { isPublished: true },
        orderBy: { version: "desc" },
        take: 1,
        select: { version: true, estimatedMins: true, _count: { select: { questions: true } } },
      },
    },
  });

  return <main className="min-h-screen bg-[#faf9f6]">
    <header className="border-b border-[#e9e6de] bg-white/80">
      <div className="container flex h-20 items-center justify-between">
        <Link href="/" className="text-2xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link>
        <Link href="/" className="text-sm font-semibold text-[#61716c]">بازگشت به خانه</Link>
      </div>
    </header>
    <section className="container py-16 md:py-24">
      <span className="eyebrow">کتابخانه ارزیابی‌ها</span>
      <h1 className="mt-4 text-3xl font-extrabold md:text-5xl">مسیر شناخت خودت را انتخاب کن</h1>
      <p className="mt-5 max-w-2xl text-sm leading-8 text-[#718087]">ارزیابی‌های منتشرشده پس از بررسی محتوای علمی و آماده‌سازی نسخه اجرایی در این بخش نمایش داده می‌شوند.</p>

      {assessments.length > 0 ? <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {assessments.map((assessment, index) => {
          const Icon = categoryIcons[index % categoryIcons.length];
          const version = assessment.versions[0];
          return <article key={assessment.id} className="rounded-[26px] border border-[#eae7df] bg-white p-7 shadow-[0_12px_42px_rgba(23,42,58,.04)] transition hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(23,42,58,.08)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf0eb] text-[#668675]"><Icon size={23}/></div>
            <p className="mt-6 text-xs font-bold text-[#789486]">{assessment.category.title}</p>
            <h2 className="mt-2 text-xl font-bold">{assessment.title}</h2>
            <p className="mt-3 min-h-14 text-sm leading-7 text-[#7b858b]">{assessment.subtitle || assessment.description}</p>
            <div className="mt-5 flex items-center justify-between text-xs text-[#8a9495]">
              <span>{version?._count.questions ?? 0} سؤال</span>
              <span>{version?.estimatedMins ?? 0} دقیقه</span>
            </div>
            <Link href={`/assessments/${assessment.slug}`} className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#668675]">جزئیات ارزیابی <ArrowLeft size={16}/></Link>
          </article>;
        })}
      </div> : <div className="mt-12 rounded-[30px] border border-dashed border-[#d8ded8] bg-white/70 px-6 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#eaf0eb] text-[#668675]"><Sparkles size={28}/></div>
        <h2 className="mt-5 text-xl font-bold">ارزیابی‌ها در حال آماده‌سازی هستند</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-8 text-[#7b858b]">برای حفظ کیفیت علمی، فقط آزمون‌هایی منتشر می‌شوند که محتوای آن‌ها، شیوه نمره‌گذاری و مجوز استفاده بررسی شده باشد.</p>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-6 py-3 text-sm font-bold text-white">بازگشت به خانه <ArrowLeft size={16}/></Link>
      </div>}
    </section>
  </main>;
}
