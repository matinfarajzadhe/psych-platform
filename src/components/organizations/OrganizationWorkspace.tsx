"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Users, Layers, ClipboardList, LoaderCircle, CheckCircle2 } from "lucide-react";

type Group = { id: string; name: string; _count: { members: number; assignments: number } };
type Member = { id: string; role: string; user: { id: string; mobile: string; displayName: string | null } };
type Assignment = { id: string; title: string; status: string; dueAt: string | null; group: { name: string } | null; version: { version: number; assessment: { title: string; slug: string } }; _count: { attempts: number } };
type PublishedVersion = { id: string; title: string; slug: string; version: number };
type Invitation = { id: string; mobile: string; role: string; expiresAt: string; acceptedAt: string | null; revokedAt: string | null; groups: { id: string; name: string }[] };
type AvailableAssignment = { id: string; title: string; instructions: string | null; dueAt: string | null; allowRetake: boolean; group: string | null; assessment: { title: string; slug: string }; version: number; estimatedMins: number; latestAttempt: { id: string; status: string; startedAt: string; completedAt: string | null } | null };

export function OrganizationWorkspace({ organizationId, canManage, canViewReports, groups, members, assignments, invitations, publishedVersions }: {
  organizationId: string; canManage: boolean; canViewReports: boolean; groups: Group[]; members: Member[]; assignments: Assignment[]; invitations: Invitation[]; publishedVersions: PublishedVersion[];
}) {
  const router = useRouter();
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [mobile, setMobile] = useState("");
  const [inviteMobile, setInviteMobile] = useState("");
  const [inviteRole, setInviteRole] = useState("MEMBER");
  const [inviteGroup, setInviteGroup] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [memberRole, setMemberRole] = useState("MEMBER");
  const [memberGroup, setMemberGroup] = useState("");
  const [versionId, setVersionId] = useState(publishedVersions[0]?.id ?? "");
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentGroup, setAssignmentGroup] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [allowRetake, setAllowRetake] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [availableAssignments, setAvailableAssignments] = useState<AvailableAssignment[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/organizations/${organizationId}/assignments/available`, { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data?.error?.message || "دریافت تکالیف در دسترس انجام نشد.");
        if (active) setAvailableAssignments(data.assignments ?? []);
      })
      .catch(cause => {
        if (active) setError(cause instanceof Error ? cause.message : "دریافت تکالیف در دسترس انجام نشد.");
      })
      .finally(() => { if (active) setLoadingAvailable(false); });
    return () => { active = false; };
  }, [organizationId]);

  async function startAssignment(assignmentId: string) {
    setBusy(assignmentId); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/organizations/${organizationId}/assignments/${assignmentId}/start`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consentAccepted: true }) });
      const data = await response.json();
      if (!response.ok) {
        if (data?.error?.attemptId) { router.push(`/attempts/${data.error.attemptId}`); return; }
        throw new Error(data?.error?.message || "شروع تکلیف انجام نشد.");
      }
      router.push(`/attempts/${data.attemptId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "شروع تکلیف انجام نشد.");
      setBusy("");
    }
  }

  async function send(path: string, method: string, body: unknown) {
    const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || "عملیات انجام نشد.");
    return data;
  }

  async function submit(event: FormEvent<HTMLFormElement>, key: string, action: () => Promise<void>) {
    event.preventDefault();
    if (busy) return;
    setBusy(key); setError(""); setNotice("");
    try { await action(); setNotice("عملیات با موفقیت انجام شد."); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "خطای نامشخص رخ داد."); }
    finally { setBusy(""); }
  }

  async function revokeInvitation(invitationId: string) {
    setBusy(invitationId); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/organizations/${organizationId}/invitations/${invitationId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message || "لغو دعوت انجام نشد.");
      setNotice("دعوت لغو شد."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "لغو دعوت انجام نشد."); }
    finally { setBusy(""); }
  }

  async function updateAssignment(assignmentId: string, status: "ACTIVE" | "CLOSED") {
    setBusy(assignmentId); setError(""); setNotice("");
    try {
      await send(`/api/organizations/${organizationId}/assignments/${assignmentId}`, "PATCH", { status });
      setNotice(status === "ACTIVE" ? "تکلیف فعال شد." : "تکلیف بسته شد.");
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "خطای نامشخص رخ داد."); }
    finally { setBusy(""); }
  }

  return <div className="mt-7 space-y-7">
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-xl bg-[#edf4ed] p-4 text-sm text-[#52715d]">{notice}</p>}

    <section className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-2xl border border-[#e7e8e1] bg-white p-5"><div className="flex items-center gap-2 text-[#789486]"><Layers size={18}/><strong className="text-sm text-[#172a3a]">گروه‌ها</strong></div><p className="mt-3 text-2xl font-extrabold">{groups.length}</p><p className="mt-1 text-xs text-[#87918b]">گروه‌های سازمانی</p></div>
      <div className="rounded-2xl border border-[#e7e8e1] bg-white p-5"><div className="flex items-center gap-2 text-[#789486]"><Users size={18}/><strong className="text-sm text-[#172a3a]">اعضا</strong></div><p className="mt-3 text-2xl font-extrabold">{members.length}</p><p className="mt-1 text-xs text-[#87918b]">عضویت‌های فعال</p></div>
      <div className="rounded-2xl border border-[#e7e8e1] bg-white p-5"><div className="flex items-center gap-2 text-[#789486]"><ClipboardList size={18}/><strong className="text-sm text-[#172a3a]">تکالیف ارزیابی</strong></div><p className="mt-3 text-2xl font-extrabold">{assignments.length}</p><p className="mt-1 text-xs text-[#87918b]">تکالیف ساخته‌شده</p></div>
    </section>

    {canManage && <section className="grid gap-5 lg:grid-cols-2">
      <form onSubmit={event => submit(event, "group", async () => { await send(`/api/organizations/${organizationId}/groups`, "POST", { name: groupName, description: groupDescription || null }); setGroupName(""); setGroupDescription(""); })} className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
        <h2 className="font-extrabold">ساخت گروه جدید</h2>
        <label className="mt-4 block text-xs font-bold text-[#607168]">نام گروه<input required minLength={2} maxLength={120} value={groupName} onChange={e=>setGroupName(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none focus:border-[#789486]"/></label>
        <label className="mt-3 block text-xs font-bold text-[#607168]">توضیحات<textarea maxLength={1000} rows={2} value={groupDescription} onChange={e=>setGroupDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none focus:border-[#789486]"/></label>
        <button disabled={busy==="group"||!groupName.trim()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white disabled:opacity-40">{busy==="group"?<LoaderCircle className="animate-spin" size={14}/>:<Plus size={14}/>} ساخت گروه</button>
      </form>

      <form onSubmit={event => submit(event, "member", async () => { await send(`/api/organizations/${organizationId}/members`, "POST", { mobile, role: memberRole, groupIds: memberGroup ? [memberGroup] : [] }); setMobile(""); })} className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
        <h2 className="font-extrabold">افزودن عضو موجود</h2>
        <p className="mt-1 text-xs leading-6 text-[#87918b]">کاربر باید قبلاً با این شماره در سامانه حساب ساخته باشد.</p>
        <label className="mt-4 block text-xs font-bold text-[#607168]">شماره موبایل<input required dir="ltr" value={mobile} onChange={e=>setMobile(e.target.value)} placeholder="09123456789" className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none focus:border-[#789486]"/></label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-bold text-[#607168]">نقش<select value={memberRole} onChange={e=>setMemberRole(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm"><option value="MEMBER">عضو</option><option value="ANALYST">تحلیل‌گر</option><option value="ADMIN">مدیر سازمان</option></select></label>
          <label className="block text-xs font-bold text-[#607168]">گروه<select value={memberGroup} onChange={e=>setMemberGroup(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm"><option value="">بدون گروه</option>{groups.map(group=><option key={group.id} value={group.id}>{group.name}</option>)}</select></label>
        </div>
        <button disabled={busy==="member"||!mobile.trim()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white disabled:opacity-40">{busy==="member"?<LoaderCircle className="animate-spin" size={14}/>:<Plus size={14}/>} افزودن عضو</button>
      </form>
      <form onSubmit={event => submit(event, "invite", async () => {
        const data = await send(`/api/organizations/${organizationId}/invitations`, "POST", { mobile: inviteMobile, role: inviteRole, groupIds: inviteGroup ? [inviteGroup] : [] });
        setInviteUrl(data.inviteUrl); setInviteMobile("");
      })} className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
        <h2 className="font-extrabold">دعوت عضو جدید</h2>
        <p className="mt-1 text-xs leading-6 text-[#87918b]">پیوند امن دعوت برای شماره موبایل مشخص‌شده ساخته می‌شود؛ آن را برای همان شخص ارسال کنید.</p>
        <label className="mt-4 block text-xs font-bold text-[#607168]">شماره موبایل دعوت‌شونده<input required dir="ltr" value={inviteMobile} onChange={e=>setInviteMobile(e.target.value)} placeholder="09123456789" className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm"/></label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-bold text-[#607168]">نقش<select value={inviteRole} onChange={e=>setInviteRole(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm"><option value="MEMBER">عضو</option><option value="ANALYST">تحلیل‌گر</option><option value="ADMIN">مدیر سازمان</option></select></label>
          <label className="block text-xs font-bold text-[#607168]">گروه<select value={inviteGroup} onChange={e=>setInviteGroup(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm"><option value="">بدون گروه</option>{groups.map(group=><option key={group.id} value={group.id}>{group.name}</option>)}</select></label>
        </div>
        <button disabled={busy==="invite"||!inviteMobile.trim()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white disabled:opacity-40">{busy==="invite"?<LoaderCircle className="animate-spin" size={14}/>:<Plus size={14}/>} ساخت پیوند دعوت</button>
        {inviteUrl && <div className="mt-4 rounded-xl bg-[#f7f8f5] p-3"><p className="text-[11px] font-bold text-[#607168]">پیوند دعوت · اعتبار ۷ روز</p><p dir="ltr" className="mt-2 break-all text-xs text-[#668675]">{inviteUrl}</p><button type="button" onClick={async()=>{try{const copyValue = inviteUrl.startsWith("http") ? inviteUrl : `${window.location.origin}${inviteUrl}`;await navigator.clipboard.writeText(copyValue);setNotice("پیوند دعوت کپی شد.");}catch{setError("کپی خودکار ممکن نیست؛ پیوند را دستی انتخاب و کپی کنید.");}}} className="mt-3 rounded-full border border-[#dfe5dc] bg-white px-4 py-2 text-[11px] font-bold text-[#607368]">کپی پیوند</button></div>}
      </form>
    </section>}

    {canManage && <form onSubmit={event => submit(event, "assignment", async () => {
      await send(`/api/organizations/${organizationId}/assignments`, "POST", {
        versionId, groupId: assignmentGroup || null, title: assignmentTitle,
        dueAt: dueAt ? new Date(dueAt).toISOString() : null, allowRetake,
      });
      setAssignmentTitle(""); setDueAt(""); setAssignmentGroup(""); setAllowRetake(false);
    })} className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
      <h2 className="font-extrabold">ساخت تکلیف ارزیابی</h2>
      <p className="mt-1 text-xs leading-6 text-[#87918b]">فقط نسخه‌های منتشرشده آزمون قابل تخصیص‌اند. تکلیف پس از ساخت در حالت پیش‌نویس قرار می‌گیرد.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="block text-xs font-bold text-[#607168]">عنوان تکلیف<input required minLength={2} maxLength={160} value={assignmentTitle} onChange={e=>setAssignmentTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none focus:border-[#789486]"/></label>
        <label className="block text-xs font-bold text-[#607168]">آزمون و نسخه<select required value={versionId} onChange={e=>setVersionId(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm"><option value="">انتخاب آزمون</option>{publishedVersions.map(version=><option key={version.id} value={version.id}>{version.title} · v{version.version}</option>)}</select></label>
        <label className="block text-xs font-bold text-[#607168]">گروه هدف<select value={assignmentGroup} onChange={e=>setAssignmentGroup(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-3 py-3 text-sm"><option value="">همه اعضای سازمان</option>{groups.map(group=><option key={group.id} value={group.id}>{group.name}</option>)}</select></label>
        <label className="block text-xs font-bold text-[#607168]">مهلت انجام<input type="datetime-local" value={dueAt} onChange={e=>setDueAt(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e5e7df] bg-[#fbfcf9] px-4 py-3 text-sm outline-none focus:border-[#789486]"/></label>
      </div>
      <label className="mt-4 inline-flex items-center gap-2 text-xs text-[#607168]"><input type="checkbox" checked={allowRetake} onChange={e=>setAllowRetake(e.target.checked)}/> اجازه تکرار آزمون پس از تکمیل</label>
      <div><button disabled={busy==="assignment"||!assignmentTitle.trim()||!versionId} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#172a3a] px-5 py-3 text-xs font-bold text-white disabled:opacity-40">{busy==="assignment"?<LoaderCircle className="animate-spin" size={14}/>:<Plus size={14}/>} ساخت پیش‌نویس تکلیف</button></div>
    </form>}

    <section className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
        <h2 className="font-extrabold">اعضای سازمان</h2>
        <div className="mt-4 space-y-3">{members.length ? members.map(member=><div key={member.id} className="flex items-center justify-between gap-3 border-b border-[#f0f0ea] pb-3 last:border-0"><div><p className="text-sm font-bold">{member.user.displayName || member.user.mobile}</p><p className="mt-1 text-[11px] text-[#87918b]" dir="ltr">{member.user.mobile}</p></div><span className="rounded-full bg-[#f3f5f0] px-3 py-1 text-[10px] font-bold text-[#62796b]">{member.role}</span></div>) : <p className="text-xs text-[#87918b]">هنوز عضوی ثبت نشده است.</p>}</div>
      </div>
      <div className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
        <h2 className="font-extrabold">گروه‌ها</h2>
        <div className="mt-4 space-y-3">{groups.length ? groups.map(group=><div key={group.id} className="flex items-center justify-between gap-3 border-b border-[#f0f0ea] pb-3 last:border-0"><p className="text-sm font-bold">{group.name}</p><span className="text-[11px] text-[#87918b]">{group._count.members} عضو · {group._count.assignments} تکلیف</span></div>) : <p className="text-xs text-[#87918b]">هنوز گروهی ساخته نشده است.</p>}</div>
      </div>
    </section>

    <section className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
      <h2 className="font-extrabold">تکالیف اختصاص‌یافته به شما</h2>
      <p className="mt-1 text-xs text-[#87918b]">ارزیابی‌های فعال سازمان که به کل سازمان یا گروه شما اختصاص یافته‌اند.</p>
      <label className="mt-4 flex items-start gap-2 rounded-xl bg-[#f7f8f5] p-3 text-xs leading-6 text-[#78848b]"><input type="checkbox" checked={consentAccepted} onChange={e=>setConsentAccepted(e.target.checked)} className="mt-1"/> می‌دانم این ارزیابی ابزار خودسنجی/غربالگری است و به‌تنهایی تشخیص بالینی یا جایگزین نظر متخصص نیست؛ با آگاهی از شرایط آن شروع می‌کنم.</label>
      <div className="mt-4 space-y-3">
        {loadingAvailable ? <p className="text-xs text-[#87918b]">در حال دریافت تکالیف...</p> : availableAssignments.length ? availableAssignments.map(assignment => <article key={assignment.id} className="rounded-xl bg-[#f7f8f5] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="font-bold">{assignment.title}</p><p className="mt-1 text-xs text-[#87918b]">{assignment.assessment.title} · v{assignment.version} · {assignment.group || "تمام سازمان"}</p><p className="mt-1 text-[11px] text-[#87918b]">{assignment.instructions || "بدون توضیحات تکمیلی"}{assignment.dueAt ? " · مهلت: "+new Date(assignment.dueAt).toLocaleString("fa-IR") : ""}</p></div>
            {assignment.latestAttempt?.status === "COMPLETED" && !assignment.allowRetake ? <span className="rounded-full bg-[#edf4ed] px-3 py-1.5 text-[10px] font-bold text-[#52715d]">تکمیل‌شده</span> : <button disabled={busy===assignment.id||!consentAccepted} onClick={()=>void startAssignment(assignment.id)} className="rounded-full bg-[#172a3a] px-4 py-2.5 text-[11px] font-bold text-white disabled:opacity-40">{busy===assignment.id?"در حال شروع...":assignment.latestAttempt?.status==="IN_PROGRESS"?"ادامه آزمون":"شروع آزمون"}</button>}
          </div>
        </article>) : <p className="text-xs text-[#87918b]">در حال حاضر تکلیف فعالی برای شما وجود ندارد.</p>}
      </div>
    </section>

    {canManage && <section className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
      <h2 className="font-extrabold">دعوت‌های سازمان</h2>
      <div className="mt-4 space-y-3">{invitations.length ? invitations.map(invitation=><div key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f7f8f5] p-4">
        <div><p className="text-sm font-bold" dir="ltr">{invitation.mobile}</p><p className="mt-1 text-[11px] text-[#87918b]">{invitation.role} · {invitation.groups.map(group=>group.name).join("، ") || "بدون گروه"} · انقضا: {new Date(invitation.expiresAt).toLocaleDateString("fa-IR")}</p></div>
        {invitation.acceptedAt ? <span className="rounded-full bg-[#edf4ed] px-3 py-1.5 text-[10px] font-bold text-[#52715d]">پذیرفته‌شده</span> : invitation.revokedAt || new Date(invitation.expiresAt) <= new Date() ? <span className="rounded-full bg-[#f4f1e8] px-3 py-1.5 text-[10px] font-bold text-[#8b7145]">غیرفعال</span> : <button disabled={busy===invitation.id} onClick={()=>void revokeInvitation(invitation.id)} className="rounded-full border border-[#e4d7c6] bg-white px-4 py-2 text-[11px] font-bold text-[#8b7145]">لغو دعوت</button>}
      </div>) : <p className="text-xs text-[#87918b]">دعوتی ثبت نشده است.</p>}</div>
    </section>}

    <section className="rounded-2xl border border-[#e7e8e1] bg-white p-5">
      <h2 className="font-extrabold">تکالیف ارزیابی</h2>
      <div className="mt-4 space-y-3">{assignments.length ? assignments.map(assignment=><article key={assignment.id} className="rounded-xl bg-[#f7f8f5] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold">{assignment.title}</p><p className="mt-1 text-xs text-[#87918b]">{assignment.version.assessment.title} · v{assignment.version.version} · {assignment.group?.name || "تمام سازمان"}</p><p className="mt-1 text-[11px] text-[#87918b]">{assignment._count.attempts} تلاش ثبت‌شده {assignment.dueAt ? "· مهلت: "+new Date(assignment.dueAt).toLocaleString("fa-IR") : ""}</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#62796b]">{assignment.status}</span>{canViewReports && <Link href={`/organizations/${organizationId}/assignments/${assignment.id}/report`} className="rounded-full border border-[#dfe5dc] bg-white px-3 py-1.5 text-[10px] font-bold text-[#607368]">گزارش تجمیعی</Link>}</div></div>
        {canManage && <div className="mt-3 flex gap-2">{assignment.status==="DRAFT" && <button disabled={busy===assignment.id} onClick={()=>void updateAssignment(assignment.id,"ACTIVE")} className="rounded-full bg-[#172a3a] px-4 py-2 text-[11px] font-bold text-white">فعال‌سازی</button>}{assignment.status==="ACTIVE" && <button disabled={busy===assignment.id} onClick={()=>void updateAssignment(assignment.id,"CLOSED")} className="rounded-full border border-[#e4d7c6] bg-white px-4 py-2 text-[11px] font-bold text-[#8b7145]">بستن تکلیف</button>}</div>}
      </article>) : <p className="text-xs text-[#87918b]">هنوز تکلیفی ساخته نشده است.</p>}</div>
    </section>
  </div>;
}
