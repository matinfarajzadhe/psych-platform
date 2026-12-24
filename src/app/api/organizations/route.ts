import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(80),
  legalName: z.string().trim().max(200).nullable().optional(),
}).strict();

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: { code: "AUTHENTICATION_REQUIRED", message: "ابتدا وارد حساب شوید." } }, { status: 401 });
  const memberships = await prisma.organizationMembership.findMany({
    where: { userId: user.id, status: "ACTIVE", organization: { status: "ACTIVE" } },
    orderBy: { createdAt: "desc" },
    select: {
      role: true,
      organization: {
        select: {
          id: true, slug: true, name: true, legalName: true, status: true,
          _count: { select: { memberships: true, groups: true, assignments: true } },
        },
      },
    },
  });
  return NextResponse.json({ organizations: memberships }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: { code: "AUTHENTICATION_REQUIRED", message: "ابتدا وارد حساب شوید." } }, { status: 401 });
  if (user.role !== "ORGANIZATION_ADMIN" && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: { code: "ORGANIZATION_CREATION_FORBIDDEN", message: "ایجاد سازمان فقط برای مدیر سازمان یا مدیر ارشد مجاز است." } }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_ORGANIZATION", message: "نام یا شناسه سازمان معتبر نیست." } }, { status: 400 });

  try {
    const organization = await prisma.$transaction(async tx => {
      const created = await tx.organization.create({ data: parsed.data });
      await tx.organizationMembership.create({
        data: { organizationId: created.id, userId: user.id, role: "OWNER", status: "ACTIVE" },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "CREATE_ORGANIZATION",
          entity: "ORGANIZATION",
          entityId: created.id,
          metadata: { slug: created.slug },
        },
      });
      return created;
    });
    return NextResponse.json({ organization }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: { code: "ORGANIZATION_SLUG_TAKEN", message: "این شناسه سازمان قبلاً استفاده شده است." } }, { status: 409 });
    }
    console.error("Create organization error:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "ایجاد سازمان انجام نشد." } }, { status: 500 });
  }
}
