import Link from "next/link";
import { AccountPanel } from "@/components/auth/AccountPanel";

export default function AccountPage() {
  return <main className="min-h-screen bg-[#faf9f6]">
    <header className="border-b border-[#e9e6de] bg-white"><div className="container flex h-20 items-center justify-between"><Link href="/" className="text-2xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link><Link href="/assessments" className="text-sm font-semibold text-[#61716c]">ارزیابی‌ها</Link></div></header>
    <AccountPanel/>
  </main>;
}
