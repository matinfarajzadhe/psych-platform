import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StartAssessmentForm } from "@/components/assessments/StartAssessmentForm";

export const dynamic = "force-dynamic";

export default async function StartAssessmentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const assessment = await prisma.assessment.findFirst({
    where: { slug, status: "PUBLISHED", versions: { some: { isPublished: true } } },
    include: { versions: { where: { isPublished: true }, orderBy: { version: "desc" }, take: 1 } },
  });

  if (!assessment || !assessment.versions[0]) notFound();

  return <main className="min-h-screen bg-[#faf9f6]">
    <header className="border-b border-[#e9e6de] bg-white/80">
      <div className="container flex h-20 items-center justify-between">
        <Link href="/" className="text-2xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link>
        <Link href={`/assessments/${assessment.slug}`} className="text-sm font-semibold text-[#61716c]">بازگشت به معرفی آزمون</Link>
      </div>
    </header>
    <section className="container grid min-h-[calc(100vh-80px)] max-w-3xl items-center py-16">
      <div>
        <span className="eyebrow">{assessment.title}</span>
        <h2 className="mt-3 text-3xl font-extrabold">یک شروع آگاهانه</h2>
        <p className="mt-3 mb-8 text-sm leading-8 text-[#78848b]">پیش از پاسخ دادن، توضیحات زیر را بخوان و با آگاهی از ماهیت و محدودیت‌های این ارزیابی ادامه بده.</p>
        <StartAssessmentForm slug={assessment.slug} assessmentTitle={assessment.title}/>
      </div>
    </section>
  </main>;
}
