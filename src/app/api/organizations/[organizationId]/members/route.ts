import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeIranianMobile } from "@/lib/auth/otp";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  mobile: z.string().min(8).max(20),
  role: z.enum(["ADMIN", "ANALYST", "MEMBER"]).default("MEMBER"),
  groupIds: z.array(z.string().min(1).max(128)).max(50).default([]),
}).strict();

export async function GET(_request: Request, context: { params: Promise<{ organizationId: string }> }) {
  try {
    const { organizationId } = await context.params;
    await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN"]);
    const members = await prisma.organizationMembership.findMany({
      where: { organizationId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, role: true, status: true, createdAt: true,
        user: { select: { id: true, mobile: true, displayName: true } },
      },
    });
    return NextResponse.json({ members }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ organizationId: string }> }) {
  try {
    const { organizationId } = await context.params;
    const access = await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_MEMBER", message: "اطلاعات عضو معتبر نیست." } }, { status: 400 });

    if (access.membership?.role === "ADMIN" && parsed.data.role === "ADMIN") {
      return NextResponse.json({ error: { code: "MEMBER_ROLE_FORBIDDEN", message: "مدیر سازمان نمی‌تواند مدیر دیگری اضافه کند." } }, { status: 403 });
    }

    let mobile: string;
    try { mobile = normalizeIranianMobile(parsed.data.mobile); }
    catch { return NextResponse.json({ error: { code: "INVALID_MOBILE", message: "شماره موبایل ایران معتبر نیست." } }, { status: 400 }); }

    const memberUser = await prisma.user.findUnique({ where: { mobile }, select: { id: true, mobile: true, displayName: true } });
    if (!memberUser) return NextResponse.json({ error: { code: "USER_NOT_FOUND", message: "این شماره هنوز حساب کاربری ندارد؛ دعوت از کاربران جدید پس از اتصال سرویس پیامک فعال می‌شود." } }, { status: 404 });

    const groups = parsed.data.groupIds.length ? await prisma.organizationGroup.findMany({
      where: { id: { in: parsed.data.groupIds }, organizationId },
      select: { id: true },
    }) : [];
    if (groups.length !== parsed.data.groupIds.length) return NextResponse.json({ error: { code: "INVALID_GROUP", message: "یک یا چند گروه متعلق به این سازمان نیست." } }, { status: 400 });

    const membership = await prisma.$transaction(async tx => {
      const created = await tx.organizationMembership.create({
        data: { organizationId, userId: memberUser.id, role: parsed.data.role, status: "ACTIVE" },
      });
      if (groups.length) {
        await tx.organizationGroupMember.createMany({
          data: groups.map(group => ({ groupId: group.id, userId: memberUser.id })),
          skipDuplicates: true,
        });
      }
      await tx.auditLog.create({
        data: { actorUserId: access.user.id, action: "ADD_ORGANIZATION_MEMBER", entity: "ORGANIZATION_MEMBERSHIP", entityId: created.id, metadata: { organizationId, memberUserId: memberUser.id, role: parsed.data.role, groupIds: groups.map(group => group.id) } },
      });
      return created;
    });

    return NextResponse.json({ membership: { ...membership, user: memberUser } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: { code: "MEMBERSHIP_EXISTS", message: "این کاربر از قبل عضو سازمان است." } }, { status: 409 });
    }
    return organizationErrorResponse(error);
  }
}
