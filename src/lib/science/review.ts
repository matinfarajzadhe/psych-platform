import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const scientificVersionInclude = {
  scientificProfile: true,
  dimensions: { orderBy: { key: "asc" } },
  questions: {
    orderBy: { sortOrder: "asc" },
    include: {
      dimension: true,
      options: { orderBy: { sortOrder: "asc" } },
    },
  },
} satisfies Prisma.AssessmentVersionInclude;

export type ScientificVersion = Prisma.AssessmentVersionGetPayload<{
  include: typeof scientificVersionInclude;
}>;

export async function getScientificVersion(versionId: string): Promise<ScientificVersion | null> {
  return prisma.assessmentVersion.findUnique({
    where: { id: versionId },
    include: scientificVersionInclude,
  });
}

function jsonArray(value: Prisma.JsonValue): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function getScientificProfileBlockers(version: ScientificVersion): string[] {
  const profile = version.scientificProfile;
  const blockers: string[] = [];

  if (!profile) return ["پرونده علمی این نسخه هنوز ثبت نشده است."];

  if (!profile.instrumentName.trim()) blockers.push("نام ابزار/آزمون ثبت نشده است.");
  if (!profile.authors.trim()) blockers.push("پدیدآورندگان ابزار مشخص نشده‌اند.");
  if (!profile.sourceTitle?.trim()) blockers.push("عنوان منبع اصلی ابزار ثبت نشده است.");
  if (!profile.publicationYear) blockers.push("سال انتشار منبع اصلی مشخص نشده است.");
  if (!profile.theoryModel.trim()) blockers.push("مدل نظری ابزار توضیح داده نشده است.");
  if (!profile.purpose.trim()) blockers.push("هدف و کاربرد مجاز ابزار مشخص نشده است.");
  if (!profile.targetPopulation.trim()) blockers.push("جامعه هدف ابزار مشخص نشده است.");
  if (!profile.translationVersion.trim()) blockers.push("نسخه و وضعیت ترجمه فارسی مشخص نشده است.");
  if (!profile.validityEvidence.trim() || profile.validityEvidence.length < 20) blockers.push("شواهد روایی کافی ثبت نشده است.");
  if (!profile.reliabilityEvidence.trim() || profile.reliabilityEvidence.length < 20) blockers.push("شواهد پایایی کافی ثبت نشده است.");
  if (profile.persianValidationStatus !== "AVAILABLE") blockers.push("اعتبارسنجی نسخه فارسی تأیید نشده است.");
  if (!profile.persianValidationEvidence?.trim() || profile.persianValidationEvidence.length < 20) blockers.push("شواهد اعتبارسنجی فارسی ثبت نشده است.");
  if (!profile.scoringMethod.trim() || profile.scoringMethod.length < 20) blockers.push("روش نمره‌گذاری مستند نشده است.");
  if (!profile.interpretationMethod.trim() || profile.interpretationMethod.length < 20) blockers.push("روش تفسیر نمره‌ها مستند نشده است.");
  if (!profile.limitations.trim() || profile.limitations.length < 20) blockers.push("محدودیت‌های ابزار ثبت نشده است.");
  if (jsonArray(profile.constructDefinitions).length === 0) blockers.push("تعریف سازه‌ها/ابعاد ثبت نشده است.");
  if (jsonArray(profile.references).length === 0) blockers.push("منابع و مراجع علمی ثبت نشده‌اند.");
  if (profile.rightsStatus !== "PERMITTED") blockers.push("وضعیت حقوق نشر/مجوز استفاده مجاز نیست یا هنوز مشخص نشده است.");
  if (!profile.licenseName?.trim()) blockers.push("نام مجوز یا مبنای حقوقی استفاده ثبت نشده است.");
  if (!profile.licenseNotes?.trim() || profile.licenseNotes.length < 10) blockers.push("توضیح مستند درباره دامنه مجاز استفاده ثبت نشده است.");
  if (profile.minAge !== null && profile.minAge < 0) blockers.push("حداقل سن معتبر نیست.");
  if (profile.maxAge !== null && profile.maxAge < 0) blockers.push("حداکثر سن معتبر نیست.");
  if (profile.minAge !== null && profile.maxAge !== null && profile.minAge > profile.maxAge) blockers.push("بازه سنی ابزار ناسازگار است.");

  if (profile.itemCount !== version.questions.length) {
    blockers.push("تعداد سؤال‌های پرونده علمی با تعداد سؤال‌های نسخه آزمون تطابق ندارد.");
  }
  if (version.questions.length === 0) blockers.push("این نسخه هنوز سؤال ندارد.");
  if (version.dimensions.length === 0) blockers.push("این نسخه هنوز بُعد/سازه تعریف‌شده ندارد.");

  const questionCountByDimension = new Map<string, number>();
  const scaleByDimension = new Map<string, { min: number; max: number }>();

  for (const question of version.questions) {
    if (!question.dimensionId || !question.dimension || question.dimension.versionId !== version.id) {
      blockers.push(`سؤال «${question.prompt.slice(0, 40)}» به بُعد معتبر همین نسخه متصل نیست.`);
      continue;
    }

    questionCountByDimension.set(
      question.dimensionId,
      (questionCountByDimension.get(question.dimensionId) ?? 0) + 1,
    );

    if (question.options.length < 2) {
      blockers.push(`سؤال «${question.prompt.slice(0, 40)}» کمتر از دو گزینه دارد.`);
      continue;
    }

    const scores = question.options.map((option) => option.score);
    if (scores.some((score) => !Number.isFinite(score))) {
      blockers.push(`امتیاز گزینه‌های سؤال «${question.prompt.slice(0, 40)}» معتبر نیست.`);
      continue;
    }

    const min = Math.min(...scores);
    const max = Math.max(...scores);
    const knownScale = scaleByDimension.get(question.dimension.key);
    if (knownScale && (knownScale.min !== min || knownScale.max !== max)) {
      blockers.push(`دامنه امتیاز گزینه‌ها در بُعد «${question.dimension.title}» یکسان نیست.`);
    } else {
      scaleByDimension.set(question.dimension.key, { min, max });
    }
  }

  for (const dimension of version.dimensions) {
    if (!questionCountByDimension.has(dimension.id)) {
      blockers.push(`بُعد «${dimension.title}» به هیچ سؤالی متصل نیست.`);
    }
  }

  return [...new Set(blockers)];
}

