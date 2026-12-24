import { NextResponse } from "next/server";
import { z } from "zod";
import { saveAttemptAnswer } from "@/lib/assessment/attempts";
import { attemptErrorResponse, readAttemptAccessToken } from "@/lib/assessment/http";

export const dynamic = "force-dynamic";

const answerSchema = z.object({
  questionId: z.string().min(1).max(128),
  optionId: z.string().min(1).max(128),
}).strict();

export async function PUT(
  request: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_ANSWER", message: "ساختار پاسخ معتبر نیست." } },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { attemptId } = await context.params;
    const accessToken = await readAttemptAccessToken(attemptId);
    const result = await saveAttemptAnswer({
      attemptId,
      token: accessToken,
      ...parsed.data,
    });

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return attemptErrorResponse(error);
  }
}
