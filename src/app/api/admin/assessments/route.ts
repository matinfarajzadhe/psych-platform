import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { adminErrorResponse } from "@/lib/auth/admin-response";
import { requireAdminUser } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

const optionSchema = z.object({
  label: z.string().trim().min(1).max(300),
  score: z.number().finite(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
}).strict();

const questionSchema = z.object({
  prompt: z.string().trim().min(3).max(3000),
  dimensionKey: z.string().trim().min(1).max(80),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  reverseScore: z.boolean().default(false),
  weight: z.number().finite().positive().max(100).default(1),
  options: z.array(optionSchema).min(2).max(12),
}).strict();

const createAssessmentSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  title: z.string().trim().min(3).max(180),
  subtitle: z.string().trim().max(240).optional(),
  description: z.string().trim().min(10).max(5000),
  categoryId: z.string().min(1).max(128),
  estimatedMins: z.number().int().min(1).max(240),
  scientificNote: z.string().trim().max(5000).optional(),
  dimensions: z.array(z.object({
    key: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(1500).optional(),
  }).strict()).min(1).max(40),
  questions: z.array(questionSchema).min(1).max(500),
}).strict().superRefine((value, context) => {
  const keys = value.dimensions.map((dimension) => dimension.key);
  if (new Set(keys).size !== keys.length) {
    context.addIssue({ code: "custom", path: ["dimensions"], message: "کلید ابعاد نباید تکراری باشد." });
  }
  value.questions.forEach((question, index) => {
    if (!keys.includes(question.dimensionKey)) {
      context.addIssue({ code: "custom", path: ["questions", index, "dimensionKey"], message: "هر سؤال باید به یک بُعد تعریف‌شده متصل باشد." });
    }
  });
  if (value.questions.some((question) => new Set(question.options.map((option) => option.label)).size !== question.options.length)) {
    context.addIssue({ code: "custom", path: ["questions"], message: "گزینه‌های هر سؤال نباید برچسب تکراری داشته باشند." });
  }
});

export async function GET() {
  try {
    await requireAdminUser();
    const assessments = await prisma.assessment.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        category: true,
        versions: {
          orderBy: { version: "desc" },
          take: 1,
          include: { _count: { select: { questions: true, dimensions: true } } },
        },
      },
    });
    return NextResponse.json({ assessments }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return adminErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminUser();
    const body = await request.json().catch(() => null);
    const parsed = createAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({
        error: {
          code: "INVALID_ASSESSMENT",
          message: "اطلاعات آزمون معتبر نیست. عنوان، دسته، بُعدها، سؤال‌ها و گزینه‌ها را بررسی کنید.",
          issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        },
      }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const input = parsed.data;
    const created = await prisma.$transaction(async (tx) => {
      const [category, existing] = await Promise.all([
        tx.assessmentCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } }),
        tx.assessment.findUnique({ where: { slug: input.slug }, select: { id: true } }),
      ]);
      if (!category) throw new Error("CATEGORY_NOT_FOUND");
      if (existing) throw new Error("ASSESSMENT_SLUG_EXISTS");

      const assessment = await tx.assessment.create({
        data: {
          slug: input.slug,
          title: input.title,
          subtitle: input.subtitle,
          description: input.description,
          status: "DRAFT",
          categoryId: input.categoryId,
        },
      });

      const version = await tx.assessmentVersion.create({
        data: {
          assessmentId: assessment.id,
          version: 1,
          estimatedMins: input.estimatedMins,
          isPublished: false,
          scientificNote: input.scientificNote,
        },
      });

      const dimensionIds = new Map<string, string>();
      for (const dimension of input.dimensions) {
        const createdDimension = await tx.dimension.create({
          data: {
            versionId: version.id,
            key: dimension.key,
            title: dimension.title,
            description: dimension.description,
          },
        });
        dimensionIds.set(dimension.key, createdDimension.id);
      }

      for (const question of input.questions) {
        const dimensionId = dimensionIds.get(question.dimensionKey);
        if (!dimensionId) throw new Error("DIMENSION_MAPPING_FAILED");
        await tx.question.create({
          data: {
            versionId: version.id,
            dimensionId,
            prompt: question.prompt,
            sortOrder: question.sortOrder,
            reverseScore: question.reverseScore,
            weight: question.weight,
            options: { create: question.options },
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorUserId: actor.id,
          action: "CREATE_DRAFT",
          entity: "ASSESSMENT",
          entityId: assessment.id,
          metadata: {
            slug: assessment.slug,
            version: version.version,
            questionCount: input.questions.length,
            dimensionCount: input.dimensions.length,
          },
        },
      });

      return {
        id: assessment.id,
        slug: assessment.slug,
        title: assessment.title,
        status: assessment.status,
        version: version.version,
        questionCount: input.questions.length,
        dimensionCount: input.dimensions.length,
      };
    });

    return NextResponse.json({ assessment: created }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "CATEGORY_NOT_FOUND") {
      return NextResponse.json({ error: { code: "CATEGORY_NOT_FOUND", message: "دسته‌بندی انتخاب‌شده وجود ندارد." } }, { status: 422 });
    }
    if (error instanceof Error && error.message === "ASSESSMENT_SLUG_EXISTS") {
      return NextResponse.json({ error: { code: "ASSESSMENT_SLUG_EXISTS", message: "این شناسه آزمون قبلاً استفاده شده است." } }, { status: 409 });
    }
    return adminErrorResponse(error);
  }
}
