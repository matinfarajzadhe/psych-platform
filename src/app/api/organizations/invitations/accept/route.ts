import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({ token: z.string().min(32).max(128) }).strict();

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: { code: "AUTHENTICATION_REQUIRED", message: "برای پذیرش دعوت ابتدا وارد حساب شوید." } }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_INVITATION_TOKEN", message: "پیوند دعوت معتبر نیست." } }, { status: 400 });

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const now = new Date();
  try {
    const result = await prisma.$transaction(async tx => {
      const invitation = await tx.organizationInvitation.findFirst({
        where: { tokenHash, mobile: user.mobile, acceptedAt: null, revokedAt: null, expiresAt: { gt: now }, organization: { status: "ACTIVE" } },
        include: { groups: { select: { groupId: true } }, organization: { select: { id: true, name: true } } },
      });
      if (!invitation) throw new Error("INVITATION_INVALID_OR_EXPIRED");

      const accepted = await tx.organizationInvitation.updateMany({
        where: { id: invitation.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
        data: { acceptedAt: now },
      });
      if (accepted.count !== 1) throw new Error("INVITATION_ALREADY_USED");

      const membership = await tx.organizationMembership.create({
        data: { organizationId: invitation.organizationId, userId: user.id, role: invitation.role, status: "ACTIVE" },
      });
      if (invitation.groups.length) {
        await tx.organizationGroupMember.createMany({
          data: invitation.groups.map(group => ({ groupId: group.groupId, userId: user.id })),
          skipDuplicates: true,
        });
      }
      await tx.auditLog.create({
        data: { actorUserId: user.id, action: "ACCEPT_ORGANIZATION_INVITATION", entity: "ORGANIZATION_MEMBERSHIP", entityId: membership.id, metadata: { organizationId: invitation.organizationId, invitationId: invitation.id } },
      });
      return { organizationId: invitation.organization.id, organizationName: invitation.organization.name };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ accepted: true, organization: result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "INVITATION_INVALID_OR_EXPIRED") {
      return NextResponse.json({ error: { code: error.message, message: "دعوت پیدا نشد، منقضی شده یا برای شماره دیگری صادر شده است." } }, { status: 404 });
    }
    if (error instanceof Error && error.message === "INVITATION_ALREADY_USED") {
      return NextResponse.json({ error: { code: error.message, message: "این دعوت قبلاً استفاده شده است." } }, { status: 409 });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: { code: "MEMBERSHIP_EXISTS", message: "شما از قبل عضو این سازمان هستید." } }, { status: 409 });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return NextResponse.json({ error: { code: "INVITATION_CONFLICT", message: "پذیرش دعوت هم‌زمان تغییر کرد؛ دوباره تلاش کنید." } }, { status: 409 });
    }
    console.error("Accept organization invitation error:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "پذیرش دعوت انجام نشد." } }, { status: 500 });
  }
}
