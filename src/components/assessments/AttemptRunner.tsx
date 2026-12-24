"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, LoaderCircle, LockKeyhole } from "lucide-react";

type Question = { id: string; prompt: string; sortOrder: number; options: { id: string; label: string; sortOrder: number }[] };
type AttemptPayload = {
  attempt: { id: string; status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED"; answeredQuestions: number; totalQuestions: number; expiresAt: string | null };
  assessment: { title: string; version: number; estimatedMins: number };
  questions: Question[];
  answers: Record<string, string>;
  result: Result | null;
};
type Result = { answeredQuestions: number; totalQuestions: number; isComplete: boolean; completedAt?: string; dimensions: { dimensionKey: string; rawWeightedMean: number; normalizedPercent: number; answeredQuestions: number }[] };

export function AttemptRunner() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = params.attemptId;
  const [token, setToken] = useState("");
  const [data, setData] = useState<AttemptPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busyQuestion, setBusyQuestion] = useState("");
  const [completing, setCompleting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (accessToken: string) => {
    const response = await fetch(`/api/attempts/${encodeURIComponent(attemptId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store",
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body?.error?.message || "بازیابی آزمون انجام نشد.");
    setData(body as AttemptPayload);
    setAnswers(body.answers ?? {});
    if (body.result) setResult(body.result as Result);
  }, [attemptId]);

  useEffect(() => {
    const accessToken = sessionStorage.getItem(`psych-attempt:${attemptId}`) || "";
    if (!accessToken) {
      setError("کلید دسترسی این آزمون در مرورگر پیدا نشد. اگر نشست قبلی بسته شده باشد، امکان بازیابی آزمون مهمان وجود ندارد.");
      setLoading(false);
      return;
    }
    setToken(accessToken);
    refresh(accessToken).catch((caught) => setError(caught instanceof Error ? caught.message : "بازیابی آزمون ناموفق بود.")).finally(() => setLoading(false));
  }, [attemptId, refresh]);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const progress = data?.questions.length ? (answeredCount / data.questions.length) * 100 : 0;

  async function choose(questionId: string, optionId: string) {
    if (!token || busyQuestion || result) return;
    setBusyQuestion(questionId);
    setError("");
    try {
      const response = await fetch(`/api/attempts/${encodeURIComponent(attemptId)}/answers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ questionId, optionId }),
      });
      const body = await response.json();
      if (!response.ok) {
        if (response.status === 409) await refresh(token);
        throw new Error(body?.error?.message || "ذخیره پاسخ انجام نشد.");
      }
      setAnswers((current) => ({ ...current, [questionId]: optionId }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ذخیره پاسخ ناموفق بود.");
    } finally {
      setBusyQuestion("");
    }
  }

  async function complete() {
    if (!token || completing || !data || answeredCount !== data.questions.length) return;
    setCompleting(true);
    setError("");
    try {
      const response = await fetch(`/api/attempts/${encodeURIComponent(attemptId)}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: "{}",
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message || "نهایی‌سازی آزمون انجام نشد.");
      setResult(body.result as Result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "نهایی‌سازی آزمون ناموفق بود.");
    } finally {
      setCompleting(false);
    }
  }

  if (loading) return <div className="container flex min-h-screen items-center justify-center gap-3 text-[#63716b]"><LoaderCircle className="animate-spin" size={22}/>در حال آماده‌سازی آزمون...</div>;

  if (!data) return <main className="container flex min-h-screen max-w-2xl flex-col items-center justify-center text-center"><LockKeyhole size={32} className="text-[#789486]"/><h1 className="mt-5 text-2xl font-extrabold">دسترسی به آزمون برقرار نشد</h1><p className="mt-3 text-sm leading-8 text-[#78848b]">{error}</p><Link href="/assessments" className="mt-7 rounded-full bg-[#172a3a] px-6 py-3 text-sm font-bold text-white">بازگشت به ارزیابی‌ها</Link></main>;

  if (result) return <main className="min-h-screen bg-[#faf9f6] py-16"><section className="container max-w-3xl">
    <div className="rounded-[30px] border border-[#e7e5dc] bg-white p-8 shadow-[0_18px_60px_rgba(23,42,58,.06)] md:p-12">
      <div className="flex items-center gap-3 text-[#668675]"><CheckCircle2 size={26}/><span className="text-sm font-bold">ارزیابی تکمیل شد</span></div>
      <h1 className="mt-5 text-3xl font-extrabold">خلاصه نتیجه مقدماتی</h1>
      <p className="mt-3 text-sm leading-8 text-[#78848b]">این امتیازها بر اساس قواعد نمره‌گذاری ثبت‌شده برای نسخه آزمون محاسبه شده‌اند. تفسیر علمی هر بُعد باید بر اساس مستندات تأییدشده همان ابزار انجام شود.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">{result.dimensions.map((dimension) => <div key={dimension.dimensionKey} className="rounded-2xl bg-[#f5f6f1] p-5">
        <div className="flex items-center justify-between gap-3"><span className="font-bold">{dimension.dimensionKey}</span><strong className="text-lg text-[#668675]">{new Intl.NumberFormat("fa-IR").format(dimension.normalizedPercent)}٪</strong></div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e1e6df]"><div className="h-full rounded-full bg-[#789486]" style={{ width: `${Math.min(100, Math.max(0, dimension.normalizedPercent))}%` }}/></div>
        <p className="mt-3 text-xs text-[#87918f]">میانگین وزنی: {new Intl.NumberFormat("fa-IR").format(dimension.rawWeightedMean)}</p>
      </div>)}</div>
      <div className="mt-8 rounded-2xl border border-[#e6e5dc] p-5 text-sm leading-8 text-[#77827f]">این خلاصه، تشخیص یا توصیه درمانی نیست. دسترسی مهمان به نتیجه روی همین مرورگر و تا زمان اعتبار کلید نشست نگهداری می‌شود؛ برای نگهداری دائمی باید حساب کاربری ایجاد و نتیجه به آن متصل شود.</div>
      <Link href="/assessments" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-6 py-3 text-sm font-bold text-white">بازگشت به ارزیابی‌ها <ArrowLeft size={16}/></Link>
    </div>
  </section></main>;

  return <main className="min-h-screen bg-[#faf9f6] pb-20">
    <header className="border-b border-[#e9e6de] bg-white"><div className="container flex h-20 items-center justify-between gap-5">
      <Link href="/" className="text-xl font-extrabold">آگاه<span className="text-[#789486]">.</span></Link>
      <div className="text-left"><p className="text-sm font-bold">{data.assessment.title}</p><p className="mt-1 text-[11px] text-[#8b9492]">نسخه {data.assessment.version} · {data.assessment.estimatedMins} دقیقه</p></div>
    </div></header>
    <section className="container max-w-3xl py-10 md:py-14">
      <div className="flex items-center justify-between text-xs text-[#7b858b]"><span>پیشرفت ارزیابی</span><span>{new Intl.NumberFormat("fa-IR").format(answeredCount)} از {new Intl.NumberFormat("fa-IR").format(data.questions.length)} سؤال</span></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e3e7e0]"><div className="h-full rounded-full bg-[#789486] transition-all" style={{ width: `${progress}%` }}/></div>
      <div className="mt-10 space-y-5">{data.questions.map((question,index)=><article key={question.id} className="rounded-[25px] border border-[#e8e5dd] bg-white p-6 md:p-8">
        <div className="text-xs font-bold text-[#789486]">سؤال {new Intl.NumberFormat("fa-IR").format(index+1)}</div>
        <h2 className="mt-4 text-lg font-bold leading-9">{question.prompt}</h2>
        <div className="mt-6 grid gap-3">{question.options.map((option)=><button key={option.id} type="button" onClick={()=>choose(question.id,option.id)} disabled={Boolean(busyQuestion)} aria-pressed={answers[question.id]===option.id} className={`flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-right text-sm transition disabled:opacity-60 ${answers[question.id]===option.id?"border-[#789486] bg-[#edf2ed] text-[#496456]":"border-[#eeece6] bg-white hover:border-[#bacbbf] hover:bg-[#fafbf8]"}`}>
          <span>{option.label}</span>{answers[question.id]===option.id?<CheckCircle2 size={18} className="shrink-0 text-[#668675]"/>:<span className="h-4 w-4 shrink-0 rounded-full border border-[#cbd3cc]"/>}
        </button>)}</div>
        {busyQuestion===question.id && <p className="mt-3 text-xs text-[#87918f]">در حال ذخیره پاسخ...</p>}
      </article>)}</div>
      {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm leading-7 text-red-700">{error}</p>}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#e8e5dd] bg-white p-5">
        <p className="text-xs leading-6 text-[#82908b]">پاسخ‌ها پس از هر انتخاب ذخیره می‌شوند. تا پایان مهلت نشست می‌توانی به آزمون بازگردی.</p>
        <button type="button" onClick={complete} disabled={completing || busyQuestion!=="" || answeredCount!==data.questions.length} className="inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-7 py-3.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{completing?"در حال محاسبه...":"ثبت نهایی و مشاهده نتیجه"} <ArrowLeft size={16}/></button>
      </div>
    </section>
  </main>;
}
