import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth/admin";
import { adminErrorResponse } from "@/lib/auth/admin-response";

export const dynamic = "force-dynamic";

const profileSchema = z.object({
  instrumentName: z.string().trim().min(2).max(250),
  authors: z.string().trim().min(2).max(600),
  sourceTitle: z.string().trim().min(2).max(500),
  publicationYear: z.number().int().min(1700).max(2100),
  sourceUrl: z.string().url().max(2048).nullable().optional(),
  theoryModel: z.string().trim().min(20).max(10000),
  purpose: z.string().trim().min(20).max(6000),
  targetPopulation: z.string().trim().min(10).max(3000),
  minAge: z.number().int().min(0).max(120).nullable().optional(),
  maxAge: z.number().int().min(0).max(120).nullable().optional(),
  translationVersion: z.string().trim().min(2).max(500),
  itemCount: z.number().int().min(1).max(2000),
  constructDefinitions: z.array(z.string().trim().min(3).max(1500)).min(1).max(60),
  validityEvidence: z.string().trim().min(20).max(12000),
  reliabilityEvidence: z.string().trim().min(20).max(12000),
  persianValidationStatus: z.enum(["NOT_ASSESSED", "AVAILABLE", "UNAVAILABLE"]),
  persianValidationEvidence: z.string().trim().max(10000).nullable().optional(),
  scoringMethod: z.string().trim().min(20).max(12000),
  interpretationMethod: z.string().trim().min(20).max(12000),
  limitations: z.string().trim().min(20).max(12000),
  references: z.array(z.string().trim().min(5).max(2000)).min(1).max(100),
  rightsStatus: z.enum(["UNKNOWN", "PERMITTED", "PROHIBITED"]),
  rightsHolder: z.string().trim().max(500).nullable().optional(),
  licenseName: z.string().trim().max(300).nullable().optional(),
  licenseUrl: z.string().url().max(2048).nullable().optional(),
  licenseNotes: z.string().trim().max(6000).nullable().optional(),
}).strict().superRefine((data, context) => {
  if (data.minAge !== null && data.minAge !== undefined && data.maxAge !== null && data.maxAge !== undefined && data.minAge > data.maxAge) {
    context.addIssue({ code: "custom", path: ["minAge"], message: "حداقل سن نمی‌تواند از حداکثر سن بیشتر باشد." });
  }
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ assessmentId: string; versionId: string }> },
) {
  try {
    await requireAdminUser();
    const { assessmentId, versionId } = await context.params;
    const version = await prisma.assessmentVersion.findFirst({
      where: { id: versionId, assessmentId },
      include: { scientificProfile: true, assessment: { select: { id: true, title: true, slug: true } } },
    });
    if (!version) {
      return NextResponse.json({ error: { code: "VERSION_NOT_FOUND", message: "نسخه آزمون پیدا نشد." } }, { status: 404 });
    }
    return NextResponse.json({
      version: {
        id: version.id,
        version: version.version,
        isPublished: version.isPublished,
        assessment: version.assessment,
      },
      profile: version.scientificProfile,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return adminErrorResponse(error);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ assessmentId: string; versionId: string }> },
) {
  try {
    const actor = await requireAdminUser();
    const { assessmentId, versionId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({
        error: {
          code: "INVALID_SCIENTIFIC_PROFILE",
          message: "اطلاعات پرونده علمی کامل یا معتبر نیست.",
          issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        },
      }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const version = await prisma.assessmentVersion.findFirst({
      where: { id: versionId, assessmentId },
      select: { id: true, isPublished: true },
    });
    if (!version) {
      return NextResponse.json({ error: { code: "VERSION_NOT_FOUND", message: "نسخه آزمون پیدا نشد." } }, { status: 404 });
    }
    if (version.isPublished) {
      return NextResponse.json({ error: { code: "PUBLISHED_VERSION_IMMUTABLE", message: "پرونده علمی نسخه منتشرشده قابل ویرایش نیست؛ برای اصلاح باید نسخه جدید بسازید." } }, { status: 409 });
    }

    const input = parsed.data;
    const profile = await prisma.$transaction(async (tx) => {
      const saved = await tx.assessmentScientificProfile.upsert({
        where: { versionId },
        create: {
          versionId,
          instrumentName: input.instrumentName,
          authors: input.authors,
          sourceTitle: input.sourceTitle,
          publicationYear: input.publicationYear,
          sourceUrl: input.sourceUrl ?? null,
          theoryModel: input.theoryModel,
          purpose: input.purpose,
          targetPopulation: input.targetPopulation,
          minAge: input.minAge ?? null,
          maxAge: input.maxAge ?? null,
          translationVersion: input.translationVersion,
          itemCount: input.itemCount,
          constructDefinitions: input.constructDefinitions as Prisma.InputJsonValue,
          validityEvidence: input.validityEvidence,
          reliabilityEvidence: input.reliabilityEvidence,
          persianValidationStatus: input.persianValidationStatus,
          persianValidationEvidence: input.persianValidationEvidence ?? null,
          scoringMethod: input.scoringMethod,
          interpretationMethod: input.interpretationMethod,
          limitations: input.limitations,
          references: input.references as Prisma.InputJsonValue,
          rightsStatus: input.rightsStatus,
          rightsHolder: input.rightsHolder ?? null,
          licenseName: input.licenseName ?? null,
          licenseUrl: input.licenseUrl ?? null,
          licenseNotes: input.licenseNotes ?? null,
          updatedByUserId: actor.id,
        },
        update: {
          instrumentName: input.instrumentName,
          authors: input.authors,
          sourceTitle: input.sourceTitle,
          publicationYear: input.publicationYear,
          sourceUrl: input.sourceUrl ?? null,
          theoryModel: input.theoryModel,
          purpose: input.purpose,
          targetPopulation: input.targetPopulation,
          minAge: input.minAge ?? null,
          maxAge: input.maxAge ?? null,
          translationVersion: input.translationVersion,
          itemCount: input.itemCount,
          constructDefinitions: input.constructDefinitions as Prisma.InputJsonValue,
          validityEvidence: input.validityEvidence,
          reliabilityEvidence: input.reliabilityEvidence,
          persianValidationStatus: input.persianValidationStatus,
          persianValidationEvidence: input.persianValidationEvidence ?? null,
          scoringMethod: input.scoringMethod,
          interpretationMethod: input.interpretationMethod,
          limitations: input.limitations,
          references: input.references as Prisma.InputJsonValue,
          rightsStatus: input.rightsStatus,
          rightsHolder: input.rightsHolder ?? null,
          licenseName: input.licenseName ?? null,
          licenseUrl: input.licenseUrl ?? null,
          licenseNotes: input.licenseNotes ?? null,
          updatedByUserId: actor.id,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.id,
          action: "UPDATE_SCIENTIFIC_PROFILE",
          entity: "ASSESSMENT_VERSION",
          entityId: versionId,
          metadata: {
            assessmentId,
            rightsStatus: saved.rightsStatus,
            persianValidationStatus: saved.persianValidationStatus,
            itemCount: saved.itemCount,
          },
        },
      });
      return saved;
    });

    return NextResponse.json({ profile }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return adminErrorResponse(error);
  }
}
