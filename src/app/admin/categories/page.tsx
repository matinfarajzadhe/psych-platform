import { CategoryManager } from "@/components/admin/CategoryManager";

export default function AdminCategoriesPage(){
  return <section><p className="eyebrow">ساختار محتوایی</p><h1 className="mt-2 text-3xl font-extrabold">مدیریت دسته‌بندی‌ها</h1><p className="mt-2 text-sm text-[#7d8983]">دسته‌بندی‌ها ساختار اصلی کتابخانه آزمون‌ها را تشکیل می‌دهند.</p><div className="mt-8"><CategoryManager/></div></section>;
}