export function scientificSnapshotHash(version: ScientificVersion): string {
  const profile = version.scientificProfile;
  if (!profile) return "";

  const snapshot = {
    version: {
      id: version.id,
      version: version.version,
      estimatedMins: version.estimatedMins,
      dimensions: version.dimensions.map((dimension) => ({
        id: dimension.id,
        key: dimension.key,
        title: dimension.title,
        description: dimension.description,
      })),
      questions: version.questions.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        sortOrder: question.sortOrder,
        dimensionId: question.dimensionId,
        reverseScore: question.reverseScore,
        weight: question.weight,
        options: question.options.map((option) => ({
          id: option.id,
          label: option.label,
          score: option.score,
          sortOrder: option.sortOrder,
        })),
      })),
    },
    profile: {
      instrumentName: profile.instrumentName,
      authors: profile.authors,
      sourceTitle: profile.sourceTitle,
      publicationYear: profile.publicationYear,
      sourceUrl: profile.sourceUrl,
      theoryModel: profile.theoryModel,
      purpose: profile.purpose,
      targetPopulation: profile.targetPopulation,
      minAge: profile.minAge,
      maxAge: profile.maxAge,
      translationVersion: profile.translationVersion,
      itemCount: profile.itemCount,
      constructDefinitions: profile.constructDefinitions,
      validityEvidence: profile.validityEvidence,
      reliabilityEvidence: profile.reliabilityEvidence,
      persianValidationStatus: profile.persianValidationStatus,
      persianValidationEvidence: profile.persianValidationEvidence,
      scoringMethod: profile.scoringMethod,
      interpretationMethod: profile.interpretationMethod,
      limitations: profile.limitations,
      references: profile.references,
      rightsStatus: profile.rightsStatus,
      rightsHolder: profile.rightsHolder,
      licenseName: profile.licenseName,
      licenseUrl: profile.licenseUrl,
      licenseNotes: profile.licenseNotes,
    },
  };

  return createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
}
