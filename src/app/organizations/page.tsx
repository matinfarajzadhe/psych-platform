import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Users, ClipboardList } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/admin";
import { OrganizationCreateForm } from "@/components/organizations/OrganizationCreateForm";

export const dynamic = "force-dynamic";

export default async function OrganizationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/organizations");

  const memberships = await prisma.organizationMembership.findMany({
    where: { userId: user.id, status: "ACTIVE", organization: { status: "ACTIVE" } },
    orderBy: { createdAt: "desc" },
    include: { organization: { include: { _count: { select: { memberships: true, groups: true, assignments: true } } } } },
  });
  const canCreate = user.role === "ORGANIZATION_ADMIN" || user.role === "SUPER_ADMIN";

  return <main className="min-h-screen bg-[#f7f7f3] px-4 py-10 md:px-8" dir="rtl">
    <div className="mx-auto max-w-5xl">
      <Link href="/account" className="text-xs font-bold text-[#668675]">بازگشت به حساب کاربری</Link>
      <h1 className="mt-5 text-3xl font-extrabold text-[#172a3a]">فضای سازمانی</h1>
      <p className="mt-2 text-sm text-[#7d8983]">مدیریت اعضا، گروه‌ها و تکالیف ارزیابی سازمانی</p>
      {memberships.length ? <div className="mt-8 grid gap-4 md:grid-cols-2">{memberships.map(({ organization, role })=><Link key={organization.id} href={`/organizations/${organization.id}`} className="rounded-2xl border border-[#e7e8e1] bg-white p-6 transition hover:border-[#b8c8bc]">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-extrabold">{organization.name}</h2><Building2 className="text-[#789486]" size={20}/></div>
        <p className="mt-2 text-xs text-[#87918b]">{organization.legalName || organization.slug} · نقش: {role}</p>
        <div className="mt-5 flex flex-wrap gap-4 text-xs text-[#78848b]"><span className="inline-flex items-center gap-1"><Users size={14}/>{organization._count.memberships} عضو</span><span>{organization._count.groups} گروه</span><span className="inline-flex items-center gap-1"><ClipboardList size={14}/>{organization._count.assignments} تکلیف</span></div>
      </Link>)}</div> : <div className="mt-8 rounded-2xl border border-dashed border-[#d9dfd8] bg-white p-10 text-center"><Building2 className="mx-auto text-[#789486]" size={30}/><h2 className="mt-4 font-bold">هنوز عضو سازمانی نیستید</h2><p className="mt-2 text-sm text-[#87918b]">پس از عضویت در یک سازمان، فضای مدیریت آن در این صفحه نمایش داده می‌شود.</p></div>}
      {canCreate && <div className="mt-8"><OrganizationCreateForm/></div>}
    </div>
  </main>;
}
