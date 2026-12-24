import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

export default async function ScientificReviewLayout({children}:{children:React.ReactNode}){
  const user=await getCurrentUser();
  if(!user)redirect("/login?next=/review");
  if(user.role!=="SCIENTIFIC_REVIEWER"&&user.role!=="SUPER_ADMIN")redirect("/account");
  return <div dir="rtl" className="min-h-screen bg-[#f7f8f4]">
    <header className="border-b border-[#e7e8e1] bg-white">
      <div className="container flex h-20 items-center justify-between">
        <div><Link href="/" className="text-xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link><p className="mt-1 text-[10px] font-bold text-[#87938b]">پرتال بازبینی علمی</p></div>
        <div className="text-left"><p className="text-xs font-bold">{user.mobile}</p><p className="mt-1 text-[10px] text-[#87938b]">{user.role==="SUPER_ADMIN"?"مدیر ارشد":"بازبین علمی"}</p></div>
      </div>
    </header>
    <main className="container max-w-6xl py-10">{children}</main>
  </div>;
}
