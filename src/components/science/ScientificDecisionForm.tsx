"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileWarning, RotateCcw, XCircle } from "lucide-react";

type Decision="APPROVED"|"REVISION_REQUIRED"|"REJECTED";

export function ScientificDecisionForm({versionId,blockers}:{versionId:string;blockers:string[]}){
  const router=useRouter();
  const [decision,setDecision]=useState<Decision>("REVISION_REQUIRED");
  const [notes,setNotes]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy)return;
    setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch(`/api/scientific-review/versions/${encodeURIComponent(versionId)}/decision`,{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({decision,notes:notes.trim()||null}),
      });
      const body=await response.json();
      if(!response.ok){
        const issues=Array.isArray(body?.error?.blockers)?body.error.blockers.join("، "):"";
        throw new Error([body?.error?.message||"ثبت تصمیم بازبینی انجام نشد.",issues].filter(Boolean).join(" "));
      }
      setNotice("تصمیم بازبینی به‌صورت مستقل و غیرقابل‌ویرایش ثبت شد.");
      router.refresh();
    }catch(caught){setError(caught instanceof Error?caught.message:"خطای نامشخص رخ داد.");}
    finally{setBusy(false);}
  }

  return <form onSubmit={submit} className="rounded-[24px] border border-[#e7e8e1] bg-white p-6">
    <h2 className="font-extrabold">ثبت تصمیم علمی</h2>
    <p className="mt-2 text-xs leading-7 text-[#829089]">تصمیم به hash محتوای فعلی نسخه متصل می‌شود. در صورت تغییر پرونده یا کلید نمره‌گذاری، تأیید برای انتشار معتبر نخواهد بود.</p>
    {blockers.length>0&&<div className="mt-5 rounded-2xl bg-[#fbf5eb] p-4"><div className="flex items-center gap-2 text-xs font-bold text-[#8b7145]"><FileWarning size={16}/> موارد مانع تأیید/انتشار</div><ul className="mt-3 list-disc space-y-1 pr-5 text-xs leading-6 text-[#806f54]">{blockers.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      <button type="button" onClick={()=>setDecision("APPROVED")} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold ${decision==="APPROVED"?"border-[#789486] bg-[#edf4ed] text-[#52715d]":"border-[#e8e8e1] text-[#7b8780]"}`}><CheckCircle2 size={16}/> تأیید</button>
      <button type="button" onClick={()=>setDecision("REVISION_REQUIRED")} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold ${decision==="REVISION_REQUIRED"?"border-[#cdbb92] bg-[#f8f3e8] text-[#8b754c]":"border-[#e8e8e1] text-[#7b8780]"}`}><RotateCcw size={16}/> نیازمند اصلاح</button>
      <button type="button" onClick={()=>setDecision("REJECTED")} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold ${decision==="REJECTED"?"border-[#d7aaaa] bg-[#f9eeee] text-[#9b6262]":"border-[#e8e8e1] text-[#7b8780]"}`}><XCircle size={16}/> رد</button>
    </div>
    <label className="mt-5 block text-xs font-bold text-[#607168]">یادداشت و استدلال بازبین<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={5} maxLength={12000} placeholder="نقاط قوت، محدودیت‌ها، مستندات بررسی‌شده و اصلاحات لازم را دقیق بنویسید." className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm leading-7 outline-none focus:border-[#789486]"/></label>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs leading-6 text-red-700">{error}</p>}
    {notice&&<p role="status" className="mt-4 rounded-xl bg-[#edf4ed] p-3 text-xs leading-6 text-[#52715d]">{notice}</p>}
    <button disabled={busy||(decision!=="APPROVED"&&!notes.trim())||(decision==="APPROVED"&&blockers.length>0)} className="mt-5 w-full rounded-full bg-[#172a3a] px-6 py-3.5 text-xs font-bold text-white disabled:opacity-40">{busy?"در حال ثبت...":"ثبت تصمیم بازبینی"}</button>
  </form>;
}
