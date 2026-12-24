"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpenCheck, Save, ShieldCheck } from "lucide-react";

type ProfileDraft = {
  instrumentName:string;
  authors:string;
  sourceTitle:string;
  publicationYear:string;
  sourceUrl:string;
  theoryModel:string;
  purpose:string;
  targetPopulation:string;
  minAge:string;
  maxAge:string;
  translationVersion:string;
  itemCount:string;
  constructDefinitions:string;
  validityEvidence:string;
  reliabilityEvidence:string;
  persianValidationStatus:"NOT_ASSESSED"|"AVAILABLE"|"UNAVAILABLE";
  persianValidationEvidence:string;
  scoringMethod:string;
  interpretationMethod:string;
  limitations:string;
  references:string;
  rightsStatus:"UNKNOWN"|"PERMITTED"|"PROHIBITED";
  rightsHolder:string;
  licenseName:string;
  licenseUrl:string;
  licenseNotes:string;
};

type Props = {
  assessmentId:string;
  versionId:string;
  initialProfile:ProfileDraft;
  isPublished:boolean;
  isSuperAdmin:boolean;
};

const inputClass="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm leading-7 outline-none transition focus:border-[#789486] disabled:bg-[#f1f1ed] disabled:text-[#8b9490]";
const labelClass="block text-xs font-bold leading-6 text-[#607168]";

