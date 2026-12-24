import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/admin";
import { OrganizationWorkspace } from "@/components/organizations/OrganizationWorkspace";

export const dynamic = "force-dynamic";

export default async function OrganizationDetailPage({ params }: { params: Promise<{ organizationId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/organizations");
  const { organizationId } = await params;
  const [organization, membership, publishedVersions] = await Promise.all([
    prisma.organization.findFirst({
      where: { id: organizationId, status: "ACTIVE" },
      include: {
        groups: { orderBy: { createdAt: "desc" }, include: { _count: { select: { members: true, assignments: true } } } },
        memberships: { where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, mobile: true, displayName: true } } } },
        invitations: { orderBy: { createdAt: "desc" }, take: 30, include: { groups: { include: { group: { select: { id: true, name: true } } } } } },
        assignments: { orderBy: { createdAt: "desc" }, include: { group: { select: { name: true } }, version: { select: { version: true, assessment: { select: { title: true, slug: true } } } }, _count: { select: { attempts: true } } } },
      },
    }),
    prisma.organizationMembership.findFirst({ where: { organizationId, userId: user.id, status: "ACTIVE" }, select: { role: true } }),
    prisma.assessmentVersion.findMany({ where: { isPublished: true, assessment: { status: "PUBLISHED" } }, orderBy: [{ assessment: { title: "asc" } }, { version: "desc" }], select: { id: true, version: true, assessment: { select: { title: true, slug: true } } } }),
  ]);
  if (!organization || (!membership && user.role !== "SUPER_ADMIN")) notFound();

  const canManage = user.role === "SUPER_ADMIN" || membership?.role === "OWNER" || membership?.role === "ADMIN";
  const canViewReports = canManage || membership?.role === "ANALYST";
  const groups = organization.groups.map(group => ({ id: group.id, name: group.name, _count: group._count }));
  const members = canManage ? organization.memberships.map(item => ({ id: item.id, role: item.role, user: item.user })) : [];
  const assignments = canViewReports ? organization.assignments.map(item => ({ id: item.id, title: item.title, status: item.status, dueAt: item.dueAt?.toISOString() ?? null, group: item.group, version: item.version, _count: item._count })) : [];
  const versions = publishedVersions.map(item => ({ id: item.id, version: item.version, title: item.assessment.title, slug: item.assessment.slug }));
  const invitations = canManage ? organization.invitations.map(item => ({ id: item.id, mobile: item.mobile, role: item.role, expiresAt: item.expiresAt.toISOString(), acceptedAt: item.acceptedAt?.toISOString() ?? null, revokedAt: item.revokedAt?.toISOString() ?? null, groups: item.groups.map(group => group.group) })) : [];

  return <main className="min-h-screen bg-[#f7f7f3] px-4 py-10 md:px-8" dir="rtl">
    <div className="mx-auto max-w-6xl">
      <Link href="/organizations" className="text-xs font-bold text-[#668675]">بازگشت به سازمان‌ها</Link>
      <h1 className="mt-5 text-3xl font-extrabold text-[#172a3a]">{organization.name}</h1>
      <p className="mt-2 text-sm text-[#7d8983]">{organization.legalName || organization.slug} · {canManage ? "مدیریت سازمان" : "عضو سازمان"}</p>
      <OrganizationWorkspace organizationId={organization.id} canManage={canManage} canViewReports={canViewReports} groups={groups} members={members} assignments={assignments} invitations={invitations} publishedVersions={versions}/>
    </div>
  </main>;
}
