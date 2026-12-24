import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, BookOpen, FileCheck2, Scale, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/admin";
import { getScientificVersion, getScientificProfileBlockers } from "@/lib/science/review";
import { ScientificDecisionForm } from "@/components/science/ScientificDecisionForm";

export const dynamic = "force-dynamic";

export default async function ScientificReviewDetailPage({ params }: { params: Promise<{ versionId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/scientific-review`);
  if (user.role !== "SCIENTIFIC_REVIEWER" && user.role !== "SUPER_ADMIN") redirect("/account");

  const { versionId } = await params;
  const [version, history] = await Promise.all([
    getScientificVersion(versionId),
    prisma.scientificReview.findMany({
      where: { versionId },
      orderBy: { reviewedAt: "desc" },
      take: 20,
      include: { reviewer: { select: { displayName: true, mobile: true, role: true } } },
    }),
  ]);
  if (!version) notFound();
  if (version.isPublished) notFound();

  const assessment = await prisma.assessment.findUnique({
    where: { id: version.assessmentId },
    select: { title: true, slug: true, description: true },
  });
  if (!assessment) notFound();

  const profile = version.scientificProfile;
  const blockers = getScientificProfileBlockers(version);

  return <main className="min-h-screen bg-[#f7f7f3] px-4 py-8 md:px-8" dir="rtl">
    <div className="mx-auto max-w-6xl">
      <Link href="/scientific-review" className="inline-flex items-center gap-2 text-xs font-bold text-[#668675]"><ArrowRight size={15}/> بازگشت به صف بازبینی</Link>
      <div className="mt-6 rounded-3xl border border-[#e7e8e1] bg-white p-6 md:p-8">
        <p className="text-xs font-bold tracking-widest text-[#789486]">SCIENTIFIC REVIEW · VERSION {version.version}</p>
        <h1 className="mt-3 text-2xl font-extrabold text-[#172a3a]">{assessment.title}</h1>
        <p className="mt-2 text-sm leading-7 text-[#7d8983]">{assessment.description}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[#f6f7f3] p-4"><p className="text-[11px] text-[#87918b]">تعداد سؤال</p><p className="mt-1 text-xl font-extrabold">{version.questions.length}</p></div>
          <div className="rounded-xl bg-[#f6f7f3] p-4"><p className="text-[11px] text-[#87918b]">ابعاد تعریف‌شده</p><p className="mt-1 text-xl font-extrabold">{version.dimensions.length}</p></div>
          <div className="rounded-xl bg-[#f6f7f3] p-4"><p className="text-[11px] text-[#87918b]">زمان تخمینی</p><p className="mt-1 text-xl font-extrabold">{version.estimatedMins} دقیقه</p></div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#e7e8e1] bg-white p-6">
            <div className="flex items-center gap-2"><BookOpen size={18} className="text-[#789486]"/><h2 className="font-extrabold">پرونده علمی و روش‌شناسی</h2></div>
            {profile ? <div className="mt-5 space-y-4 text-sm leading-7">
              <div><p className="text-xs font-bold text-[#789486]">ابزار و پدیدآورندگان</p><p>{profile.instrumentName} — {profile.authors}</p><p className="text-xs text-[#87918b]">{profile.sourceTitle ?? "منبع ثبت نشده"} · {profile.publicationYear ?? "سال نامشخص"}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">مدل نظری</p><p className="whitespace-pre-wrap">{profile.theoryModel}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">هدف و جامعه هدف</p><p className="whitespace-pre-wrap">{profile.purpose}</p><p>{profile.targetPopulation}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">شواهد روایی</p><p className="whitespace-pre-wrap">{profile.validityEvidence}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">شواهد پایایی</p><p className="whitespace-pre-wrap">{profile.reliabilityEvidence}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">اعتبارسنجی فارسی</p><p>{profile.persianValidationStatus}</p><p className="whitespace-pre-wrap">{profile.persianValidationEvidence || "شواهدی ثبت نشده است."}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">نمره‌گذاری و تفسیر</p><p className="whitespace-pre-wrap">{profile.scoringMethod}</p><p className="whitespace-pre-wrap">{profile.interpretationMethod}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">حقوق نشر و مجوز</p><p>{profile.rightsStatus} · {profile.licenseName ?? "مجوز نامشخص"}</p><p className="whitespace-pre-wrap">{profile.licenseNotes}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">محدودیت‌ها</p><p className="whitespace-pre-wrap">{profile.limitations}</p></div>
              <div><p className="text-xs font-bold text-[#789486]">منابع</p><ul className="list-disc space-y-1 pr-5">{Array.isArray(profile.references) ? profile.references.map((ref,index)=><li key={index}>{typeof ref === "string" ? ref : JSON.stringify(ref)}</li>) : <li>منبعی ثبت نشده است.</li>}</ul></div>
            </div> : <p className="mt-4 text-sm text-[#9b6262]">پرونده علمی برای این نسخه ثبت نشده است.</p>}
          </section>

          <section className="rounded-2xl border border-[#e7e8e1] bg-white p-6">
            <div className="flex items-center gap-2"><FileCheck2 size={18} className="text-[#789486]"/><h2 className="font-extrabold">ساختار آزمون</h2></div>
            <div className="mt-4 space-y-4">
              {version.dimensions.map(dimension => <div key={dimension.id} className="rounded-xl bg-[#f7f8f5] p-4"><p className="font-bold">{dimension.title}</p><p className="mt-1 text-xs text-[#87918b]">{dimension.description}</p><ul className="mt-3 space-y-2 text-xs leading-6">{version.questions.filter(q=>q.dimensionId===dimension.id).map(q=><li key={q.id} className="border-t border-[#e9ece5] pt-2">{q.prompt}<span className="mr-2 text-[#98a29b]">({q.options.length} گزینه{q.reverseScore ? " · نمره‌گذاری معکوس" : ""})</span></li>)}</ul></div>)}
            </div>
          </section>

          <section className="rounded-2xl border border-[#e7e8e1] bg-white p-6">
            <div className="flex items-center gap-2"><Scale size={18} className="text-[#789486]"/><h2 className="font-extrabold">سوابق تصمیم‌های علمی</h2></div>
            {history.length ? <div className="mt-4 space-y-3">{history.map(item=><div key={item.id} className="rounded-xl bg-[#f7f8f5] p-4"><div className="flex flex-wrap justify-between gap-2"><strong className="text-xs">{item.decision}</strong><span className="text-[11px] text-[#87918b]">{new Date(item.reviewedAt).toLocaleString("fa-IR")}</span></div><p className="mt-1 text-[11px] text-[#87918b]">بازبین: {item.reviewer.displayName || item.reviewer.mobile}</p><p className="mt-2 whitespace-pre-wrap text-xs leading-6">{item.notes || "بدون یادداشت"}</p></div>)}</div> : <p className="mt-3 text-xs text-[#87918b]">هنوز تصمیمی ثبت نشده است.</p>}
          </section>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
            <div className="flex items-center gap-2"><ShieldAlert size={18} className="text-[#b18a56]"/><h2 className="font-extrabold">کنترل‌های پیش از تأیید</h2></div>
            {blockers.length ? <ul className="mt-4 list-disc space-y-2 pr-5 text-xs leading-6 text-[#8b7145]">{blockers.map((item,index)=><li key={index}>{item}</li>)}</ul> : <p className="mt-3 text-xs leading-6 text-[#52715d]">بررسی‌های ساختاری خودکار مانعی پیدا نکرده‌اند. این نتیجه جایگزین قضاوت علمی بازبین نیست.</p>}
          </div>
          <ScientificDecisionForm versionId={versionId} blockers={blockers}/>
        </aside>
      </div>
    </div>
  </main>;
}
