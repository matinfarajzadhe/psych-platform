import { createHash, randomBytes } from "node:crypto";
import { AttemptStatus } from "@/generated/prisma/client";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const GUEST_ATTEMPT_TTL_HOURS = 24;

export class AttemptAccessError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "AttemptAccessError";
  }
}

export function createGuestAccessToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function readAnswerMap(value: Prisma.JsonValue | null): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const entries = Object.entries(value);
  return Object.fromEntries(
    entries.filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

export async function findGuestAttempt(attemptId: string, token: string) {
  if (!token) {
    throw new AttemptAccessError("کلید دسترسی آزمون ارسال نشده است.", 401, "MISSING_ACCESS_TOKEN");
  }

  const attempt = await prisma.assessmentAttempt.findFirst({
    where: {
      id: attemptId,
      accessTokenHash: hashAccessToken(token),
      status: { not: AttemptStatus.ABANDONED },
    },
    include: {
      version: {
        include: {
          assessment: true,
          questions: {
            orderBy: { sortOrder: "asc" },
            include: {
              dimension: true,
              options: { orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
    },
  });

  if (!attempt) {
    throw new AttemptAccessError("تلاش آزمون پیدا نشد یا کلید دسترسی معتبر نیست.", 404, "ATTEMPT_NOT_FOUND");
  }

  if (attempt.expiresAt && attempt.expiresAt.getTime() <= Date.now()) {
    throw new AttemptAccessError("مهلت دسترسی به این آزمون به پایان رسیده است.", 410, "ATTEMPT_EXPIRED");
  }

  return attempt;
}

export function ensureAttemptIsInProgress(status: AttemptStatus): void {
  if (status !== AttemptStatus.IN_PROGRESS) {
    throw new AttemptAccessError("این آزمون قبلاً نهایی شده و امکان ویرایش پاسخ‌ها وجود ندارد.", 409, "ATTEMPT_NOT_EDITABLE");
  }
}

export async function saveAttemptAnswer(input: {
  attemptId: string;
  token: string;
  questionId: string;
  optionId: string;
}) {
  const attempt = await findGuestAttempt(input.attemptId, input.token);
  ensureAttemptIsInProgress(attempt.status);

  const question = attempt.version.questions.find((item) => item.id === input.questionId);
  if (!question) {
    throw new AttemptAccessError("سؤال متعلق به این نسخه آزمون نیست.", 422, "QUESTION_NOT_IN_VERSION");
  }

  if (!question.options.some((option) => option.id === input.optionId)) {
    throw new AttemptAccessError("گزینه انتخاب‌شده متعلق به این سؤال نیست.", 422, "OPTION_NOT_IN_QUESTION");
  }

  const answers = readAnswerMap(attempt.answers);
  answers[input.questionId] = input.optionId;

  // Optimistic concurrency prevents simultaneous writes from silently overwriting
  // one another. The client can reload the attempt and retry after a 409.
  const updated = await prisma.assessmentAttempt.updateMany({
    where: {
      id: attempt.id,
      status: AttemptStatus.IN_PROGRESS,
      updatedAt: attempt.updatedAt,
      accessTokenHash: hashAccessToken(input.token),
    },
    data: { answers: answers as Prisma.InputJsonValue },
  });

  if (updated.count !== 1) {
    throw new AttemptAccessError("پاسخ دیگری هم‌زمان ذخیره شده است؛ وضعیت آزمون را تازه‌سازی کنید.", 409, "ANSWER_WRITE_CONFLICT");
  }

  return { saved: true, answeredQuestions: Object.keys(answers).length };
}

export async function completeGuestAttempt(input: { attemptId: string; token: string }) {
  const attempt = await findGuestAttempt(input.attemptId, input.token);
  ensureAttemptIsInProgress(attempt.status);

  const questions = attempt.version.questions;
  if (questions.length === 0) {
    throw new AttemptAccessError("این نسخه آزمون هنوز سؤالی ندارد.", 409, "ASSESSMENT_NOT_CONFIGURED");
  }

  if (questions.some((question) => !question.dimension)) {
    throw new AttemptAccessError("نگاشت علمی سؤال‌ها به ابعاد کامل نشده است.", 409, "SCORING_CONFIGURATION_INCOMPLETE");
  }

  const answerMap = readAnswerMap(attempt.answers);
  const missingQuestionIds = questions
    .filter((question) => !answerMap[question.id])
    .map((question) => question.id);

  if (missingQuestionIds.length > 0) {
    throw new AttemptAccessError(
      `هنوز به ${missingQuestionIds.length} سؤال پاسخ داده نشده است.`,
      422,
      "ANSWERS_INCOMPLETE",
    );
  }

  const { scoreAssessment } = await import("@/lib/assessment/scoring");
  const result = scoreAssessment(
    questions.map((question) => ({
      id: question.id,
      dimensionKey: question.dimension!.key,
      weight: question.weight,
      reverseScore: question.reverseScore,
      options: question.options.map((option) => ({ id: option.id, score: option.score })),
    })),
    Object.entries(answerMap).map(([questionId, optionId]) => ({ questionId, optionId })),
  );

  const completedAt = new Date();
  const updated = await prisma.assessmentAttempt.updateMany({
    where: {
      id: attempt.id,
      status: AttemptStatus.IN_PROGRESS,
      updatedAt: attempt.updatedAt,
      accessTokenHash: hashAccessToken(input.token),
    },
    data: {
      status: AttemptStatus.COMPLETED,
      rawScores: result as unknown as Prisma.InputJsonValue,
      completedAt,
          },
  });

  if (updated.count !== 1) {
    throw new AttemptAccessError("این آزمون هم‌زمان از مسیر دیگری نهایی شده است.", 409, "ATTEMPT_COMPLETION_CONFLICT");
  }

  return { ...result, completedAt: completedAt.toISOString() };
}
