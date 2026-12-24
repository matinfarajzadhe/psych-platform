"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, ShieldCheck } from "lucide-react";

export function OrganizationInviteAccept({ token }: { token: string }) {
  const router = useRouter();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function accept() {
    if(busy)return;
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/organizations/invitations/accept",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})});
      const body=await response.json();
      if(!response.ok)throw new Error(body?.error?.message||"پذیرش دعوت انجام نشد.");
      router.push(`/organizations/${body.organization.organizationId}`);
      router.refresh();
    } catch(cause) {setError(cause instanceof Error?cause.message:"خطای نامشخص رخ داد.");}
    finally{setBusy(false);}
  }
  return <section className="w-full max-w-md rounded-3xl border border-[#e7e8e1] bg-white p-8 text-center shadow-[0_18px_60px_rgba(23,42,58,.06)]">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf4ed] text-[#668675]"><ShieldCheck size={26}/></div>
    <h1 className="mt-5 text-2xl font-extrabold text-[#172a3a]">دعوت به سازمان</h1>
    <p className="mt-3 text-sm leading-7 text-[#78848b]">با پذیرش دعوت، شماره موبایل حساب فعلی شما به عضویت سازمان اضافه می‌شود. برای امنیت، دعوت فقط برای همان شماره‌ای معتبر است که مدیر سازمان وارد کرده است.</p>
    {error&&<p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-xs leading-6 text-red-700">{error}</p>}
    <button onClick={accept} disabled={busy} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#172a3a] px-6 py-3.5 text-sm font-bold text-white disabled:opacity-40">{busy?<LoaderCircle className="animate-spin" size={16}/>:<CheckCircle2 size={16}/>} پذیرش دعوت</button>
  </section>;
}
