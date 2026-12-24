import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth/scientific-review";
import { scientificReviewErrorResponse } from "@/lib/science/review-response";
import { getScientificProfileBlockers, scientificSnapshotHash, scientificVersionInclude } from "@/lib/science/review";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ assessmentId: string; versionId: string }> },
) {
  try {
    const actor = await requireSuperAdmin();
    const { assessmentId, versionId } = await context.params;

    const published = await prisma.$transaction(async (tx) => {
      const version = await tx.assessmentVersion.findFirst({
        where: { id: versionId, assessmentId },
        include: {
          ...scientificVersionInclude,
          assessment: { select: { id: true, slug: true, title: true, status: true } },
        },
      });

      if (!version) throw new Error("VERSION_NOT_FOUND");
      if (version.isPublished) throw new Error("VERSION_ALREADY_PUBLISHED");
      if (version.assessment.status === "ARCHIVED") throw new Error("ASSESSMENT_ARCHIVED");

      const blockers = getScientificProfileBlockers(version);
      if (blockers.length > 0) {
        const error = new Error("SCIENTIFIC_PROFILE_INCOMPLETE");
        Object.assign(error, { blockers });
        throw error;
      }

      const latestReview = await tx.scientificReview.findFirst({
        where: { versionId },
        orderBy: { reviewedAt: "desc" },
        include: { reviewer: { select: { role: true } } },
      });

      if (!latestReview || latestReview.decision !== "APPROVED") {
        throw new Error("SCIENTIFIC_APPROVAL_REQUIRED");
      }
      if (latestReview.reviewer.role !== "SCIENTIFIC_REVIEWER" && latestReview.reviewer.role !== "SUPER_ADMIN") {
        throw new Error("REVIEWER_ROLE_NO_LONGER_VALID");
      }

      const currentHash = scientificSnapshotHash(version);
      if (latestReview.profileSnapshotHash !== currentHash) {
        throw new Error("SCIENTIFIC_REVIEW_STALE");
      }

      const updatedVersion = await tx.assessmentVersion.updateMany({
        where: { id: versionId, assessmentId, isPublished: false },
        data: { isPublished: true },
      });
      if (updatedVersion.count !== 1) throw new Error("PUBLISH_CONFLICT");

      await tx.assessment.update({
        where: { id: assessmentId },
        data: { status: "PUBLISHED" },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.id,
          action: "PUBLISH_ASSESSMENT_VERSION",
          entity: "ASSESSMENT_VERSION",
          entityId: versionId,
          metadata: {
            assessmentId,
            version: version.version,
            reviewerId: latestReview.reviewerUserId,
            reviewId: latestReview.id,
            profileSnapshotHash: currentHash,
          },
        },
      });

      return {
        versionId,
        assessmentId,
        assessmentSlug: version.assessment.slug,
        version: version.version,
        published: true,
      };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ publication: published }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { status: number; message: string }> = {
        VERSION_NOT_FOUND: { status: 404, message: "نسخه آزمون پیدا نشد." },
        VERSION_ALREADY_PUBLISHED: { status: 409, message: "این نسخه قبلاً منتشر شده است." },
        ASSESSMENT_ARCHIVED: { status: 409, message: "آزمون بایگانی شده و قابل انتشار نیست." },
        SCIENTIFIC_APPROVAL_REQUIRED: { status: 422, message: "آخرین تصمیم بازبینی علمی تأیید نیست." },
        REVIEWER_ROLE_NO_LONGER_VALID: { status: 409, message: "نقش بازبین ثبت‌شده دیگر معتبر نیست." },
        SCIENTIFIC_REVIEW_STALE: { status: 409, message: "پس از بازبینی، محتوای نسخه تغییر کرده است؛ بازبینی مجدد الزامی است." },
        PUBLISH_CONFLICT: { status: 409, message: "وضعیت نسخه هم‌زمان تغییر کرده است؛ صفحه را تازه‌سازی کنید." },
      };
      const mapped = messages[error.message];
      if (mapped) {
        return NextResponse.json(
          { error: { code: error.message, message: mapped.message } },
          { status: mapped.status, headers: { "Cache-Control": "no-store" } },
        );
      }
      if (error.message === "SCIENTIFIC_PROFILE_INCOMPLETE") {
        return NextResponse.json({
          error: {
            code: error.message,
            message: "پرونده علمی کامل نیست و امکان انتشار وجود ندارد.",
            blockers: (error as Error & { blockers?: string[] }).blockers ?? [],
          },
        }, { status: 422, headers: { "Cache-Control": "no-store" } });
      }
    }
    return scientificReviewErrorResponse(error);
  }
}
