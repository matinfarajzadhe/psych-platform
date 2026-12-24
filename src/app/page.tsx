import Link from "next/link";
import { ArrowLeft, Brain, HeartHandshake, Compass, Sparkles, ShieldCheck, ChartNoAxesCombined } from "lucide-react";

const categories = [
  { icon: Brain, title: "شخصیت‌شناسی", desc: "شناخت ویژگی‌ها، ترجیحات و الگوهای رفتاری", tone: "bg-[#e9eee8]" },
  { icon: HeartHandshake, title: "روابط و دلبستگی", desc: "درک بهتر الگوهای ارتباطی و عاطفی", tone: "bg-[#f1e9e1]" },
  { icon: Compass, title: "استعداد و مسیر شغلی", desc: "کشف علایق، ارزش‌ها و مسیرهای مناسب", tone: "bg-[#e8edf2]" },
];
const features = [
  { icon: ShieldCheck, title: "ارزیابی مسئولانه", desc: "تفسیر نتایج بر پایه مستندات علمی و با بیان محدودیت‌ها." },
  { icon: ChartNoAxesCombined, title: "نتایج قابل فهم", desc: "نمایش روشن امتیازها و ابعاد مختلف هر ارزیابی." },
  { icon: Sparkles, title: "بینش شخصی‌سازی‌شده", desc: "گزارش‌هایی متناسب با پاسخ‌ها، نه متن‌های تکراری." },
];

