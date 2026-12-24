import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  cursor: z.string().min(1).max(128).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

/**
 * Returns only the authenticated user's own assessment history.
 * Raw answers are deliberately excluded; completed scores are returned as
 * the user's private result payload. No cache is allowed for psychological data.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: "برای مشاهده سوابق، ابتدا وارد حساب خود شوید." } },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const url = new URL(request.url);
    const parsed = querySchema.safeParse({
      cursor: url.searchParams.get("cursor") || undefined,
      limit: url.searchParams.get("limit") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_QUERY", message: "پارامترهای صفحه‌بندی معتبر نیستند." } },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { cursor, limit } = parsed.data;
    if (cursor) {
      const ownedCursor = await prisma.assessmentAttempt.findFirst({
        where: { id: cursor, userId: user.id },
        select: { id: true },
      });
      if (!ownedCursor) {
        return NextResponse.json(
          { error: { code: "INVALID_CURSOR", message: "نشانگر صفحه‌بندی معتبر نیست." } },
          { status: 400, headers: { "Cache-Control": "no-store" } },
        );
      }
    }

    const rows = await prisma.assessmentAttempt.findMany({
      where: { userId: user.id },
      orderBy: [{ startedAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        status: true,
        startedAt: true,
        completedAt: true,
        rawScores: true,
        version: {
          select: {
            version: true,
            estimatedMins: true,
            assessment: { select: { title: true, slug: true } },
          },
        },
      },
    });

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;

    return NextResponse.json({
      attempts: page.map((attempt) => ({
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt.toISOString(),
        completedAt: attempt.completedAt?.toISOString() ?? null,
        result: attempt.status === "COMPLETED" ? attempt.rawScores : null,
        assessment: {
          title: attempt.version.assessment.title,
          slug: attempt.version.assessment.slug,
          version: attempt.version.version,
          estimatedMins: attempt.version.estimatedMins,
        },
      })),
      page: {
        limit,
        hasMore,
        nextCursor: hasMore ? page[page.length - 1]?.id ?? null : null,
      },
    }, { headers: { "Cache-Control": "no-store", Vary: "Cookie" } });
  } catch (error) {
    console.error("Account assessment history error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "دریافت سوابق آزمون انجام نشد." } },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
