import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ organizationId: string }> }) {
  try {
    const { organizationId } = await context.params;
    const access = await requireOrganizationAccess(organizationId);
    if (!access.membership) return NextResponse.json({ assignments: [] }, { headers: { "Cache-Control": "no-store" } });

    const now = new Date();
    const assignments = await prisma.assessmentAssignment.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
        AND: [
          { OR: [{ opensAt: null }, { opensAt: { lte: now } }] },
          { OR: [{ closesAt: null }, { closesAt: { gt: now } }] },
          { OR: [{ dueAt: null }, { dueAt: { gt: now } }] },
          { OR: [{ groupId: null }, { group: { members: { some: { userId: access.user.id } } } }] },
        ],
      },
      orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      include: {
        group: { select: { name: true } },
        version: { select: { version: true, estimatedMins: true, assessment: { select: { title: true, slug: true, description: true } } } },
        attempts: { where: { assignedUserId: access.user.id }, orderBy: { createdAt: "desc" }, take: 1, include: { attempt: { select: { id: true, status: true, startedAt: true, completedAt: true } } } },
      },
    });

    return NextResponse.json({
      assignments: assignments.map(assignment => ({
        id: assignment.id,
        title: assignment.title,
        instructions: assignment.instructions,
        dueAt: assignment.dueAt?.toISOString() ?? null,
        allowRetake: assignment.allowRetake,
        group: assignment.group?.name ?? null,
        assessment: assignment.version.assessment,
        version: assignment.version.version,
        estimatedMins: assignment.version.estimatedMins,
        latestAttempt: assignment.attempts[0]?.attempt ?? null,
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
