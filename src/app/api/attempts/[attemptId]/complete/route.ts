import { NextResponse } from "next/server";
import { z } from "zod";
import { completeGuestAttempt } from "@/lib/assessment/attempts";
import { attemptErrorResponse, readAttemptAccessToken } from "@/lib/assessment/http";

export const dynamic = "force-dynamic";

const completeSchema = z.object({}).strict();

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REQUEST", message: "درخواست نهایی‌سازی معتبر نیست." } },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { attemptId } = await context.params;
    const accessToken = await readAttemptAccessToken(attemptId);
    const result = await completeGuestAttempt({
      attemptId,
      token: accessToken,
    });

    return NextResponse.json({ result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return attemptErrorResponse(error);
  }
}
