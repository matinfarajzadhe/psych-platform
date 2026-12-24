"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Activity, LoaderCircle, LogOut, UserRound } from "lucide-react";

type User = { id: string; mobile: string; displayName: string | null; role: string };
type DimensionScore = { dimensionKey: string; normalizedPercent: number; answeredQuestions: number };
type Attempt = {
  id: string;
  status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
  startedAt: string;
  completedAt: string | null;
  result: { dimensions?: DimensionScore[]; answeredQuestions?: number; totalQuestions?: number } | null;
  assessment: { title: string; slug: string; version: number; estimatedMins: number };
};
type HistoryResponse = { attempts: Attempt[]; page: { hasMore: boolean; nextCursor: string | null } };

const dateFormatter = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

export function AccountPanel() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const loadHistory = useCallback(async (nextCursor?: string) => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const query = new URLSearchParams({ limit: "10" });
      if (nextCursor) query.set("cursor", nextCursor);
      const response = await fetch(`/api/account/attempts?${query.toString()}`, { cache: "no-store" });
      const body = await response.json() as HistoryResponse & { error?: { message?: string } };
      if (!response.ok) throw new Error(body.error?.message || "دریافت سوابق آزمون انجام نشد.");
      setAttempts((current) => nextCursor ? [...current, ...body.attempts] : body.attempts);
      setCursor(body.page.nextCursor);
      setHasMore(body.page.hasMore);
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : "خطای نامشخص در دریافت سوابق.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => ({ ok: response.ok, body: await response.json() }))
      .then(({ ok, body }) => {
        if (!active) return;
        if (!ok || !body.user) { router.replace("/login"); return; }
        setUser(body.user as User);
        void loadHistory();
      })
      .catch(() => { if (active) setError("دریافت اطلاعات حساب انجام نشد."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router, loadHistory]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
  }

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-[#718087]"><LoaderCircle className="animate-spin" />در حال دریافت حساب...</div>;
  if (!user) return <div className="container py-20 text-center text-sm text-red-700">{error || "در حال انتقال به صفحه ورود..."}</div>;

  return <section className="container max-w-4xl py-16">
    <div className="rounded-[30px] border border-[#e8e5dd] bg-white p-8 shadow-[0_18px_60px_rgba(23,42,58,.06)] md:p-10">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf0eb] text-[#668675]"><UserRound size={25} /></div>
      <p className="eyebrow mt-6">حساب کاربری</p><h1 className="mt-2 text-3xl font-extrabold">{user.displayName || "خوش آمدی"}</h1>
      <p className="mt-3 text-sm text-[#718087]" dir="ltr">{user.mobile}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/assessments" className="rounded-2xl bg-[#f3f5f0] p-5 transition hover:bg-[#eaf0eb]"><strong>ارزیابی‌ها</strong><p className="mt-2 text-xs leading-6 text-[#78848b]">مشاهده ارزیابی‌های منتشرشده</p></Link>
        <div className="rounded-2xl border border-[#eeece6] p-5"><strong>سوابق ارزیابی</strong><p className="mt-2 text-xs leading-6 text-[#78848b]">آزمون‌های تکمیل‌شده و نیمه‌تمام حساب شما</p></div>
      </div>

      <div className="mt-10 border-t border-[#eeece6] pt-8">
        <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-extrabold">تاریخچه آزمون‌ها</h2><Activity className="text-[#789486]" size={20} /></div>
        {historyError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{historyError}</p>}
        {attempts.length === 0 && !historyLoading && !historyError && <p className="mt-5 rounded-2xl bg-[#f7f8f5] p-6 text-sm leading-7 text-[#78848b]">هنوز آزمونی با این حساب ثبت نشده است. می‌توانی از بخش ارزیابی‌ها شروع کنی.</p>}
        <div className="mt-5 space-y-3">
          {attempts.map((attempt) => <article key={attempt.id} className="rounded-2xl border border-[#eeece6] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h3 className="font-bold">{attempt.assessment.title}</h3><p className="mt-1 text-xs text-[#8b9690]">نسخه {attempt.assessment.version} · {dateFormatter.format(new Date(attempt.startedAt))}</p></div>
              <span className={attempt.status === "COMPLETED" ? "rounded-full bg-[#eaf2eb] px-3 py-1 text-xs font-bold text-[#557760]" : "rounded-full bg-[#f5f1e7] px-3 py-1 text-xs font-bold text-[#8b7446]"}>{attempt.status === "COMPLETED" ? "تکمیل‌شده" : attempt.status === "IN_PROGRESS" ? "نیمه‌تمام" : "متوقف‌شده"}</span>
            </div>
            {attempt.result?.dimensions?.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {attempt.result.dimensions.map((dimension) => <div key={dimension.dimensionKey} className="rounded-xl bg-[#f7f8f5] p-3">
                <div className="flex justify-between gap-2 text-xs"><span>{dimension.dimensionKey}</span><strong>{new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(dimension.normalizedPercent)}٪</strong></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e4e9e3]"><div className="h-full rounded-full bg-[#789486]" style={{ width: `${Math.max(0, Math.min(100, dimension.normalizedPercent))}%` }} /></div>
              </div>)}
            </div> : null}
            {attempt.status === "IN_PROGRESS" && <Link href={`/assessments/${attempt.assessment.slug}`} className="mt-4 inline-block text-xs font-bold text-[#668675]">مشاهده ارزیابی</Link>}
          </article>)}
        </div>
        {historyLoading && <div className="mt-5 flex items-center justify-center gap-2 text-sm text-[#718087]"><LoaderCircle className="animate-spin" size={16} />در حال دریافت...</div>}
        {hasMore && !historyLoading && <button onClick={() => cursor && void loadHistory(cursor)} className="mt-5 w-full rounded-full border border-[#e7e5dd] px-5 py-3 text-sm font-bold text-[#5d6c6d]">نمایش سوابق بیشتر</button>}
      </div>

      {(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && <Link href="/admin" className="mt-8 ml-3 inline-flex items-center gap-2 rounded-full bg-[#edf2ed] px-5 py-3 text-sm font-bold text-[#56715f]">ورود به پنل مدیریت</Link>}
      {(user.role === "SCIENTIFIC_REVIEWER" || user.role === "SUPER_ADMIN") && <Link href="/scientific-review" className="mt-8 ml-3 inline-flex items-center gap-2 rounded-full bg-[#edf2ed] px-5 py-3 text-sm font-bold text-[#56715f]">ورود به پنل بازبینی علمی</Link>}
      <Link href="/organizations" className="mt-8 ml-3 inline-flex items-center gap-2 rounded-full bg-[#edf2ed] px-5 py-3 text-sm font-bold text-[#56715f]">فضای سازمانی</Link>
      <button onClick={logout} className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#e7e5dd] px-5 py-3 text-sm font-bold text-[#5d6c6d]"><LogOut size={16} /> خروج از حساب</button>
    </div>
  </section>;
}
