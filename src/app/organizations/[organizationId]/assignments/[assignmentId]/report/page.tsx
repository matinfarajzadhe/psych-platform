import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";
import { OrganizationAssignmentReport } from "@/components/organizations/OrganizationAssignmentReport";

export const dynamic = "force-dynamic";

export default async function OrganizationAssignmentReportPage({ params }: { params: Promise<{ organizationId: string; assignmentId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/organizations");
  const { organizationId, assignmentId } = await params;
  const [membership, assignment] = await Promise.all([
    prisma.organizationMembership.findFirst({ where: { organizationId, userId: user.id, status: "ACTIVE" }, select: { role: true } }),
    prisma.assessmentAssignment.findFirst({ where: { id: assignmentId, organizationId }, select: { id: true, title: true } }),
  ]);
  const allowed = user.role === "SUPER_ADMIN" || membership?.role === "OWNER" || membership?.role === "ADMIN" || membership?.role === "ANALYST";
  if (!assignment || !allowed) notFound();

  return <main className="min-h-screen bg-[#f7f7f3] px-4 py-10 md:px-8" dir="rtl">
    <div className="mx-auto max-w-4xl">
      <Link href={`/organizations/${organizationId}`} className="text-xs font-bold text-[#668675]">بازگشت به فضای سازمانی</Link>
      <h1 className="mt-5 text-3xl font-extrabold text-[#172a3a]">گزارش تجمیعی ارزیابی</h1>
      <p className="mt-2 text-sm text-[#7d8983]">{assignment.title}</p>
      <OrganizationAssignmentReport organizationId={organizationId} assignmentId={assignmentId}/>
    </div>
  </main>;
}
