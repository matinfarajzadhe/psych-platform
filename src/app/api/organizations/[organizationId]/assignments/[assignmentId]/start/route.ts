import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";
import { createGuestAccessToken, GUEST_ATTEMPT_TTL_HOURS, hashAccessToken } from "@/lib/assessment/attempts";
import { attachAttemptAccessCookie } from "@/lib/assessment/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ organizationId: string; assignmentId: string }> }) {
  try {
    const body = await request.json().catch(() => null);
    const consent = z.object({ consentAccepted: z.literal(true) }).strict().safeParse(body);
    if (!consent.success) return NextResponse.json({ error: { code: "CONSENT_REQUIRED", message: "برای شروع ارزیابی، تأیید آگاهی از شرایط و محدودیت‌های آن الزامی است." } }, { status: 400 });

    const { organizationId, assignmentId } = await context.params;
    const access = await requireOrganizationAccess(organizationId);
    if (!access.membership) return NextResponse.json({ error: { code: "MEMBERSHIP_REQUIRED", message: "برای شروع تکلیف باید عضو سازمان باشید." } }, { status: 403 });

    const now = new Date();
    const assignment = await prisma.assessmentAssignment.findFirst({
      where: {
        id: assignmentId,
        organizationId,
        status: "ACTIVE",
        AND: [
          { OR: [{ opensAt: null }, { opensAt: { lte: now } }] },
          { OR: [{ closesAt: null }, { closesAt: { gt: now } }] },
          { OR: [{ dueAt: null }, { dueAt: { gt: now } }] },
          { OR: [{ groupId: null }, { group: { members: { some: { userId: access.user.id } } } }] },
        ],
      },
      include: {
        version: {
          include: {
            assessment: { select: { title: true, slug: true, subtitle: true } },
            questions: { orderBy: { sortOrder: "asc" }, include: { dimension: true, options: { orderBy: { sortOrder: "asc" }, select: { id: true, label: true, sortOrder: true } } } },
          },
        },
      },
    });
    if (!assignment) return NextResponse.json({ error: { code: "ASSIGNMENT_NOT_AVAILABLE", message: "تکلیف در دسترس نیست یا به گروه شما اختصاص ندارد." } }, { status: 404 });
    if (!assignment.version.isPublished || assignment.version.questions.length === 0 || assignment.version.questions.some(question => !question.dimension)) {
      return NextResponse.json({ error: { code: "ASSESSMENT_NOT_READY", message: "نسخه آزمون برای اجرا آماده نیست." } }, { status: 409 });
    }

    const previous = await prisma.organizationAssignmentAttempt.findMany({
      where: { assignmentId, assignedUserId: access.user.id },
      orderBy: { createdAt: "desc" },
      take: 1,
      include: { attempt: { select: { id: true, status: true, expiresAt: true } } },
    });
    const latest = previous[0]?.attempt;
    if (latest && latest.status === "IN_PROGRESS" && latest.expiresAt && latest.expiresAt > now) {
      return NextResponse.json({ error: { code: "ATTEMPT_ALREADY_IN_PROGRESS", message: "یک تلاش نیمه‌تمام برای این تکلیف دارید؛ از بخش تاریخچه آزمون آن را ادامه دهید.", attemptId: latest.id } }, { status: 409 });
    }
    if (latest && !assignment.allowRetake && latest.status === "COMPLETED") {
      return NextResponse.json({ error: { code: "RETAKE_NOT_ALLOWED", message: "این تکلیف قبلاً تکمیل شده و امکان تکرار آن وجود ندارد." } }, { status: 409 });
    }

    const accessToken = createGuestAccessToken();
    const defaultExpiry = new Date(now.getTime() + GUEST_ATTEMPT_TTL_HOURS * 60 * 60 * 1000);
    const limits = [assignment.closesAt, assignment.dueAt].filter((value): value is Date => value !== null);
    const expiresAt = limits.reduce((earliest, value) => value < earliest ? value : earliest, defaultExpiry);
    const created = await prisma.$transaction(async tx => {
      const attempt = await tx.assessmentAttempt.create({
        data: {
          userId: access.user.id,
          versionId: assignment.versionId,
          status: "IN_PROGRESS",
          answers: {},
          accessTokenHash: hashAccessToken(accessToken),
          consentAcceptedAt: now,
          expiresAt,
        },
      });
      await tx.organizationAssignmentAttempt.create({
        data: { assignmentId, attemptId: attempt.id, assignedUserId: access.user.id },
      });
      await tx.auditLog.create({
        data: { actorUserId: access.user.id, action: "START_ORGANIZATION_ASSESSMENT", entity: "ASSESSMENT_ASSIGNMENT", entityId: assignmentId, metadata: { organizationId, attemptId: attempt.id } },
      });
      return attempt;
    });

    const response = NextResponse.json({
      attemptId: created.id,
      expiresAt: expiresAt.toISOString(),
      assessment: {
        slug: assignment.version.assessment.slug,
        title: assignment.version.assessment.title,
        subtitle: assignment.version.assessment.subtitle,
        estimatedMins: assignment.version.estimatedMins,
        version: assignment.version.version,
      },
      questions: assignment.version.questions.map(question => ({
        id: question.id,
        prompt: question.prompt,
        sortOrder: question.sortOrder,
        dimension: question.dimension?.title ?? null,
        options: question.options.map(option => ({ id: option.id, label: option.label, sortOrder: option.sortOrder })),
      })),
    }, { headers: { "Cache-Control": "no-store" } });
    return attachAttemptAccessCookie(response, created.id, accessToken, expiresAt);
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
