"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LoaderCircle, LogOut, UserRound } from "lucide-react";

type User = { id:string; mobile:string; displayName:string|null; role:string };

export function AccountPanel() {
  const router=useRouter();
  const [user,setUser]=useState<User|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  useEffect(()=>{
    fetch("/api/auth/session",{cache:"no-store"})
      .then(async response=>({ok:response.ok,body:await response.json()}))
      .then(({ok,body})=>{
        if(!ok||!body.user){router.replace("/login");return;}
        setUser(body.user as User);
      })
      .catch(()=>setError("دریافت اطلاعات حساب انجام نشد."))
      .finally(()=>setLoading(false));
  },[router]);

  async function logout(){
    await fetch("/api/auth/logout",{method:"POST"});
    router.replace("/");
  }

  if(loading)return <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-[#718087]"><LoaderCircle className="animate-spin"/>در حال دریافت حساب...</div>;
  if(!user)return <div className="container py-20 text-center text-sm text-red-700">{error||"در حال انتقال به صفحه ورود..."}</div>;

  return <section className="container max-w-3xl py-16">
    <div className="rounded-[30px] border border-[#e8e5dd] bg-white p-8 shadow-[0_18px_60px_rgba(23,42,58,.06)] md:p-10">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf0eb] text-[#668675]"><UserRound size={25}/></div>
      <p className="eyebrow mt-6">حساب کاربری</p><h1 className="mt-2 text-3xl font-extrabold">{user.displayName||"خوش آمدی"}</h1>
      <p className="mt-3 text-sm text-[#718087]" dir="ltr">{user.mobile}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/assessments" className="rounded-2xl bg-[#f3f5f0] p-5 transition hover:bg-[#eaf0eb]"><strong>ارزیابی‌ها</strong><p className="mt-2 text-xs leading-6 text-[#78848b]">مشاهده ارزیابی‌های منتشرشده</p></Link>
        <div className="rounded-2xl border border-[#eeece6] p-5"><strong>تاریخچه آزمون‌ها</strong><p className="mt-2 text-xs leading-6 text-[#78848b]">اتصال سوابق به حساب در مرحله بعد تکمیل می‌شود.</p></div>
      </div>
      {(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && <Link href="/admin" className="mt-8 ml-3 inline-flex items-center gap-2 rounded-full bg-[#edf2ed] px-5 py-3 text-sm font-bold text-[#56715f]">ورود به پنل مدیریت</Link>}
      <button onClick={logout} className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#e7e5dd] px-5 py-3 text-sm font-bold text-[#5d6c6d]"><LogOut size={16}/> خروج از حساب</button>
    </div>
  </section>;
}
