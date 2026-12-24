import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { adminErrorResponse } from "@/lib/auth/admin-response";
import { requireAdminUser } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

const categorySchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
}).strict();

export async function GET() {
  try {
    await requireAdminUser();
    const categories = await prisma.assessmentCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      include: { _count: { select: { assessments: true } } },
    });
    return NextResponse.json({ categories }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return adminErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminUser();
    const body = await request.json().catch(() => null);
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: { code: "INVALID_CATEGORY", message: "اطلاعات دسته‌بندی معتبر نیست." } }, { status: 400 });
    }
    const existing = await prisma.assessmentCategory.findUnique({ where: { slug: parsed.data.slug } });
    if (existing) {
      return NextResponse.json({ error: { code: "CATEGORY_SLUG_EXISTS", message: "این شناسه دسته‌بندی قبلاً استفاده شده است." } }, { status: 409 });
    }
    const category = await prisma.$transaction(async (tx) => {
      const created = await tx.assessmentCategory.create({ data: parsed.data });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.id,
          action: "CREATE",
          entity: "ASSESSMENT_CATEGORY",
          entityId: created.id,
          metadata: { slug: created.slug, title: created.title },
        },
      });
      return created;
    });
    return NextResponse.json({ category }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return adminErrorResponse(error);
  }
}