export default function HomePage() {
  return <main className="overflow-hidden">
    <header className="container flex h-20 items-center justify-between">
      <Link href="/" className="text-2xl font-extrabold tracking-tight">آگاه<span className="text-[#789486]">.</span></Link>
      <nav className="hidden items-center gap-8 text-sm text-[#526271] md:flex">
        <Link href="/assessments">آزمون‌ها</Link><a href="#approach">رویکرد ما</a><a href="#about">درباره ما</a>
      </nav>
      <div className="flex items-center gap-3">
        <Link href="/login" className="hidden rounded-full px-5 py-2.5 text-sm font-semibold md:block">ورود</Link>
        <Link href="/assessments" className="rounded-full bg-[#172a3a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#29465c]">شروع خودشناسی</Link>
      </div>
    </header>

    <section className="container relative grid min-h-[620px] items-center gap-10 py-16 md:grid-cols-[1.05fr_.95fr]">
      <div className="relative z-10">
        <span className="eyebrow">خودشناسی، با نگاهی دقیق‌تر</span>
        <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.55] tracking-tight md:text-6xl">شناخت خودت،<br/><span className="text-[#789486]">آغاز انتخاب‌های بهتر.</span></h1>
        <p className="mt-6 max-w-xl text-base leading-9 text-[#63717b] md:text-lg">فضایی برای شناخت الگوهای شخصیتی، درک روابط و کشف توانمندی‌ها؛ با ارزیابی‌های ساختارمند و گزارش‌هایی که به زبان روشن با تو صحبت می‌کنند.</p>
        <div className="mt-9 flex flex-wrap items-center gap-4">
          <Link href="/assessments" className="inline-flex items-center gap-3 rounded-full bg-[#172a3a] px-7 py-4 text-sm font-bold text-white shadow-[0_18px_60px_rgba(23,42,58,.12)] transition hover:-translate-y-1">مشاهده ارزیابی‌ها <ArrowLeft size={17}/></Link>
          <span className="text-xs text-[#87918f]">شروعی آرام برای شناختی عمیق‌تر</span>
        </div>
        <div className="mt-12 flex gap-8 border-t border-[#e7e4dc] pt-6">
          <div><div className="text-xl font-extrabold">علم‌محور</div><div className="mt-1 text-xs text-[#7b858b]">با توجه به اعتبار ابزارها</div></div>
          <div><div className="text-xl font-extrabold">شخصی‌سازی‌شده</div><div className="mt-1 text-xs text-[#7b858b]">متناسب با پاسخ‌های تو</div></div>
        </div>
      </div>
      <div className="relative mx-auto flex aspect-square w-full max-w-[500px] items-center justify-center">
        <div className="gradient-orb absolute inset-5 rounded-[42%] shadow-[0_18px_60px_rgba(23,42,58,.08)]"/>
        <div className="absolute inset-0 rounded-full border border-[#d9e1d9] animate-[spin_45s_linear_infinite]"/>
        <div className="absolute inset-8 rounded-full border border-dashed border-[#c6d3c9]"/>
        <div className="float relative flex h-64 w-64 items-center justify-center rounded-full border border-white/80 bg-white/45 shadow-[0_30px_90px_rgba(23,42,58,.12)] backdrop-blur-xl">
          <div className="absolute inset-5 rounded-full border border-white/90"/>
          <Brain size={112} strokeWidth={1} className="text-[#58796b]"/>
          <div className="absolute -right-7 top-10 rounded-2xl border border-white bg-white/85 px-4 py-3 shadow-lg backdrop-blur"><span className="text-xs text-[#73827b]">شناخت</span><div className="font-bold">خودآگاهی</div></div>
          <div className="absolute -bottom-4 -left-8 rounded-2xl border border-white bg-white/85 px-4 py-3 shadow-lg backdrop-blur"><span className="text-xs text-[#73827b]">رشد</span><div className="font-bold">انتخاب آگاهانه</div></div>
        </div>
        <div className="absolute right-8 top-12 h-3 w-3 rounded-full bg-[#b99a62] shadow-[0_0_24px_8px_rgba(185,154,98,.25)]"/>
        <div className="absolute bottom-16 right-3 h-2 w-2 rounded-full bg-[#789486]"/>
      </div>
    </section>

    <section id="assessments" className="bg-white py-24"><div className="container">
      <div className="flex flex-wrap items-end justify-between gap-5"><div><span className="eyebrow">مسیرهای شناخت</span><h2 className="mt-3 text-3xl font-extrabold">از کجا شروع کنیم؟</h2></div><p className="max-w-md text-sm leading-8 text-[#78848b]">موضوعی را انتخاب کن که این روزها بیشتر به شناخت آن نیاز داری.</p></div>
      <div className="mt-10 grid gap-5 md:grid-cols-3">{categories.map(({icon:Icon,title,desc,tone})=><article key={title} className="group rounded-[28px] border border-[#eeece6] p-7 transition duration-300 hover:-translate-y-2 hover:shadow-[0_18px_60px_rgba(23,42,58,.08)]"><div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${tone}`}><Icon size={26} strokeWidth={1.6}/></div><h3 className="mt-7 text-xl font-bold">{title}</h3><p className="mt-3 min-h-14 text-sm leading-7 text-[#7b858b]">{desc}</p><a href="#about" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#668675]">به‌زودی <ArrowLeft size={16}/></a></article>)}</div>
    </div></section>

    <section id="approach" className="container py-24"><div className="mx-auto max-w-2xl text-center"><span className="eyebrow">رویکرد آگاه</span><h2 className="mt-3 text-3xl font-extrabold">نتیجه‌ای فراتر از یک نمره</h2><p className="mt-4 text-sm leading-8 text-[#78848b]">ارزیابی خوب باید قابل فهم، مسئولانه و کاربردی باشد. ما تجربه را حول همین سه اصل طراحی می‌کنیم.</p></div>
      <div className="mt-14 grid gap-8 md:grid-cols-3">{features.map(({icon:Icon,title,desc},i)=><div key={title} className="text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#eaf0eb] text-[#668675]"><Icon size={27}/></div><div className="mt-5 text-xs font-bold text-[#b99a62]">۰{i+1}</div><h3 className="mt-2 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-7 text-[#7b858b]">{desc}</p></div>)}</div>
    </section>
    <section id="about" className="container pb-20"><div className="rounded-[32px] bg-[#172a3a] px-8 py-12 text-white md:px-16 md:py-16"><span className="text-sm font-bold text-[#c8b58e]">یک قدم کوچک، یک شناخت تازه</span><div className="mt-4 flex flex-wrap items-end justify-between gap-8"><h2 className="max-w-xl text-3xl font-extrabold leading-relaxed">برای شناخت بهتر خودت، از یک سؤال شروع کن.</h2><Link href="#assessments" className="inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#172a3a]">انتخاب ارزیابی <ArrowLeft size={16}/></Link></div></div></section>
    <footer className="border-t border-[#e9e6de] py-8 text-center text-xs text-[#8b9497]">© آگاه — تمامی حقوق محفوظ است. این ارزیابی‌ها جایگزین تشخیص یا درمان تخصصی نیستند.</footer>
  </main>;
}
