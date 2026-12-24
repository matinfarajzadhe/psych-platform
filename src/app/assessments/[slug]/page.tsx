import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock3, FileCheck2, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AssessmentDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const assessment = await prisma.assessment.findFirst({
    where: { slug, status: "PUBLISHED", versions: { some: { isPublished: true } } },
    include: {
      category: true,
      versions: {
        where: { isPublished: true },
        orderBy: { version: "desc" },
        take: 1,
        include: { _count: { select: { questions: true } } },
      },
    },
  });

  const version = assessment?.versions[0];
  if (!assessment || !version) notFound();

  return <main className="min-h-screen bg-[#faf9f6]">
    <header className="border-b border-[#e9e6de] bg-white/80">
      <div className="container flex h-20 items-center justify-between">
        <Link href="/" className="text-2xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link>
        <Link href="/assessments" className="text-sm font-semibold text-[#61716c]">همه ارزیابی‌ها</Link>
      </div>
    </header>
    <section className="container grid gap-10 py-16 md:grid-cols-[1fr_360px] md:py-24">
      <div>
        <span className="eyebrow">{assessment.category.title}</span>
        <h1 className="mt-4 text-3xl font-extrabold leading-relaxed md:text-5xl">{assessment.title}</h1>
        {assessment.subtitle && <p className="mt-4 text-lg text-[#63717b]">{assessment.subtitle}</p>}
        <p className="mt-7 max-w-2xl text-sm leading-9 text-[#718087]">{assessment.description}</p>
        <div className="mt-10 rounded-[24px] border border-[#e6e5dc] bg-white p-6">
          <div className="flex items-center gap-3"><FileCheck2 className="text-[#789486]" size={21}/><h2 className="font-bold">درباره این ارزیابی</h2></div>
          {assessment.versions[0].scientificNote && <p className="mt-4 text-sm leading-8 text-[#718087]">{assessment.versions[0].scientificNote}</p>}
          <div className="mt-4 flex flex-wrap gap-6 text-xs text-[#84908f]">
            <span className="inline-flex items-center gap-2"><Clock3 size={15}/>{version.estimatedMins} دقیقه</span>
            <span>{version._count.questions} سؤال</span>
            <span>نسخه {version.version}</span>
          </div>
        </div>
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[#edf2ed] p-5 text-sm leading-7 text-[#526b5f]">
          <ShieldCheck className="mt-1 shrink-0" size={19}/>
          <p>نتایج این ارزیابی برای آگاهی و خودشناسی ارائه می‌شود و به‌تنهایی جایگزین تشخیص، مشاوره یا درمان تخصصی نیست.</p>
        </div>
      </div>
      <aside className="h-fit rounded-[28px] border border-[#e8e5dd] bg-white p-7 shadow-[0_14px_48px_rgba(23,42,58,.06)]">
        <h2 className="text-xl font-extrabold">آماده شروع هستی؟</h2>
        <p className="mt-3 text-sm leading-7 text-[#7b858b]">پاسخ‌ها با یک شناسه امن ذخیره می‌شوند تا بتوانی در همان دستگاه به ادامه ارزیابی برگردی.</p>
        <div className="mt-6 space-y-3 text-xs text-[#899392]"><p>• زمان تقریبی: {version.estimatedMins} دقیقه</p><p>• تعداد سؤال: {version._count.questions}</p><p>• نسخه آزمون: {version.version}</p></div>
        <p className="mt-6 text-xs leading-6 text-[#8b9291]">برای شروع، در صفحه بعد باید شرایط و محدودیت‌های ارزیابی را تأیید کنی.</p>
        <Link href={`/assessments/${assessment.slug}/start`} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#172a3a] px-6 py-4 text-sm font-bold text-white">شروع ارزیابی <ArrowLeft size={17}/></Link>
      </aside>
    </section>
  </main>;
}
