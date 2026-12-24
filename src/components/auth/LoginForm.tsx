"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

type Stage = "mobile" | "code";

export function LoginForm() {
  const router = useRouter();
  const [stage,setStage]=useState<Stage>("mobile");
  const [mobile,setMobile]=useState("");
  const [code,setCode]=useState("");
  const [challengeId,setChallengeId]=useState("");
  const [developmentCode,setDevelopmentCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function requestCode(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/auth/otp/request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mobile}),cache:"no-store"});
      const body=await response.json();
      if(!response.ok)throw new Error(body?.error?.message||"ارسال کد انجام نشد.");
      setChallengeId(body.challengeId);
      setDevelopmentCode(body.developmentCode||"");
      setStage("code");
    }catch(caught){setError(caught instanceof Error?caught.message:"خطای نامشخص رخ داد.");}
    finally{setBusy(false);}
  }

  async function verifyCode(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/auth/otp/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mobile,challengeId,code}),cache:"no-store"});
      const body=await response.json();
      if(!response.ok)throw new Error(body?.error?.message||"تأیید کد انجام نشد.");
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const safePath = requestedPath && requestedPath.startsWith("/") && !requestedPath.startsWith("//") && !requestedPath.includes("\\")
        ? requestedPath
        : "/account";
      router.push(safePath);
    }catch(caught){setError(caught instanceof Error?caught.message:"خطای نامشخص رخ داد.");}
    finally{setBusy(false);}
  }

  return <div className="rounded-[30px] border border-[#e8e5dd] bg-white p-7 shadow-[0_18px_60px_rgba(23,42,58,.07)] md:p-9">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf0eb] text-[#668675]"><ShieldCheck size={26}/></div>
    <h1 className="mt-6 text-2xl font-extrabold">{stage==="mobile"?"ورود یا ساخت حساب":"کد تأیید را وارد کن"}</h1>
    <p className="mt-3 text-sm leading-8 text-[#78848b]">{stage==="mobile"?"با شماره موبایل وارد شو؛ در صورت نداشتن حساب، حساب کاربری به‌صورت خودکار ساخته می‌شود.":"کد شش‌رقمی ارسال‌شده را وارد کن تا شماره موبایلت تأیید شود."}</p>

    {stage==="mobile"?<form onSubmit={requestCode} className="mt-7">
      <label htmlFor="mobile" className="mb-2 block text-sm font-bold">شماره موبایل</label>
      <input id="mobile" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={mobile} onChange={(e)=>setMobile(e.target.value)} placeholder="09123456789" required maxLength={16} className="w-full rounded-2xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-4 text-left outline-none transition focus:border-[#789486]"/>
      <button disabled={busy||mobile.trim().length<10} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#172a3a] px-6 py-4 text-sm font-bold text-white disabled:opacity-45">{busy?"در حال ارسال...":"دریافت کد تأیید"} <ArrowLeft size={17}/></button>
    </form>:<form onSubmit={verifyCode} className="mt-7">
      <label htmlFor="otp" className="mb-2 block text-sm font-bold">کد شش‌رقمی</label>
      <input id="otp" type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" value={code} onChange={(e)=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="••••••" required minLength={6} maxLength={6} className="w-full rounded-2xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-4 text-center text-2xl tracking-[.45em] outline-none focus:border-[#789486]"/>
      {developmentCode&&<div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">حالت توسعه فعال است. کد آزمایشی: <strong dir="ltr" className="tracking-widest">{developmentCode}</strong></div>}
      <button disabled={busy||code.length!==6} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#172a3a] px-6 py-4 text-sm font-bold text-white disabled:opacity-45">{busy?"در حال بررسی...":"تأیید و ورود"} <ArrowLeft size={17}/></button>
      <button type="button" onClick={()=>{setStage("mobile");setCode("");setError("");}} className="mt-4 w-full text-sm font-semibold text-[#668675]">تغییر شماره موبایل</button>
    </form>}
    {error&&<p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm leading-7 text-red-700">{error}</p>}
    <p className="mt-7 border-t border-[#eeeae2] pt-5 text-xs leading-7 text-[#8b9492]">با ورود، می‌پذیری که از اطلاعات حساب برای ارائه خدمات پلتفرم استفاده شود. شرایط حریم خصوصی باید پیش از راه‌اندازی عمومی تکمیل و منتشر شود.</p>
  </div>;
}
