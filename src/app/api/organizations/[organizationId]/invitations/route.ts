import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ organizationId: string }> }) {
  try {
    const { organizationId } = await context.params;
    await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN"]);
    const invitations = await prisma.organizationInvitation.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true, mobile: true, role: true, expiresAt: true, acceptedAt: true, revokedAt: true, createdAt: true,
        groups: { select: { group: { select: { id: true, name: true } } } },
      },
    });
    return NextResponse.json({ invitations }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
