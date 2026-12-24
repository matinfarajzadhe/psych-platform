import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeIranianMobile } from "@/lib/auth/otp";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

const schema = z.object({
  mobile: z.string().min(8).max(20),
  role: z.enum(["ADMIN", "ANALYST", "MEMBER"]).default("MEMBER"),
  groupIds: z.array(z.string().min(1).max(128)).max(50).default([]).refine(ids => new Set(ids).size === ids.length),
}).strict();

export async function POST(request: Request, context: { params: Promise<{ organizationId: string }> }) {
  try {
    const { organizationId } = await context.params;
    const access = await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_INVITATION", message: "اطلاعات دعوت معتبر نیست." } }, { status: 400 });

    if (access.membership?.role === "ADMIN" && parsed.data.role === "ADMIN") {
      return NextResponse.json({ error: { code: "INVITATION_ROLE_FORBIDDEN", message: "مدیر سازمان نمی‌تواند مدیر دیگری دعوت کند." } }, { status: 403 });
    }

    let mobile: string;
    try { mobile = normalizeIranianMobile(parsed.data.mobile); }
    catch { return NextResponse.json({ error: { code: "INVALID_MOBILE", message: "شماره موبایل ایران معتبر نیست." } }, { status: 400 }); }

    const existingUser = await prisma.user.findUnique({ where: { mobile }, select: { id: true } });
    if (existingUser) {
      const existingMembership = await prisma.organizationMembership.findUnique({
        where: { organizationId_userId: { organizationId, userId: existingUser.id } },
        select: { id: true, status: true },
      });
      if (existingMembership?.status === "ACTIVE") return NextResponse.json({ error: { code: "MEMBERSHIP_EXISTS", message: "این شماره هم‌اکنون عضو فعال سازمان است." } }, { status: 409 });
    }

    const groups = parsed.data.groupIds.length ? await prisma.organizationGroup.findMany({
      where: { id: { in: parsed.data.groupIds }, organizationId },
      select: { id: true },
    }) : [];
    if (groups.length !== parsed.data.groupIds.length) return NextResponse.json({ error: { code: "INVALID_GROUP", message: "یک یا چند گروه متعلق به این سازمان نیست." } }, { status: 400 });

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const invitation = await prisma.$transaction(async tx => {
      const created = await tx.organizationInvitation.create({
        data: {
          organizationId,
          inviterUserId: access.user.id,
          mobile,
          role: parsed.data.role,
          tokenHash,
          expiresAt,
          groups: groups.length ? { create: groups.map(group => ({ groupId: group.id })) } : undefined,
        },
        select: { id: true, mobile: true, role: true, expiresAt: true },
      });
      await tx.auditLog.create({
        data: { actorUserId: access.user.id, action: "CREATE_ORGANIZATION_INVITATION", entity: "ORGANIZATION_INVITATION", entityId: created.id, metadata: { organizationId, role: created.role, groupIds: groups.map(group => group.id) } },
      });
      return created;
    });

    const invitePath = `/organization-invite/${token}`;
    const configuredBaseUrl = process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;
    const inviteUrl = configuredBaseUrl ? new URL(invitePath, configuredBaseUrl).toString() : invitePath;
    return NextResponse.json({ invitation, inviteUrl }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}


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
