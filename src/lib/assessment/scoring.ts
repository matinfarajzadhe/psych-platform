/**
 * Deterministic generic scoring primitive.
 *
 * IMPORTANT: This is not a validated scoring key for any named psychological
 * instrument. Each published instrument must supply and review its own scoring
 * specification before production use.
 */
export type ScoringOption = {
  id: string;
  score: number;
};

export type ScoringQuestion = {
  id: string;
  dimensionKey: string;
  weight?: number;
  reverseScore?: boolean;
  options: ScoringOption[];
};

export type ScoringAnswer = {
  questionId: string;
  optionId: string;
};

export type DimensionScore = {
  dimensionKey: string;
  rawWeightedMean: number;
  normalizedPercent: number;
  answeredQuestions: number;
};

export type ScoringResult = {
  dimensions: DimensionScore[];
  answeredQuestions: number;
  totalQuestions: number;
  isComplete: boolean;
};

export class ScoringInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScoringInputError";
  }
}

/**
 * Scores one answer per question. Reverse scoring is calculated from that
 * question's own minimum and maximum option values:
 * reversed = min + max - selected.
 *
 * Dimension values are weighted means. Percent normalization maps the
 * observed scale range to 0..100. This generic method must not replace a
 * test-specific validated formula where one exists.
 */
export function scoreAssessment(
  questions: ScoringQuestion[],
  answers: ScoringAnswer[],
): ScoringResult {
  if (questions.length === 0) {
    throw new ScoringInputError("Assessment version has no questions.");
  }

  const questionById = new Map<string, ScoringQuestion>();
  const dimensionScales = new Map<string, { min: number; max: number }>();
  for (const question of questions) {
    if (questionById.has(question.id)) {
      throw new ScoringInputError(`Duplicate question id: ${question.id}`);
    }
    if (!question.dimensionKey.trim()) {
      throw new ScoringInputError(`Question ${question.id} has no dimension.`);
    }
    if (!Number.isFinite(question.weight ?? 1) || (question.weight ?? 1) <= 0) {
      throw new ScoringInputError(`Question ${question.id} has invalid weight.`);
    }
    if (question.options.length < 2) {
      throw new ScoringInputError(`Question ${question.id} must have at least two options.`);
    }
    const itemScores = question.options.map((option) => option.score);
    const itemMin = Math.min(...itemScores);
    const itemMax = Math.max(...itemScores);
    const knownScale = dimensionScales.get(question.dimensionKey);
    if (knownScale && (knownScale.min !== itemMin || knownScale.max !== itemMax)) {
      throw new ScoringInputError(
        `Dimension ${question.dimensionKey} mixes incompatible item score ranges.`,
      );
    }
    dimensionScales.set(question.dimensionKey, { min: itemMin, max: itemMax });

    const optionIds = new Set<string>();
    for (const option of question.options) {
      if (optionIds.has(option.id)) {
        throw new ScoringInputError(`Duplicate option ${option.id} in question ${question.id}.`);
      }
      if (!Number.isFinite(option.score)) {
        throw new ScoringInputError(`Option ${option.id} has a non-finite score.`);
      }
      optionIds.add(option.id);
    }
    questionById.set(question.id, question);
  }

  const answerByQuestion = new Map<string, string>();
  for (const answer of answers) {
    if (answerByQuestion.has(answer.questionId)) {
      throw new ScoringInputError(`Question ${answer.questionId} has multiple answers.`);
    }
    const question = questionById.get(answer.questionId);
    if (!question) {
      throw new ScoringInputError(`Unknown question: ${answer.questionId}`);
    }
    if (!question.options.some((option) => option.id === answer.optionId)) {
      throw new ScoringInputError(`Option ${answer.optionId} does not belong to question ${answer.questionId}.`);
    }
    answerByQuestion.set(answer.questionId, answer.optionId);
  }

  const buckets = new Map<string, { weightedTotal: number; totalWeight: number; min: number; max: number; count: number }>();

  for (const question of questions) {
    const optionId = answerByQuestion.get(question.id);
    if (!optionId) continue;

    const selected = question.options.find((option) => option.id === optionId)!;
    const scores = question.options.map((option) => option.score);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    const value = question.reverseScore ? min + max - selected.score : selected.score;
    const weight = question.weight ?? 1;

    const bucket = buckets.get(question.dimensionKey) ?? {
      weightedTotal: 0, totalWeight: 0, min: Number.POSITIVE_INFINITY,
      max: Number.NEGATIVE_INFINITY, count: 0,
    };
    bucket.weightedTotal += value * weight;
    bucket.totalWeight += weight;
    bucket.min = Math.min(bucket.min, min);
    bucket.max = Math.max(bucket.max, max);
    bucket.count += 1;
    buckets.set(question.dimensionKey, bucket);
  }

  const dimensions = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dimensionKey, bucket]) => {
      const rawWeightedMean = bucket.weightedTotal / bucket.totalWeight;
      const range = bucket.max - bucket.min;
      const normalizedPercent = range === 0 ? 0 : ((rawWeightedMean - bucket.min) / range) * 100;
      return {
        dimensionKey,
        rawWeightedMean: Number(rawWeightedMean.toFixed(4)),
        normalizedPercent: Number(normalizedPercent.toFixed(2)),
        answeredQuestions: bucket.count,
      };
    });

  return {
    dimensions,
    answeredQuestions: answerByQuestion.size,
    totalQuestions: questions.length,
    isComplete: answerByQuestion.size === questions.length,
  };
}
