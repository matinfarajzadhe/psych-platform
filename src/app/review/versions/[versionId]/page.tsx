import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getScientificProfileBlockers } from "@/lib/science/review";
import { scientificVersionInclude } from "@/lib/science/review";
import { ScientificDecisionForm } from "@/components/science/ScientificDecisionForm";

export const dynamic = "force-dynamic";

export default async function ScientificVersionReviewPage({params}:{params:Promise<{versionId:string}>}){
  const {versionId}=await params;
  const version=await prisma.assessmentVersion.findUnique({
    where:{id:versionId},
    include:{
      ...scientificVersionInclude,
      assessment:{select:{id:true,title:true,slug:true,description:true}},
      scientificReviews:{orderBy:{reviewedAt:"desc"},take:5,include:{reviewer:{select:{mobile:true,role:true}}}},
    },
  });
  if(!version)notFound();
  const blockers=getScientificProfileBlockers(version);
  const profile=version.scientificProfile;
  return <section>
    <Link href="/review" className="text-xs font-bold text-[#668675]">بازگشت به صف بازبینی</Link>
    <p className="eyebrow mt-6">ارزیابی نسخه علمی</p>
    <h1 className="mt-2 text-3xl font-extrabold">{version.assessment.title}</h1>
    <p className="mt-2 text-sm text-[#7b8780]">نسخه {version.version} · {version.questions.length} سؤال · {version.dimensions.length} بُعد</p>
    {version.isPublished&&<p className="mt-5 rounded-xl bg-[#edf4ed] p-4 text-sm text-[#52715d]">این نسخه منتشر شده و در حالت فقط‌خواندنی قرار دارد.</p>}

    <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <article className="rounded-[24px] border border-[#e7e8e1] bg-white p-6">
          <div className="flex items-center gap-2"><FileText className="text-[#789486]" size={18}/><h2 className="font-extrabold">مشخصات و مستندات ابزار</h2></div>
          {profile?<div className="mt-5 space-y-4 text-sm leading-8 text-[#6d7b74]">
            <div><strong className="text-[#263b31]">نام ابزار:</strong> {profile.instrumentName}</div>
            <div><strong className="text-[#263b31]">پدیدآورندگان:</strong> {profile.authors}</div>
            <div><strong className="text-[#263b31]">منبع:</strong> {profile.sourceTitle} · {profile.publicationYear}</div>
            <div><strong className="text-[#263b31]">مدل نظری:</strong><p className="whitespace-pre-wrap">{profile.theoryModel}</p></div>
            <div><strong className="text-[#263b31]">هدف و کاربرد:</strong><p className="whitespace-pre-wrap">{profile.purpose}</p></div>
            <div><strong className="text-[#263b31]">جامعه هدف:</strong><p>{profile.targetPopulation}</p></div>
            <div><strong className="text-[#263b31]">نسخه فارسی:</strong> {profile.translationVersion} — {profile.persianValidationStatus}</div>
            <div><strong className="text-[#263b31]">شواهد روایی:</strong><p className="whitespace-pre-wrap">{profile.validityEvidence}</p></div>
            <div><strong className="text-[#263b31]">شواهد پایایی:</strong><p className="whitespace-pre-wrap">{profile.reliabilityEvidence}</p></div>
            <div><strong className="text-[#263b31]">روش نمره‌گذاری:</strong><p className="whitespace-pre-wrap">{profile.scoringMethod}</p></div>
            <div><strong className="text-[#263b31]">روش تفسیر:</strong><p className="whitespace-pre-wrap">{profile.interpretationMethod}</p></div>
            <div><strong className="text-[#263b31]">محدودیت‌ها:</strong><p className="whitespace-pre-wrap">{profile.limitations}</p></div>
            <div><strong className="text-[#263b31]">حقوق استفاده:</strong> {profile.rightsStatus} · {profile.licenseName||"مجوز ثبت نشده"}</div>
            {profile.licenseNotes&&<p className="whitespace-pre-wrap">{profile.licenseNotes}</p>}
            {Array.isArray(profile.references)&&<div><strong className="text-[#263b31]">منابع:</strong><ul className="mt-2 list-disc space-y-1 pr-5">{profile.references.map((reference,index)=><li key={index}>{String(reference)}</li>)}</ul></div>}
          </div>:<p className="mt-4 text-sm text-[#8b9690]">پرونده علمی برای این نسخه ثبت نشده است.</p>}
        </article>

        <article className="rounded-[24px] border border-[#e7e8e1] bg-white p-6">
          <h2 className="font-extrabold">ساختار سؤال‌ها و نمره‌گذاری</h2>
          <div className="mt-5 space-y-4">{version.questions.map((question,index)=><div key={question.id} className="rounded-2xl bg-[#f7f8f4] p-4">
            <div className="flex flex-wrap justify-between gap-3"><strong className="text-sm">سؤال {index+1}: {question.prompt}</strong><span className="text-[11px] text-[#789486]">{question.dimension?.title||"بدون بُعد"}</span></div>
            <p className="mt-2 text-[11px] text-[#829089]">وزن: {question.weight} · {question.reverseScore?"نمره‌گذاری معکوس":"نمره‌گذاری مستقیم"}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map(option=><div key={option.id} className="flex items-center justify-between rounded-xl border border-[#e8e9e1] bg-white px-3 py-2 text-xs"><span>{option.label}</span><strong>{option.score}</strong></div>)}</div>
          </div>)}</div>
        </article>

        <article className="rounded-[24px] border border-[#e7e8e1] bg-white p-6">
          <h2 className="font-extrabold">تصمیم‌های قبلی</h2>
          {version.scientificReviews.length===0?<p className="mt-3 text-sm text-[#8b9690]">هنوز تصمیمی ثبت نشده است.</p>:<div className="mt-4 space-y-3">{version.scientificReviews.map(review=><div key={review.id} className="rounded-xl bg-[#f7f8f4] p-4"><div className="flex flex-wrap justify-between gap-2 text-xs"><strong>{review.decision}</strong><span>{review.reviewer.mobile} · {new Intl.DateTimeFormat("fa-IR").format(review.reviewedAt)}</span></div>{review.notes&&<p className="mt-2 whitespace-pre-wrap text-xs leading-7 text-[#718078]">{review.notes}</p>}<p className="mt-2 break-all text-[10px] text-[#a0a9a2]">SHA-256: {review.profileSnapshotHash}</p></div>)}</div>}
        </article>
      </div>

      <aside className="space-y-5">
        <div className="rounded-[24px] border border-[#e2e8e1] bg-[#edf4ed] p-5 text-sm leading-7 text-[#536d5d]"><div className="flex items-center gap-2 font-extrabold"><ShieldCheck size={18}/> کنترل انتشار</div><p className="mt-2">نسخه فقط زمانی قابل انتشار است که پرونده کامل، مجوز استفاده مستند و اعتبارسنجی فارسی موجود باشد؛ سپس بازبین علمی باید همین محتوا را تأیید کند.</p></div>
        <ScientificDecisionForm versionId={versionId} blockers={blockers}/>
      </aside>
    </div>
  </section>;
}
