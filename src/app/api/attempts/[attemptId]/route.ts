import { NextResponse } from "next/server";
import { findGuestAttempt, readAnswerMap } from "@/lib/assessment/attempts";
import { attemptErrorResponse, readAttemptAccessToken } from "@/lib/assessment/http";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  try {
    const { attemptId } = await context.params;
    const accessToken = await readAttemptAccessToken(attemptId);
    const attempt = await findGuestAttempt(attemptId, accessToken);

    return NextResponse.json({
      attempt: {
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt.toISOString(),
        expiresAt: attempt.expiresAt?.toISOString() ?? null,
        answeredQuestions: Object.keys(readAnswerMap(attempt.answers)).length,
        totalQuestions: attempt.version.questions.length,
      },
      result: attempt.status === "COMPLETED" ? attempt.rawScores : null,
      assessment: {
        title: attempt.version.assessment.title,
        version: attempt.version.version,
        estimatedMins: attempt.version.estimatedMins,
      },
      questions: attempt.version.questions.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        sortOrder: question.sortOrder,
        options: question.options.map((option) => ({ id: option.id, label: option.label, sortOrder: option.sortOrder })),
      })),
      answers: readAnswerMap(attempt.answers),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return attemptErrorResponse(error);
  }
}
