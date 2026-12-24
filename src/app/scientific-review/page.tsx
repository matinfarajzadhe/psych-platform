import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardCheck, Clock3, FileText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

const decisionLabel: Record<string, string> = {
  APPROVED: "تأیید شده",
  REJECTED: "رد شده",
  REVISION_REQUIRED: "نیازمند اصلاح",
};

export default async function ScientificReviewQueuePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/scientific-review");
  if (user.role !== "SCIENTIFIC_REVIEWER" && user.role !== "SUPER_ADMIN") redirect("/account");

  const versions = await prisma.assessmentVersion.findMany({
    where: { isPublished: false },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      assessment: { select: { title: true, slug: true, status: true } },
      scientificProfile: { select: { instrumentName: true, persianValidationStatus: true, rightsStatus: true } },
      scientificReviews: {
        orderBy: { reviewedAt: "desc" },
        take: 1,
        select: { decision: true, reviewedAt: true, reviewer: { select: { displayName: true, mobile: true } } },
      },
      _count: { select: { questions: true, dimensions: true } },
    },
  });

  return <main className="min-h-screen bg-[#f7f7f3] px-4 py-8 md:px-8" dir="rtl">
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-[#789486]">SCIENTIFIC GOVERNANCE</p>
          <h1 className="mt-3 text-3xl font-extrabold text-[#172a3a]">صف بازبینی علمی</h1>
          <p className="mt-2 text-sm text-[#7d8983]">بررسی مستندات، ساختار آزمون و تصمیم‌گیری مستقل پیش از انتشار</p>
        </div>
        <Link href="/account" className="rounded-full border border-[#dfe5dc] bg-white px-4 py-2.5 text-xs font-bold text-[#607368]">حساب کاربری</Link>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e7e8e1] bg-white p-4"><p className="text-xs text-[#87918b]">نسخه‌های منتشرنشده</p><p className="mt-2 text-2xl font-extrabold text-[#172a3a]">{versions.length}</p></div>
        <div className="rounded-2xl border border-[#e7e8e1] bg-white p-4"><p className="text-xs text-[#87918b]">بدون تصمیم بازبینی</p><p className="mt-2 text-2xl font-extrabold text-[#172a3a]">{versions.filter(v => v.scientificReviews.length === 0).length}</p></div>
        <div className="rounded-2xl border border-[#e7e8e1] bg-white p-4"><p className="text-xs text-[#87918b]">نیازمند اصلاح در آخرین تصمیم</p><p className="mt-2 text-2xl font-extrabold text-[#172a3a]">{versions.filter(v => v.scientificReviews[0]?.decision === "REVISION_REQUIRED").length}</p></div>
      </div>

      <div className="mt-7 space-y-3">
        {versions.length === 0 ? <div className="rounded-3xl border border-dashed border-[#d9dfd8] bg-white px-6 py-16 text-center"><ClipboardCheck className="mx-auto text-[#789486]" size={30}/><h2 className="mt-4 font-bold text-[#172a3a]">موردی برای بازبینی وجود ندارد</h2><p className="mt-2 text-sm text-[#87918b]">نسخه‌های جدید آزمون پس از ایجاد در این بخش نمایش داده می‌شوند.</p></div> :
          versions.map(version => {
            const latest = version.scientificReviews[0];
            return <article key={version.id} className="rounded-2xl border border-[#e7e8e1] bg-white p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold text-[#789486]">{version.assessment.slug} · نسخه {version.version}</p>
                  <h2 className="mt-2 text-lg font-extrabold text-[#172a3a]">{version.assessment.title}</h2>
                  <p className="mt-2 text-xs text-[#87918b]">{version.scientificProfile?.instrumentName ?? "پرونده علمی ثبت نشده"} · {version._count.questions} سؤال · {version._count.dimensions} بُعد</p>
                </div>
                <span className="rounded-full bg-[#f3f5f0] px-3 py-1.5 text-[11px] font-bold text-[#62796b]">{latest ? decisionLabel[latest.decision] : "در انتظار نخستین بازبینی"}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f0ea] pt-4">
                <div className="flex flex-wrap gap-4 text-[11px] text-[#87918b]">
                  <span className="inline-flex items-center gap-1.5"><FileText size={13}/> اعتبارسنجی فارسی: {version.scientificProfile?.persianValidationStatus === "AVAILABLE" ? "ثبت‌شده" : "تأییدنشده"}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock3 size={13}/>{latest ? new Date(latest.reviewedAt).toLocaleDateString("fa-IR") : "بدون سابقه"}</span>
                </div>
                <Link href={`/scientific-review/${version.id}`} className="rounded-full bg-[#172a3a] px-5 py-2.5 text-xs font-bold text-white">بررسی نسخه</Link>
              </div>
            </article>;
          })}
      </div>
      <p className="mt-6 text-[11px] leading-6 text-[#929c95]">این صفحه فقط نسخه‌های منتشرنشده را نشان می‌دهد. تأیید علمی به‌تنهایی انتشار را انجام نمی‌دهد؛ انتشار نهایی در اختیار مدیر ارشد است.</p>
    </div>
  </main>;
}
