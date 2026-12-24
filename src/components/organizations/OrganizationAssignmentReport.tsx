"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";

type Report = {
  status: "AVAILABLE" | "SUPPRESSED";
  message?: string;
  minimumSampleSize?: number;
  assignment?: { title: string; group: string; assessment: string; version: number };
  eligibleCount?: number;
  completedCount?: number;
  completionPercent?: number;
  dimensions?: { dimensionKey: string; meanNormalizedPercent: number; sampleSize: number }[];
  privacy?: { minimumSampleSize: number; individualResultsIncluded: false };
};

export function OrganizationAssignmentReport({ organizationId, assignmentId }: { organizationId: string; assignmentId: string }) {
  const [report,setReport]=useState<Report|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    fetch(`/api/organizations/${organizationId}/assignments/${assignmentId}/report`,{cache:"no-store"})
      .then(async response=>{const body=await response.json();if(!response.ok)throw new Error(body?.error?.message||"دریافت گزارش انجام نشد.");if(active)setReport(body.report);})
      .catch(cause=>{if(active)setError(cause instanceof Error?cause.message:"دریافت گزارش انجام نشد.");})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[organizationId,assignmentId]);

  if(loading)return <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#718087]"><LoaderCircle className="animate-spin"/>در حال محاسبه گزارش...</div>;
  if(error)return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if(!report)return <p className="rounded-xl bg-[#f7f8f5] p-5 text-sm text-[#78848b]">گزارشی برای نمایش وجود ندارد.</p>;
  if(report.status==="SUPPRESSED")return <div className="rounded-2xl border border-[#e7e8e1] bg-white p-7 text-center"><ShieldCheck className="mx-auto text-[#789486]" size={28}/><h2 className="mt-4 font-extrabold">گزارش برای حفظ حریم خصوصی محدود شده است</h2><p className="mt-2 text-sm leading-7 text-[#78848b]">{report.message}</p></div>;

  return <div className="mt-7 space-y-5">
    <section className="rounded-2xl border border-[#e7e8e1] bg-white p-6">
      <p className="text-xs font-bold text-[#789486]">{report.assignment?.assessment} · نسخه {report.assignment?.version}</p>
      <h2 className="mt-2 text-xl font-extrabold">{report.assignment?.title}</h2>
      <p className="mt-1 text-xs text-[#87918b]">گروه هدف: {report.assignment?.group}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[#f7f8f5] p-4"><p className="text-xs text-[#87918b]">اعضای واجد شرایط</p><p className="mt-2 text-2xl font-extrabold">{report.eligibleCount}</p></div>
        <div className="rounded-xl bg-[#f7f8f5] p-4"><p className="text-xs text-[#87918b]">اعضای تکمیل‌کننده</p><p className="mt-2 text-2xl font-extrabold">{report.completedCount}</p></div>
        <div className="rounded-xl bg-[#f7f8f5] p-4"><p className="text-xs text-[#87918b]">نرخ تکمیل</p><p className="mt-2 text-2xl font-extrabold">{report.completionPercent}٪</p></div>
      </div>
    </section>
    <section className="rounded-2xl border border-[#e7e8e1] bg-white p-6">
      <h2 className="font-extrabold">میانگین تجمیعی ابعاد</h2>
      <p className="mt-1 text-xs leading-6 text-[#87918b]">میانگین نمره نرمال‌شده پاسخ‌های تکمیل‌شده؛ هیچ نتیجه فردی در این گزارش نمایش داده نمی‌شود.</p>
      <div className="mt-5 space-y-5">{report.dimensions?.length ? report.dimensions.map(dimension=><div key={dimension.dimensionKey}>
        <div className="flex items-center justify-between gap-3 text-sm"><strong>{dimension.dimensionKey}</strong><span className="text-xs text-[#668675]">{dimension.meanNormalizedPercent}٪ · n={dimension.sampleSize}</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e4e9e3]"><div className="h-full rounded-full bg-[#789486]" style={{width:`${Math.max(0,Math.min(100,dimension.meanNormalizedPercent))}%`}}/></div>
      </div>) : <p className="text-xs text-[#87918b]">داده کافی برای ابعاد گزارش وجود ندارد.</p>}</div>
    </section>
    <p className="rounded-xl bg-[#f2f5f0] p-4 text-xs leading-6 text-[#718077]">برای جلوگیری از شناسایی پاسخ‌دهندگان، گزارش فقط با حداقل پنج عضو واجد شرایط و پنج نتیجه تکمیل‌شده فعال می‌شود. نتایج فردی، پاسخ خام و اطلاعات هویتی در این خروجی وجود ندارد.</p>
  </div>;
}
