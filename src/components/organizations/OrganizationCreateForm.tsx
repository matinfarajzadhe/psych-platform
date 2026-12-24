"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, LoaderCircle } from "lucide-react";

export function OrganizationCreateForm() {
  const router = useRouter();
  const [name,setName] = useState("");
  const [slug,setSlug] = useState("");
  const [legalName,setLegalName] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(busy)return;
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/organizations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,slug,legalName:legalName||null})});
      const body=await response.json();
      if(!response.ok)throw new Error(body?.error?.message||"ایجاد سازمان انجام نشد.");
      router.push(`/organizations/${body.organization.id}`);router.refresh();
    } catch(cause) {setError(cause instanceof Error?cause.message:"خطای نامشخص رخ داد.");}
    finally{setBusy(false);}
  }

  return <form onSubmit={submit} className="rounded-2xl border border-[#e7e8e1] bg-white p-6">
    <div className="flex items-center gap-2"><Building2 className="text-[#789486]" size={20}/><h2 className="font-extrabold">ایجاد سازمان جدید</h2></div>
    <div className="mt-4 grid gap-3 md:grid-cols-3">
      <label className="text-xs font-bold text-[#607168]">نام سازمان<input required minLength={2} maxLength={160} value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm"/></label>
      <label className="text-xs font-bold text-[#607168]">شناسه لاتین<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" minLength={2} maxLength={80} value={slug} onChange={e=>setSlug(e.target.value.toLowerCase())} placeholder="sample-company" dir="ltr" className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm"/></label>
      <label className="text-xs font-bold text-[#607168]">نام حقوقی (اختیاری)<input maxLength={200} value={legalName} onChange={e=>setLegalName(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm"/></label>
    </div>
    {error&&<p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
    <button disabled={busy||!name.trim()||!slug.trim()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white disabled:opacity-40">{busy?<LoaderCircle className="animate-spin" size={14}/>:<Building2 size={14}/>} ایجاد سازمان</button>
  </form>;
}
