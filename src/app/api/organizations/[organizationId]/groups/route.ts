import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
}).strict();

export async function GET(_request: Request, context: { params: Promise<{ organizationId: string }> }) {
  try {
    const { organizationId } = await context.params;
    await requireOrganizationAccess(organizationId);
    const groups = await prisma.organizationGroup.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { members: true, assignments: true } } },
    });
    return NextResponse.json({ groups }, { headers: { "Cache-Control": "no-store" } });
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
    if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_GROUP", message: "نام یا توضیحات گروه معتبر نیست." } }, { status: 400 });

    const group = await prisma.$transaction(async tx => {
      const created = await tx.organizationGroup.create({ data: { organizationId, ...parsed.data } });
      await tx.auditLog.create({
        data: { actorUserId: access.user.id, action: "CREATE_ORGANIZATION_GROUP", entity: "ORGANIZATION_GROUP", entityId: created.id, metadata: { organizationId } },
      });
      return created;
    });
    return NextResponse.json({ group }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: { code: "GROUP_NAME_TAKEN", message: "این نام گروه در سازمان وجود دارد." } }, { status: 409 });
    }
    return organizationErrorResponse(error);
  }
}
