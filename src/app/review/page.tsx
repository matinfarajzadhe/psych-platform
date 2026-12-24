import Link from "next/link";
import { ArrowLeft, BookOpenCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ScientificReviewQueuePage(){
  const versions=await prisma.assessmentVersion.findMany({
    where:{isPublished:false,scientificProfile:{isNot:null}},
    orderBy:{createdAt:"asc"},
    include:{
      assessment:{select:{id:true,title:true,slug:true}},
      scientificProfile:{select:{instrumentName:true,rightsStatus:true,persianValidationStatus:true,itemCount:true}},
      scientificReviews:{orderBy:{reviewedAt:"desc"},take:1,select:{decision:true,reviewedAt:true,notes:true}},
      _count:{select:{questions:true,dimensions:true}},
    },
  });
  return <section>
    <p className="eyebrow">صف بازبینی متخصص</p><h1 className="mt-2 text-3xl font-extrabold">نسخه‌های در انتظار ارزیابی علمی</h1>
    <p className="mt-3 max-w-3xl text-sm leading-8 text-[#78848b]">تصمیم‌ها به‌صورت غیرقابل‌ویرایش ثبت می‌شوند. تأیید فقط برای محتوای دقیق همان نسخه معتبر است؛ هر تغییری در پرونده علمی، سؤال‌ها، ابعاد یا نمره گزینه‌ها، تأیید پیشین را از اعتبار می‌اندازد.</p>
    {versions.length===0?<div className="mt-9 rounded-[26px] border border-dashed border-[#d8dfd8] bg-white p-14 text-center"><BookOpenCheck className="mx-auto text-[#789486]" size={30}/><h2 className="mt-4 font-extrabold">موردی برای بازبینی ثبت نشده است</h2><p className="mt-2 text-sm text-[#87918b]">پس از تکمیل پرونده علمی توسط مدیر، نسخه در این صف نمایش داده می‌شود.</p></div>:<div className="mt-8 space-y-4">{versions.map(version=>{
      const latest=version.scientificReviews[0];
      const label=latest?.decision==="APPROVED"?"تأیید شده — نیازمند تطبیق نهایی":latest?.decision==="REJECTED"?"رد شده":latest?.decision==="REVISION_REQUIRED"?"نیازمند اصلاح":"در انتظار بازبینی";
      const tone=latest?.decision==="APPROVED"?"bg-[#edf4ed] text-[#52715d]":latest?.decision==="REJECTED"?"bg-[#f9eeee] text-[#9b6262]":"bg-[#f5f1e7] text-[#947b4e]";
      return <article key={version.id} className="rounded-[24px] border border-[#e7e8e1] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-bold text-[#789486]">{version.scientificProfile?.instrumentName}</p><h2 className="mt-2 text-xl font-extrabold">{version.assessment.title}</h2><p className="mt-2 text-xs text-[#8b9690]">نسخه {version.version} · {version._count.questions} سؤال · {version._count.dimensions} بُعد</p></div>
          <span className={`rounded-full px-3 py-2 text-[11px] font-bold ${tone}`}>{label}</span>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 text-xs text-[#78848b]"><span>مجوز: {version.scientificProfile?.rightsStatus==="PERMITTED"?"ثبت‌شده به‌عنوان مجاز":"تأییدنشده"}</span><span>اعتبارسنجی فارسی: {version.scientificProfile?.persianValidationStatus==="AVAILABLE"?"موجود":"تأییدنشده"}</span></div>
        <Link href={`/review/versions/${version.id}`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white">بررسی پرونده و سؤال‌ها <ArrowLeft size={15}/></Link>
      </article>;
    })}</div>}
  </section>;
}
