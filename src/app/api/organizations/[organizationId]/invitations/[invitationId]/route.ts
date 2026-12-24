import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, context: { params: Promise<{ organizationId: string; invitationId: string }> }) {
  try {
    const { organizationId, invitationId } = await context.params;
    const access = await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN"]);
    const now = new Date();
    const invitation = await prisma.organizationInvitation.findFirst({
      where: { id: invitationId, organizationId, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
      select: { id: true, mobile: true },
    });
    if (!invitation) return NextResponse.json({ error: { code: "INVITATION_NOT_REVOCABLE", message: "دعوت پیدا نشد، منقضی شده یا قبلاً استفاده/لغو شده است." } }, { status: 404 });

    const revoked = await prisma.$transaction(async tx => {
      const updated = await tx.organizationInvitation.updateMany({
        where: { id: invitationId, organizationId, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now },
      });
      if (updated.count !== 1) return false;
      await tx.auditLog.create({
        data: { actorUserId: access.user.id, action: "REVOKE_ORGANIZATION_INVITATION", entity: "ORGANIZATION_INVITATION", entityId: invitationId, metadata: { organizationId, mobile: invitation.mobile } },
      });
      return true;
    });
    if (!revoked) return NextResponse.json({ error: { code: "INVITATION_ALREADY_USED", message: "وضعیت دعوت هم‌زمان تغییر کرده است." } }, { status: 409 });
    return NextResponse.json({ revoked: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
