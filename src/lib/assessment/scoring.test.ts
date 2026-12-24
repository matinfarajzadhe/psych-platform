import { describe, expect, it } from "vitest";
import { scoreAssessment, ScoringInputError, type ScoringQuestion } from "./scoring";

const questions: ScoringQuestion[] = [
  {
    id: "q1", dimensionKey: "openness", options: [
      { id: "q1-low", score: 1 }, { id: "q1-high", score: 5 },
    ],
  },
  {
    id: "q2", dimensionKey: "openness", reverseScore: true, weight: 2, options: [
      { id: "q2-low", score: 1 }, { id: "q2-high", score: 5 },
    ],
  },
  {
    id: "q3", dimensionKey: "stress", options: [
      { id: "q3-low", score: 0 }, { id: "q3-high", score: 4 },
    ],
  },
];

describe("scoreAssessment", () => {
  it("calculates weighted dimension scores and reverse-scored items", () => {
    const result = scoreAssessment(questions, [
      { questionId: "q1", optionId: "q1-high" },
      { questionId: "q2", optionId: "q2-high" },
      { questionId: "q3", optionId: "q3-low" },
    ]);

    expect(result.isComplete).toBe(true);
    expect(result.answeredQuestions).toBe(3);
    expect(result.dimensions).toEqual([
      { dimensionKey: "openness", rawWeightedMean: 2.3333, normalizedPercent: 33.33, answeredQuestions: 2 },
      { dimensionKey: "stress", rawWeightedMean: 0, normalizedPercent: 0, answeredQuestions: 1 },
    ]);
  });

  it("allows incomplete responses but marks the result incomplete", () => {
    const result = scoreAssessment(questions, [{ questionId: "q1", optionId: "q1-low" }]);
    expect(result.isComplete).toBe(false);
    expect(result.answeredQuestions).toBe(1);
    expect(result.totalQuestions).toBe(3);
  });

  it("rejects duplicate answers", () => {
    expect(() => scoreAssessment(questions, [
      { questionId: "q1", optionId: "q1-low" },
      { questionId: "q1", optionId: "q1-high" },
    ])).toThrow(ScoringInputError);
  });

  it("rejects options that do not belong to the question", () => {
    expect(() => scoreAssessment(questions, [
      { questionId: "q1", optionId: "q2-low" },
    ])).toThrow(/does not belong/);
  });

  it("rejects incompatible score ranges within one dimension", () => {
    const mixedScale = [...questions, {
      id: "q4", dimensionKey: "openness", options: [
        { id: "q4-low", score: 0 }, { id: "q4-high", score: 4 },
      ],
    }];
    expect(() => scoreAssessment(mixedScale, [])).toThrow(/incompatible item score ranges/);
  });

  it("rejects unknown questions", () => {
    expect(() => scoreAssessment(questions, [
      { questionId: "missing", optionId: "q1-low" },
    ])).toThrow(/Unknown question/);
  });
});
