import Link from "next/link";
import { BookOpenCheck, FolderCog, LayoutDashboard, PlusCircle, ShieldCheck } from "lucide-react";

const nav = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
  { href: "/admin/assessments", label: "مدیریت آزمون‌ها", icon: BookOpenCheck },
  { href: "/admin/assessments/new", label: "ایجاد آزمون", icon: PlusCircle },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: FolderCog },
];

export function AdminShell({ children, mobile }: { children: React.ReactNode; mobile: string }) {
  return <div className="min-h-screen bg-[#f7f7f3]" dir="rtl">
    <aside className="fixed inset-y-0 right-0 hidden w-64 border-l border-[#e7e7df] bg-white px-5 py-7 lg:block">
      <Link href="/" className="text-2xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link>
      <div className="mt-2 text-[10px] font-bold tracking-widest text-[#9aa39d]">CONTROL CENTER</div>
      <nav className="mt-10 space-y-2">{nav.map(({href,label,icon:Icon})=><Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#64726d] transition hover:bg-[#eff3ef] hover:text-[#456454]"><Icon size={18}/>{label}</Link>)}</nav>
      <div className="absolute inset-x-5 bottom-6 rounded-2xl bg-[#f2f5f0] p-4"><div className="flex items-center gap-2 text-xs font-bold text-[#557261]"><ShieldCheck size={16}/> پنل امن مدیریت</div><p className="mt-2 text-[11px] leading-6 text-[#87918b]">عملیات مدیریتی باید با نقش و مجوز معتبر انجام شوند.</p></div>
    </aside>
    <div className="lg:pr-64">
      <header className="sticky top-0 z-20 border-b border-[#e7e7df] bg-white/90 backdrop-blur">
        <div className="container flex min-h-16 items-center justify-between gap-4">
          <div><p className="text-sm font-extrabold">مدیریت پلتفرم</p><p className="mt-1 text-[10px] text-[#8b9690]">حساب: {mobile}</p></div>
          <Link href="/" className="text-xs font-bold text-[#668675]">مشاهده سایت اصلی</Link>
        </div>
        <nav className="flex gap-2 overflow-x-auto border-t border-[#f0efe9] px-4 py-2 lg:hidden">{nav.map(({href,label,icon:Icon})=><Link key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#f4f6f2] px-3 py-2 text-[11px] font-bold text-[#607368]"><Icon size={14}/>{label}</Link>)}</nav>
      </header>
      <main className="container max-w-7xl py-8 md:py-10">{children}</main>
    </div>
  </div>;
}