export function ScientificProfileForm({assessmentId,versionId,initialProfile,isPublished,isSuperAdmin}:Props){
  const router=useRouter();
  const [values,setValues]=useState<ProfileDraft>(initialProfile);
  const [busy,setBusy]=useState(false);
  const [publishing,setPublishing]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [issues,setIssues]=useState<{path:string;message:string}[]>([]);

  function update(key:keyof ProfileDraft,value:string){
    setValues(current=>({...current,[key]:value}));
  }

  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy||isPublished)return;
    setBusy(true);setError("");setNotice("");setIssues([]);
    try{
      const payload={
        ...values,
        publicationYear:Number(values.publicationYear),
        itemCount:Number(values.itemCount),
        minAge:values.minAge===""?null:Number(values.minAge),
        maxAge:values.maxAge===""?null:Number(values.maxAge),
        sourceUrl:values.sourceUrl.trim()||null,
        licenseUrl:values.licenseUrl.trim()||null,
        rightsHolder:values.rightsHolder.trim()||null,
        licenseName:values.licenseName.trim()||null,
        licenseNotes:values.licenseNotes.trim()||null,
        persianValidationEvidence:values.persianValidationEvidence.trim()||null,
        constructDefinitions:values.constructDefinitions.split("\n").map(v=>v.trim()).filter(Boolean),
        references:values.references.split("\n").map(v=>v.trim()).filter(Boolean),
      };
      const response=await fetch(`/api/admin/assessments/${encodeURIComponent(assessmentId)}/versions/${encodeURIComponent(versionId)}/scientific-profile`,{
        method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),
      });
      const body=await response.json();
      if(!response.ok){
        setIssues(body?.error?.issues||[]);
        throw new Error(body?.error?.message||"ذخیره پرونده علمی انجام نشد.");
      }
      setNotice("پرونده علمی ذخیره شد. اگر قبلاً بازبینی شده باشد، تغییر محتوا تأیید قبلی را نامعتبر می‌کند و بازبینی مجدد لازم است.");
      router.refresh();
    }catch(caught){setError(caught instanceof Error?caught.message:"خطای نامشخص رخ داد.");}
    finally{setBusy(false);}
  }

  async function publish(){
    if(publishing||isPublished)return;
    setPublishing(true);setError("");setNotice("");
    try{
      const response=await fetch(`/api/admin/assessments/${encodeURIComponent(assessmentId)}/versions/${encodeURIComponent(versionId)}/publish`,{method:"POST"});
      const body=await response.json();
      if(!response.ok){
        const blockers=Array.isArray(body?.error?.blockers)?body.error.blockers.join("، "):"";
        throw new Error([body?.error?.message||"انتشار انجام نشد.",blockers].filter(Boolean).join(" "));
      }
      setNotice("نسخه با موفقیت منتشر شد.");
      router.refresh();
    }catch(caught){setError(caught instanceof Error?caught.message:"خطای نامشخص رخ داد.");}
    finally{setPublishing(false);}
  }

  return <div className="space-y-6">
    <div className="rounded-[22px] border border-[#e4e9e2] bg-[#f0f4ef] p-5 text-sm leading-8 text-[#536d5d]">
      <div className="flex items-center gap-2 font-extrabold"><ShieldCheck size={18}/> پرونده علمی و حقوق استفاده</div>
      <p className="mt-2">اطلاعات باید از منابع قابل بررسی و شواهد واقعی وارد شوند. صرفاً پر کردن فرم به معنای تأیید علمی نیست. انتشار فقط پس از ثبت تصمیم بازبین علمی و تطابق کامل محتوای بررسی‌شده امکان‌پذیر است.</p>
    </div>

    <form onSubmit={save} className="space-y-6">
      <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
        <h2 className="font-extrabold">مشخصات ابزار و منبع اصلی</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className={labelClass}>نام ابزار/آزمون<input className={inputClass} value={values.instrumentName} onChange={e=>update("instrumentName",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>پدیدآورندگان<input className={inputClass} value={values.authors} onChange={e=>update("authors",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>عنوان منبع اصلی<input className={inputClass} value={values.sourceTitle} onChange={e=>update("sourceTitle",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>سال انتشار<input className={inputClass} type="number" min={1700} max={2100} value={values.publicationYear} onChange={e=>update("publicationYear",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>پیوند منبع اصلی (در صورت وجود)<input className={inputClass} dir="ltr" type="url" value={values.sourceUrl} onChange={e=>update("sourceUrl",e.target.value)} disabled={isPublished}/></label>
          <label className={labelClass}>نسخه/وضعیت ترجمه فارسی<input className={inputClass} value={values.translationVersion} onChange={e=>update("translationVersion",e.target.value)} required disabled={isPublished}/></label>
        </div>
      </section>

      <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
        <h2 className="font-extrabold">مدل علمی و جامعه هدف</h2>
        <div className="mt-5 space-y-4">
          <label className={labelClass}>مدل نظری و مبانی ابزار<textarea rows={4} className={inputClass} value={values.theoryModel} onChange={e=>update("theoryModel",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>هدف و کاربردهای مجاز<textarea rows={3} className={inputClass} value={values.purpose} onChange={e=>update("purpose",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>جامعه هدف<textarea rows={2} className={inputClass} value={values.targetPopulation} onChange={e=>update("targetPopulation",e.target.value)} required disabled={isPublished}/></label>
          <div className="grid gap-4 md:grid-cols-3">
            <label className={labelClass}>حداقل سن<input className={inputClass} type="number" min={0} max={120} value={values.minAge} onChange={e=>update("minAge",e.target.value)} disabled={isPublished}/></label>
            <label className={labelClass}>حداکثر سن<input className={inputClass} type="number" min={0} max={120} value={values.maxAge} onChange={e=>update("maxAge",e.target.value)} disabled={isPublished}/></label>
            <label className={labelClass}>تعداد سؤال<input className={inputClass} type="number" min={1} max={2000} value={values.itemCount} onChange={e=>update("itemCount",e.target.value)} required disabled={isPublished}/></label>
          </div>
          <label className={labelClass}>سازه‌ها و ابعاد (هر مورد در یک خط)<textarea rows={4} className={inputClass} value={values.constructDefinitions} onChange={e=>update("constructDefinitions",e.target.value)} required disabled={isPublished}/></label>
        </div>
      </section>

      <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
        <h2 className="font-extrabold">شواهد روان‌سنجی و تفسیر</h2>
        <div className="mt-5 space-y-4">
          <label className={labelClass}>شواهد روایی<textarea rows={4} className={inputClass} value={values.validityEvidence} onChange={e=>update("validityEvidence",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>شواهد پایایی<textarea rows={4} className={inputClass} value={values.reliabilityEvidence} onChange={e=>update("reliabilityEvidence",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>وضعیت اعتبارسنجی فارسی<select className={inputClass} value={values.persianValidationStatus} onChange={e=>update("persianValidationStatus",e.target.value)} disabled={isPublished}><option value="NOT_ASSESSED">بررسی‌نشده</option><option value="AVAILABLE">نسخه فارسی اعتبارسنجی‌شده موجود است</option><option value="UNAVAILABLE">نسخه فارسی معتبر در دسترس نیست</option></select></label>
          <label className={labelClass}>جزئیات شواهد اعتبارسنجی فارسی<textarea rows={3} className={inputClass} value={values.persianValidationEvidence} onChange={e=>update("persianValidationEvidence",e.target.value)} disabled={isPublished}/></label>
          <label className={labelClass}>روش دقیق نمره‌گذاری<textarea rows={4} className={inputClass} value={values.scoringMethod} onChange={e=>update("scoringMethod",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>روش تفسیر و حدود نمرات<textarea rows={4} className={inputClass} value={values.interpretationMethod} onChange={e=>update("interpretationMethod",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>محدودیت‌ها و موارد منع کاربرد<textarea rows={3} className={inputClass} value={values.limitations} onChange={e=>update("limitations",e.target.value)} required disabled={isPublished}/></label>
          <label className={labelClass}>منابع و مراجع (هر مرجع در یک خط)<textarea rows={4} className={inputClass} value={values.references} onChange={e=>update("references",e.target.value)} required disabled={isPublished}/></label>
        </div>
      </section>

      <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
        <h2 className="font-extrabold">حقوق نشر و مجوز استفاده</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className={labelClass}>وضعیت حقوقی<select className={inputClass} value={values.rightsStatus} onChange={e=>update("rightsStatus",e.target.value)} disabled={isPublished}><option value="UNKNOWN">نامشخص</option><option value="PERMITTED">استفاده مجاز و مستند</option><option value="PROHIBITED">استفاده ممنوع</option></select></label>
          <label className={labelClass}>صاحب حق / پدیدآورنده<input className={inputClass} value={values.rightsHolder} onChange={e=>update("rightsHolder",e.target.value)} disabled={isPublished}/></label>
          <label className={labelClass}>نام مجوز / مبنای حقوقی<input className={inputClass} value={values.licenseName} onChange={e=>update("licenseName",e.target.value)} disabled={isPublished}/></label>
          <label className={labelClass}>پیوند متن مجوز<input className={inputClass} dir="ltr" type="url" value={values.licenseUrl} onChange={e=>update("licenseUrl",e.target.value)} disabled={isPublished}/></label>
          <label className={labelClass+" md:col-span-2"}>توضیحات و مستندات دامنه استفاده<textarea rows={3} className={inputClass} value={values.licenseNotes} onChange={e=>update("licenseNotes",e.target.value)} disabled={isPublished}/></label>
        </div>
      </section>

      {error&&<div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm leading-7 text-red-700">{error}{issues.length>0&&<ul className="mt-2 list-disc pr-5">{issues.slice(0,10).map((issue,i)=><li key={i}>{issue.path}: {issue.message}</li>)}</ul>}</div>}
      {notice&&<p role="status" className="rounded-xl bg-[#eff3ef] p-4 text-sm leading-7 text-[#54745f]">{notice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#e8e8e1] bg-white p-5">
        <p className="max-w-2xl text-xs leading-7 text-[#87918b]">{isPublished?"این نسخه منتشر شده و پرونده علمی آن قفل است. برای اصلاح باید نسخه جدید ایجاد شود.":"ذخیره پرونده به‌تنهایی آزمون را منتشر نمی‌کند. پس از تأیید بازبین علمی، مدیر ارشد می‌تواند نسخه را منتشر کند."}</p>
        <button disabled={busy||isPublished} className="inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-6 py-3.5 text-xs font-bold text-white disabled:opacity-40"><Save size={15}/>{busy?"در حال ذخیره...":"ذخیره پرونده علمی"}</button>
      </div>
    </form>

    {isSuperAdmin&&!isPublished&&<div className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
      <div className="flex items-center gap-3"><BookOpenCheck className="text-[#789486]"/><h2 className="font-extrabold">انتشار نسخه</h2></div>
      <p className="mt-2 text-sm leading-7 text-[#7b8780]">این عملیات فقط پس از تکمیل پرونده و تأیید آخرین بازبینی علمیِ همین نسخه فعال می‌شود. محتوای تغییرکرده باید دوباره بازبینی شود.</p>
      <button type="button" onClick={publish} disabled={publishing} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#557562] px-6 py-3.5 text-xs font-bold text-white disabled:opacity-50">{publishing?"در حال بررسی و انتشار...":"بررسی شرایط و انتشار نسخه"} <ArrowLeft size={15}/></button>
    </div>}
  </div>;
}
