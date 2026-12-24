import Link from "next/link";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return <main className="min-h-screen bg-[#faf9f6]">
    <header className="border-b border-[#e9e6de] bg-white"><div className="container flex h-20 items-center justify-between"><Link href="/" className="text-2xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link><Link href="/" className="text-sm font-semibold text-[#61716c]">بازگشت به خانه</Link></div></header>
    <section className="container grid min-h-[calc(100vh-80px)] max-w-xl items-center py-14"><LoginForm/></section>
  </main>;
}
