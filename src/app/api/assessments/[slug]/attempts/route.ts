import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/admin";
import { createGuestAccessToken, GUEST_ATTEMPT_TTL_HOURS, hashAccessToken } from "@/lib/assessment/attempts";
import { attachAttemptAccessCookie, attemptErrorResponse } from "@/lib/assessment/http";

export const dynamic = "force-dynamic";

const startSchema = z.object({
  consentAccepted: z.literal(true),
}).strict();

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "CONSENT_REQUIRED", message: "برای شروع، تأیید آگاهی از شرایط ارزیابی الزامی است." } },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { slug } = await context.params;
    const assessment = await prisma.assessment.findFirst({
      where: { slug, status: "PUBLISHED" },
      include: {
        versions: {
          where: { isPublished: true },
          orderBy: { version: "desc" },
          take: 1,
          include: {
            questions: {
              orderBy: { sortOrder: "asc" },
              include: {
                dimension: true,
                options: { orderBy: { sortOrder: "asc" }, select: { id: true, label: true, sortOrder: true } },
              },
            },
          },
        },
      },
    });

    const version = assessment?.versions[0];
    if (!assessment || !version) {
      return NextResponse.json(
        { error: { code: "ASSESSMENT_NOT_AVAILABLE", message: "این ارزیابی در حال حاضر منتشر نشده است." } },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (version.questions.length === 0 || version.questions.some((question) => !question.dimension)) {
      return NextResponse.json(
        { error: { code: "ASSESSMENT_NOT_READY", message: "ساختار علمی این ارزیابی هنوز کامل نشده است." } },
        { status: 409, headers: { "Cache-Control": "no-store" } },
      );
    }

    const user = await getCurrentUser();
    const accessToken = createGuestAccessToken();
    const expiresAt = new Date(Date.now() + GUEST_ATTEMPT_TTL_HOURS * 60 * 60 * 1000);
    const attempt = await prisma.assessmentAttempt.create({
      data: {
        userId: user?.id ?? null,
        versionId: version.id,
        status: "IN_PROGRESS",
        answers: {},
        accessTokenHash: hashAccessToken(accessToken),
        consentAcceptedAt: new Date(),
        expiresAt,
      },
    });

    const response = NextResponse.json({
      attemptId: attempt.id,
      expiresAt: expiresAt.toISOString(),
      assessment: {
        slug: assessment.slug,
        title: assessment.title,
        subtitle: assessment.subtitle,
        estimatedMins: version.estimatedMins,
        version: version.version,
      },
      questions: version.questions.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        sortOrder: question.sortOrder,
        dimension: question.dimension?.title ?? null,
        options: question.options.map((option) => ({
          id: option.id,
          label: option.label,
          sortOrder: option.sortOrder,
        })),
      })),
    }, { headers: { "Cache-Control": "no-store" } });
    return attachAttemptAccessCookie(response, attempt.id, accessToken, expiresAt);
  } catch (error) {
    return attemptErrorResponse(error);
  }
}
