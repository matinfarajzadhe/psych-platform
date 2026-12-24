import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";
const MINIMUM_REPORT_SAMPLE = 5;

type DimensionValue = { dimensionKey: string; normalizedPercent: number };

function readDimensionValues(value: unknown): DimensionValue[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const dimensions = (value as { dimensions?: unknown }).dimensions;
  if (!Array.isArray(dimensions)) return [];
  return dimensions.filter((item): item is DimensionValue => {
    if (!item || typeof item !== "object") return false;
    const candidate = item as Record<string, unknown>;
    return typeof candidate.dimensionKey === "string" &&
      typeof candidate.normalizedPercent === "number" &&
      Number.isFinite(candidate.normalizedPercent);
  });
}

export async function GET(_request: Request, context: { params: Promise<{ organizationId: string; assignmentId: string }> }) {
  try {
    const { organizationId, assignmentId } = await context.params;
    await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN", "ANALYST"]);

    const assignment = await prisma.assessmentAssignment.findFirst({
      where: { id: assignmentId, organizationId },
      select: {
        id: true, title: true, groupId: true, status: true,
        group: { select: { name: true } },
        version: { select: { version: true, assessment: { select: { title: true } } } },
        attempts: {
          where: { attempt: { status: "COMPLETED" } },
          orderBy: { createdAt: "desc" },
          select: { assignedUserId: true, attempt: { select: { rawScores: true } } },
        },
      },
    });
    if (!assignment) return NextResponse.json({ error: { code: "ASSIGNMENT_NOT_FOUND", message: "تکلیف ارزیابی پیدا نشد." } }, { status: 404 });

    const eligibleCount = assignment.groupId
      ? await prisma.organizationGroupMember.count({
          where: {
            groupId: assignment.groupId,
            user: { organizationMemberships: { some: { organizationId, status: "ACTIVE" } } },
          },
        })
      : await prisma.organizationMembership.count({ where: { organizationId, status: "ACTIVE" } });

    const latestCompletedByUser = new Map<string, unknown>();
    for (const row of assignment.attempts) {
      if (!latestCompletedByUser.has(row.assignedUserId)) latestCompletedByUser.set(row.assignedUserId, row.attempt.rawScores);
    }
    const completedCount = latestCompletedByUser.size;
    if (eligibleCount < MINIMUM_REPORT_SAMPLE || completedCount < MINIMUM_REPORT_SAMPLE) {
      return NextResponse.json({
        report: {
          status: "SUPPRESSED",
          minimumSampleSize: MINIMUM_REPORT_SAMPLE,
          message: "برای حفاظت از حریم خصوصی، گزارش تجمیعی فقط زمانی نمایش داده می‌شود که دست‌کم پنج عضو واجد شرایط و پنج پاسخ تکمیل‌شده وجود داشته باشد.",
        },
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const dimensionTotals = new Map<string, { total: number; count: number }>();
    for (const rawScores of latestCompletedByUser.values()) {
      for (const dimension of readDimensionValues(rawScores)) {
        const bucket = dimensionTotals.get(dimension.dimensionKey) ?? { total: 0, count: 0 };
        bucket.total += dimension.normalizedPercent;
        bucket.count += 1;
        dimensionTotals.set(dimension.dimensionKey, bucket);
      }
    }

    const dimensions = [...dimensionTotals.entries()]
      .filter(([, value]) => value.count >= MINIMUM_REPORT_SAMPLE)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dimensionKey, value]) => ({
        dimensionKey,
        meanNormalizedPercent: Number((value.total / value.count).toFixed(2)),
        sampleSize: value.count,
      }));

    return NextResponse.json({
      report: {
        status: "AVAILABLE",
        assignment: {
          id: assignment.id,
          title: assignment.title,
          status: assignment.status,
          group: assignment.group?.name ?? "تمام سازمان",
          assessment: assignment.version.assessment.title,
          version: assignment.version.version,
        },
        eligibleCount,
        completedCount,
        completionPercent: Number(((completedCount / eligibleCount) * 100).toFixed(1)),
        dimensions,
        privacy: { minimumSampleSize: MINIMUM_REPORT_SAMPLE, individualResultsIncluded: false },
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
