import Link from "next/link";
import { ArrowLeft, CircleDot, FileText } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminAssessmentsPage() {
  const assessments = await prisma.assessment.findMany({
    orderBy: { updatedAt: "desc" },
    include: { category: true, versions: { orderBy: { version: "desc" }, take: 1, include: { _count: { select: { questions: true, dimensions: true } } } } },
  });
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">کتابخانه محتوا</p><h1 className="mt-2 text-3xl font-extrabold">مدیریت آزمون‌ها</h1><p className="mt-2 text-sm text-[#7d8983]">آزمون‌ها و نسخه‌های ثبت‌شده در سامانه</p></div><Link href="/admin/assessments/new" className="inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white">آزمون جدید <ArrowLeft size={15}/></Link></div>
    {assessments.length===0?<div className="mt-10 rounded-[24px] border border-dashed border-[#d9dfd8] bg-white px-6 py-16 text-center"><h2 className="text-lg font-bold">هنوز آزمونی ثبت نشده است</h2><p className="mt-2 text-sm text-[#87918b]">ابتدا دسته‌بندی ایجاد کن و سپس آزمون جدید بساز.</p><Link href="/admin/assessments/new" className="mt-5 inline-flex rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white">شروع ساخت آزمون</Link></div>:<div className="mt-8 overflow-hidden rounded-[24px] border border-[#e8e8e1] bg-white"><div className="grid grid-cols-[1fr_auto] gap-4 border-b border-[#edede7] px-6 py-4 text-xs font-bold text-[#819087] md:grid-cols-[1.4fr_1fr_auto_auto]"><span>نام آزمون</span><span className="hidden md:block">دسته</span><span>وضعیت</span><span>نسخه</span></div>{assessments.map((assessment)=>{const version=assessment.versions[0];return <div key={assessment.id} className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-[#f1f0eb] px-6 py-5 last:border-0 md:grid-cols-[1.4fr_1fr_auto_auto]"><div><p className="font-bold">{assessment.title}</p><p className="mt-1 text-[11px] text-[#939d97]" dir="ltr">{assessment.slug} · {version?version._count.questions:0} سؤال</p></div><span className="hidden text-xs text-[#7c8981] md:block">{assessment.category.title}</span><span className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f1e8] px-3 py-1.5 text-[10px] font-bold text-[#9a8256]"><CircleDot size={11}/>{assessment.status==="DRAFT"?"پیش‌نویس":assessment.status==="PUBLISHED"?"منتشرشده":assessment.status}</span><div className="flex items-center gap-3"><span className="text-xs text-[#89948d]">{version?"v"+version.version:"—"}</span>{version&&<Link href={`/admin/assessments/${assessment.id}/versions/${version.id}/scientific-profile`} title="پرونده علمی" className="rounded-lg bg-[#edf2ed] p-2 text-[#648270]"><FileText size={15}/></Link>}</div></div>})}</div>}
  </section>;
}
