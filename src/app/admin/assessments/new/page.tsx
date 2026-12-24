import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AssessmentBuilder } from "@/components/admin/AssessmentBuilder";

export const dynamic = "force-dynamic";

export default async function NewAssessmentPage(){
  const categories=await prisma.assessmentCategory.findMany({orderBy:[{sortOrder:"asc"},{title:"asc"}],select:{id:true,slug:true,title:true}});
  return <section>
    <Link href="/admin/assessments" className="text-xs font-bold text-[#668675]">بازگشت به آزمون‌ها</Link>
    <p className="eyebrow mt-6">ایجاد محتوای ارزیابی</p><h1 className="mt-2 text-3xl font-extrabold">ساخت آزمون جدید</h1>
    <p className="mt-2 text-sm leading-7 text-[#7d8983]">آزمون جدید ابتدا به‌صورت پیش‌نویس ایجاد می‌شود و تا زمان تکمیل بازبینی علمی و مجوزها در سایت عمومی نمایش داده نخواهد شد.</p>
    {categories.length===0?<div className="mt-8 rounded-[24px] border border-dashed border-[#d9dfd8] bg-white p-8"><h2 className="font-bold">ابتدا دسته‌بندی بساز</h2><p className="mt-2 text-sm text-[#7b8780]">برای ثبت آزمون باید حداقل یک دسته‌بندی داشته باشی.</p><Link href="/admin/categories" className="mt-4 inline-flex rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white">مدیریت دسته‌بندی‌ها</Link></div>:<div className="mt-8"><AssessmentBuilder categories={categories}/></div>}
  </section>;
}
