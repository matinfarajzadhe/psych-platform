"use client";

import { FormEvent, useEffect, useState } from "react";

type Category={id:string;slug:string;title:string;description:string|null;_count:{assessments:number}};

export function CategoryManager(){
  const [categories,setCategories]=useState<Category[]>([]);
  const [slug,setSlug]=useState("");
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  async function load(): Promise<Category[]> {
    const response=await fetch("/api/admin/categories",{cache:"no-store"});
    const body=await response.json();
    if(!response.ok)throw new Error(body?.error?.message||"دریافت دسته‌ها ناموفق بود.");
    return body.categories as Category[];
  }
  useEffect(()=>{
    let active=true;
    load()
      .then((items)=>{if(active)setCategories(items);})
      .catch((caught)=>{if(active)setError(caught instanceof Error?caught.message:"خطای نامشخص");});
    return ()=>{active=false;};
  },[]);

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy)return;
    setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/admin/categories",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug,title,description})});
      const body=await response.json();
      if(!response.ok)throw new Error(body?.error?.message||"ثبت دسته‌بندی انجام نشد.");
      setSlug("");setTitle("");setDescription("");setNotice("دسته‌بندی با موفقیت ایجاد شد.");setCategories(await load());
    }catch(caught){setError(caught instanceof Error?caught.message:"خطای نامشخص");}
    finally{setBusy(false);}
  }

  return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
    <section className="rounded-[24px] border border-[#e8e8e1] bg-white p-6">
      <h2 className="font-extrabold">دسته‌های موجود</h2>
      <div className="mt-5 space-y-3">{categories.length===0?<p className="text-sm text-[#87918b]">هنوز دسته‌ای ایجاد نشده است.</p>:categories.map((category)=><div key={category.id} className="flex items-center justify-between gap-4 rounded-2xl bg-[#f7f8f4] p-4"><div><p className="font-bold">{category.title}</p><p className="mt-1 text-[11px] text-[#8b9690]" dir="ltr">{category.slug}</p></div><span className="text-xs text-[#7b8780]">{category._count.assessments} آزمون</span></div>)}</div>
    </section>
    <form onSubmit={submit} className="h-fit rounded-[24px] border border-[#e8e8e1] bg-white p-6">
      <h2 className="font-extrabold">ایجاد دسته جدید</h2>
      <label className="mt-5 block text-xs font-bold text-[#607168]">عنوان دسته</label><input value={title} onChange={(e)=>setTitle(e.target.value)} required minLength={2} maxLength={100} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none focus:border-[#789486]"/>
      <label className="mt-4 block text-xs font-bold text-[#607168]">شناسه انگلیسی (slug)</label><input value={slug} onChange={(e)=>setSlug(e.target.value.toLowerCase().replace(/\s+/g,"-"))} required dir="ltr" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-left text-sm outline-none focus:border-[#789486]"/>
      <label className="mt-4 block text-xs font-bold text-[#607168]">توضیح (اختیاری)</label><textarea value={description} onChange={(e)=>setDescription(e.target.value)} maxLength={500} rows={3} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none focus:border-[#789486]"/>
      {error&&<p role="alert" className="mt-4 text-xs leading-6 text-red-700">{error}</p>}{notice&&<p role="status" className="mt-4 text-xs leading-6 text-[#54745f]">{notice}</p>}
      <button disabled={busy} className="mt-5 w-full rounded-full bg-[#172a3a] px-5 py-3.5 text-xs font-bold text-white disabled:opacity-50">{busy?"در حال ثبت...":"ثبت دسته‌بندی"}</button>
    </form>
  </div>;
}
