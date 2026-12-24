import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/admin";
import { ScientificProfileForm } from "@/components/admin/ScientificProfileForm";

export const dynamic = "force-dynamic";

function jsonLines(value: Prisma.JsonValue | null | undefined): string {
  if (!Array.isArray(value)) return "";
  return value.filter((item): item is string => typeof item === "string").join("\n");
}

export default async function ScientificProfilePage({
  params,
}: {
  params: Promise<{ assessmentId: string; versionId: string }>;
}) {
  const { assessmentId, versionId } = await params;
  const [version, user] = await Promise.all([
    prisma.assessmentVersion.findFirst({
      where: { id: versionId, assessmentId },
      include: {
        assessment: { select: { id: true, title: true, slug: true } },
        scientificProfile: true,
      },
    }),
    getCurrentUser(),
  ]);

  if (!version) notFound();
  const profile = version.scientificProfile;

  const initialProfile = {
    instrumentName: profile?.instrumentName ?? "",
    authors: profile?.authors ?? "",
    sourceTitle: profile?.sourceTitle ?? "",
    publicationYear: profile?.publicationYear?.toString() ?? "",
    sourceUrl: profile?.sourceUrl ?? "",
    theoryModel: profile?.theoryModel ?? "",
    purpose: profile?.purpose ?? "",
    targetPopulation: profile?.targetPopulation ?? "",
    minAge: profile?.minAge?.toString() ?? "",
    maxAge: profile?.maxAge?.toString() ?? "",
    translationVersion: profile?.translationVersion ?? "",
    itemCount: profile?.itemCount?.toString() ?? "",
    constructDefinitions: jsonLines(profile?.constructDefinitions),
    validityEvidence: profile?.validityEvidence ?? "",
    reliabilityEvidence: profile?.reliabilityEvidence ?? "",
    persianValidationStatus: profile?.persianValidationStatus ?? "NOT_ASSESSED" as const,
    persianValidationEvidence: profile?.persianValidationEvidence ?? "",
    scoringMethod: profile?.scoringMethod ?? "",
    interpretationMethod: profile?.interpretationMethod ?? "",
    limitations: profile?.limitations ?? "",
    references: jsonLines(profile?.references),
    rightsStatus: profile?.rightsStatus ?? "UNKNOWN" as const,
    rightsHolder: profile?.rightsHolder ?? "",
    licenseName: profile?.licenseName ?? "",
    licenseUrl: profile?.licenseUrl ?? "",
    licenseNotes: profile?.licenseNotes ?? "",
  };

  return <section>
    <Link href="/admin/assessments" className="text-xs font-bold text-[#668675]">بازگشت به فهرست آزمون‌ها</Link>
    <p className="eyebrow mt-6">مستندات و کنترل انتشار</p>
    <h1 className="mt-2 text-3xl font-extrabold">پرونده علمی آزمون</h1>
    <p className="mt-3 text-sm text-[#7d8983]">{version.assessment.title} · نسخه {version.version}</p>
    <div className="mt-8">
      <ScientificProfileForm
        assessmentId={assessmentId}
        versionId={versionId}
        initialProfile={initialProfile}
        isPublished={version.isPublished}
        isSuperAdmin={user?.role === "SUPER_ADMIN"}
      />
    </div>
  </section>;
}
