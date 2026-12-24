"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

type Props = { slug: string; assessmentTitle: string };

export function StartAssessmentForm({ slug, assessmentTitle }: Props) {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    if (!accepted || busy) return;
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/assessments/${encodeURIComponent(slug)}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentAccepted: true }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message || "شروع ارزیابی انجام نشد.");

      sessionStorage.setItem(`psych-attempt:${data.attemptId}`, data.accessToken);
      router.push(`/attempts/${data.attemptId}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "خطای نامشخص رخ داد.");
      setBusy(false);
    }
  }

  return <div className="rounded-[28px] border border-[#e8e5dd] bg-white p-7 shadow-[0_14px_48px_rgba(23,42,58,.06)]">
    <div className="flex items-center gap-3"><ShieldCheck className="text-[#789486]" size={22}/><h1 className="text-xl font-extrabold">پیش از شروع</h1></div>
    <p className="mt-4 text-sm leading-8 text-[#718087]">این ارزیابی برای افزایش آگاهی و خودشناسی طراحی شده است. نتیجه آن به‌تنهایی تشخیص پزشکی یا روان‌شناختی محسوب نمی‌شود و جایگزین مشاوره یا درمان تخصصی نیست.</p>
    <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl bg-[#f5f6f1] p-4 text-sm leading-7 text-[#52645b]">
      <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-2 h-4 w-4 accent-[#668675]"/>
      <span>متوجه شدم که این ارزیابی ابزار آگاهی‌بخش است، محدودیت‌های آن را می‌پذیرم و مایل به شروع آن هستم.</span>
    </label>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <button type="button" onClick={start} disabled={!accepted || busy} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#172a3a] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#29465c] disabled:cursor-not-allowed disabled:opacity-45">
      {busy ? "در حال آماده‌سازی..." : `شروع ${assessmentTitle}`} <ArrowLeft size={17}/>
    </button>
    <p className="mt-4 text-center text-xs text-[#8b9492]">برای حفظ حریم خصوصی، یک کلید دسترسی موقت در نشست مرورگر ذخیره می‌شود.</p>
  </div>;
}
