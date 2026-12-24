import { describe, expect, it } from "vitest";
import type { ScientificVersion } from "./review";
import { getScientificProfileBlockers, scientificSnapshotHash } from "./review";

function makeVersion(overrides: Partial<ScientificVersion> = {}): ScientificVersion {
  const dimension = {
    id: "dimension-1",
    versionId: "version-1",
    key: "openness",
    title: "گشودگی",
    description: "سنجش گشودگی به تجربه",
  };
  const question = {
    id: "question-1",
    versionId: "version-1",
    dimensionId: dimension.id,
    dimension,
    prompt: "از تجربه‌های تازه استقبال می‌کنم.",
    sortOrder: 1,
    reverseScore: false,
    weight: 1,
    options: [
      { id: "option-1", questionId: "question-1", label: "کم", score: 1, sortOrder: 1 },
      { id: "option-2", questionId: "question-1", label: "زیاد", score: 5, sortOrder: 2 },
    ],
  };
  const scientificProfile = {
    id: "profile-1",
    versionId: "version-1",
    instrumentName: "ابزار نمونه",
    authors: "پژوهشگر نمونه",
    sourceTitle: "مقاله اعتبارسنجی ابزار نمونه",
    publicationYear: 2022,
    sourceUrl: "https://example.org/study",
    theoryModel: "مدل نظری این ابزار با جزئیات کافی و مستند توضیح داده شده است.",
    purpose: "هدف این ابزار سنجش یک سازه روان‌شناختی مشخص در پژوهش و خودشناسی است.",
    targetPopulation: "بزرگسالان فارسی‌زبان در جامعه عمومی",
    minAge: 18,
    maxAge: 80,
    translationVersion: "ترجمه فارسی نسخه اول",
    itemCount: 1,
    constructDefinitions: ["گشودگی: تمایل به پذیرش تجربه‌های جدید"],
    validityEvidence: "شواهد روایی سازه و همگرا در نمونه پژوهشی گزارش شده است.",
    reliabilityEvidence: "ضریب آلفا و بازآزمایی در مطالعه اعتبارسنجی گزارش شده است.",
    persianValidationStatus: "AVAILABLE",
    persianValidationEvidence: "نسخه فارسی در نمونه مستقل بررسی و اعتبارسنجی شده است.",
    scoringMethod: "گزینه‌ها از یک تا پنج نمره می‌گیرند و میانگین محاسبه می‌شود.",
    interpretationMethod: "نمره بالاتر نشان‌دهنده سطح بالاتر سازه در چارچوب ابزار است.",
    limitations: "این ابزار برای تشخیص بالینی طراحی نشده و محدودیت‌های نمونه‌گیری دارد.",
    references: ["مقاله اعتبارسنجی ابزار نمونه، ۲۰۲۲"],
    rightsStatus: "PERMITTED",
    rightsHolder: "ناشر نمونه",
    licenseName: "مجوز استفاده پژوهشی",
    licenseUrl: "https://example.org/license",
    licenseNotes: "استفاده از نسخه فارسی با مجوز مکتوب ناشر مجاز است.",
    updatedByUserId: "admin-1",
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: new Date("2025-01-01T00:00:00.000Z"),
  };

  return {
    id: "version-1",
    assessmentId: "assessment-1",
    version: 1,
    estimatedMins: 5,
    isPublished: false,
    scientificNote: null,
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    dimensions: [dimension],
    questions: [question],
    scientificProfile,
    ...overrides,
  } as unknown as ScientificVersion;
}

describe("scientific review validation", () => {
  it("accepts a structurally complete profile with documented rights and Persian validation", () => {
    expect(getScientificProfileBlockers(makeVersion())).toEqual([]);
  });

  it("blocks publication when the instrument is not licensed for use", () => {
    const version = makeVersion({
      scientificProfile: {
        ...makeVersion().scientificProfile!,
        rightsStatus: "UNKNOWN",
      } as ScientificVersion["scientificProfile"],
    });
    expect(getScientificProfileBlockers(version)).toContain(
      "وضعیت حقوق نشر/مجوز استفاده مجاز نیست یا هنوز مشخص نشده است.",
    );
  });

  it("blocks a mismatch between the documented item count and actual questions", () => {
    const version = makeVersion({
      scientificProfile: {
        ...makeVersion().scientificProfile!,
        itemCount: 40,
      } as ScientificVersion["scientificProfile"],
    });
    expect(getScientificProfileBlockers(version)).toContain(
      "تعداد سؤال‌های پرونده علمی با تعداد سؤال‌های نسخه آزمون تطابق ندارد.",
    );
  });

  it("changes the scientific snapshot hash when a question changes", () => {
    const original = makeVersion();
    const changed = makeVersion({
      questions: [{
        ...original.questions[0],
        prompt: "از تغییر و تجربه تازه استقبال می‌کنم.",
      }],
    });
    expect(scientificSnapshotHash(original)).toHaveLength(64);
    expect(scientificSnapshotHash(changed)).not.toBe(scientificSnapshotHash(original));
  });
});
