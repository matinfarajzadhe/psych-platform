import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireScientificReviewer } from "@/lib/auth/scientific-review";
import { scientificReviewErrorResponse } from "@/lib/science/review-response";
import { getScientificVersion, getScientificProfileBlockers, scientificSnapshotHash } from "@/lib/science/review";

export const dynamic = "force-dynamic";

const decisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED", "REVISION_REQUIRED"]),
  notes: z.string().trim().max(12000).nullable().optional(),
}).strict().superRefine((value, context) => {
  if (value.decision !== "APPROVED" && !value.notes?.trim()) {
    context.addIssue({ code: "custom", path: ["notes"], message: "برای رد یا درخواست اصلاح، توضیح بازبین الزامی است." });
  }
});

export async function POST(
  request: Request,
  context: { params: Promise<{ versionId: string }> },
) {
  try {
    const reviewer = await requireScientificReviewer();
    const { versionId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = decisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({
        error: {
          code: "INVALID_REVIEW_DECISION",
          message: "تصمیم یا توضیحات بازبینی معتبر نیست.",
          issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        },
      }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const version = await getScientificVersion(versionId);
    if (!version) {
      return NextResponse.json({ error: { code: "VERSION_NOT_FOUND", message: "نسخه آزمون پیدا نشد." } }, { status: 404 });
    }
    if (version.isPublished) {
      return NextResponse.json({ error: { code: "PUBLISHED_VERSION_IMMUTABLE", message: "نسخه منتشرشده قابل بازبینی مجدد یا تغییر نیست." } }, { status: 409 });
    }

    const blockers = getScientificProfileBlockers(version);
    if (parsed.data.decision === "APPROVED" && blockers.length > 0) {
      return NextResponse.json({
        error: {
          code: "SCIENTIFIC_PROFILE_INCOMPLETE",
          message: "تا زمان تکمیل پرونده علمی و رفع موارد زیر امکان تأیید وجود ندارد.",
          blockers,
        },
      }, { status: 422, headers: { "Cache-Control": "no-store" } });
    }

    const snapshotHash = scientificSnapshotHash(version);
    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.scientificReview.create({
        data: {
          versionId,
          reviewerUserId: reviewer.id,
          decision: parsed.data.decision,
          notes: parsed.data.notes ?? null,
          profileSnapshotHash: snapshotHash,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: reviewer.id,
          action: "SCIENTIFIC_REVIEW_" + parsed.data.decision,
          entity: "ASSESSMENT_VERSION",
          entityId: versionId,
          metadata: { reviewId: created.id, profileSnapshotHash: snapshotHash },
        },
      });
      return created;
    });

    return NextResponse.json({ review }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return scientificReviewErrorResponse(error);
  }
}
