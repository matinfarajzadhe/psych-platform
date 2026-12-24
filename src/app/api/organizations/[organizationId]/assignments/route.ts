import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  versionId: z.string().min(1).max(128),
  groupId: z.string().min(1).max(128).nullable().optional(),
  title: z.string().trim().min(2).max(160),
  instructions: z.string().trim().max(3000).nullable().optional(),
  opensAt: z.string().datetime().nullable().optional(),
  closesAt: z.string().datetime().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  allowRetake: z.boolean().default(false),
}).strict().superRefine((value, ctx) => {
  if (value.opensAt && value.closesAt && new Date(value.closesAt) <= new Date(value.opensAt)) {
    ctx.addIssue({ code: "custom", path: ["closesAt"], message: "زمان پایان باید بعد از زمان شروع باشد." });
  }
  if (value.dueAt && value.opensAt && new Date(value.dueAt) < new Date(value.opensAt)) {
    ctx.addIssue({ code: "custom", path: ["dueAt"], message: "مهلت انجام نمی‌تواند پیش از شروع باشد." });
  }
});

export async function GET(_request: Request, context: { params: Promise<{ organizationId: string }> }) {
  try {
    const { organizationId } = await context.params;
    await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN", "ANALYST"]);
    const assignments = await prisma.assessmentAssignment.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        group: { select: { id: true, name: true } },
        version: { select: { version: true, assessment: { select: { title: true, slug: true } } } },
        _count: { select: { attempts: true } },
      },
    });
    return NextResponse.json({ assignments }, { headers: { "Cache-Control": "no-store" } });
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
    if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_ASSIGNMENT", message: "اطلاعات تکلیف ارزیابی معتبر نیست.", issues: parsed.error.issues } }, { status: 400 });

    const version = await prisma.assessmentVersion.findFirst({
      where: { id: parsed.data.versionId, isPublished: true, assessment: { status: "PUBLISHED" } },
      select: { id: true },
    });
    if (!version) return NextResponse.json({ error: { code: "ASSESSMENT_VERSION_UNAVAILABLE", message: "فقط نسخه منتشرشده و تأییدشده آزمون قابل تخصیص است." } }, { status: 422 });

    if (parsed.data.groupId) {
      const group = await prisma.organizationGroup.findFirst({ where: { id: parsed.data.groupId, organizationId }, select: { id: true } });
      if (!group) return NextResponse.json({ error: { code: "INVALID_GROUP", message: "گروه انتخاب‌شده متعلق به این سازمان نیست." } }, { status: 400 });
    }

    const assignment = await prisma.$transaction(async tx => {
      const created = await tx.assessmentAssignment.create({
        data: {
          organizationId,
          groupId: parsed.data.groupId ?? null,
          versionId: version.id,
          createdByUserId: access.user.id,
          title: parsed.data.title,
          instructions: parsed.data.instructions ?? null,
          opensAt: parsed.data.opensAt ? new Date(parsed.data.opensAt) : null,
          closesAt: parsed.data.closesAt ? new Date(parsed.data.closesAt) : null,
          dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
          allowRetake: parsed.data.allowRetake,
          status: "DRAFT",
        },
      });
      await tx.auditLog.create({
        data: { actorUserId: access.user.id, action: "CREATE_ASSESSMENT_ASSIGNMENT", entity: "ASSESSMENT_ASSIGNMENT", entityId: created.id, metadata: { organizationId, groupId: created.groupId, versionId: version.id } },
      });
      return created;
    });
    return NextResponse.json({ assignment }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
