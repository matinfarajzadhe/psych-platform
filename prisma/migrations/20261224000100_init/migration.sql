-- Initial schema for the Persian psychology assessment platform.
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN', 'SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'SCIENTIFIC_REVIEWER');
CREATE TYPE "AssessmentStatus" AS ENUM ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "mobile" TEXT NOT NULL,
  "email" TEXT,
  "displayName" TEXT,
  "role" "UserRole" NOT NULL DEFAULT 'USER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AssessmentCategory" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AssessmentCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Assessment" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "subtitle" TEXT,
  "description" TEXT NOT NULL,
  "status" "AssessmentStatus" NOT NULL DEFAULT 'DRAFT',
  "categoryId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Assessment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AssessmentVersion" (
  "id" TEXT NOT NULL,
  "assessmentId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "estimatedMins" INTEGER NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "scientificNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AssessmentVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Dimension" (
  "id" TEXT NOT NULL,
  "versionId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  CONSTRAINT "Dimension_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Question" (
  "id" TEXT NOT NULL,
  "versionId" TEXT NOT NULL,
  "dimensionId" TEXT,
  "prompt" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "reverseScore" BOOLEAN NOT NULL DEFAULT false,
  "weight" DOUBLE PRECISION NOT NULL DEFAULT 1,
  CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AnswerOption" (
  "id" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "score" DOUBLE PRECISION NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AnswerOption_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AssessmentAttempt" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "versionId" TEXT NOT NULL,
  "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
  "answers" JSONB,
  "rawScores" JSONB,
  "accessTokenHash" TEXT,
  "consentAcceptedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "AssessmentAttempt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Order" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'IRR',
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "provider" TEXT,
  "providerRef" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "paidAt" TIMESTAMP(3),
  CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_mobile_key" ON "User"("mobile");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "AssessmentCategory_slug_key" ON "AssessmentCategory"("slug");
CREATE UNIQUE INDEX "Assessment_slug_key" ON "Assessment"("slug");
CREATE UNIQUE INDEX "AssessmentVersion_assessmentId_version_key" ON "AssessmentVersion"("assessmentId", "version");
CREATE INDEX "AssessmentVersion_assessmentId_isPublished_version_idx" ON "AssessmentVersion"("assessmentId", "isPublished", "version");
CREATE UNIQUE INDEX "Dimension_versionId_key_key" ON "Dimension"("versionId", "key");
CREATE INDEX "Question_versionId_sortOrder_idx" ON "Question"("versionId", "sortOrder");
CREATE INDEX "AnswerOption_questionId_sortOrder_idx" ON "AnswerOption"("questionId", "sortOrder");
CREATE UNIQUE INDEX "AssessmentAttempt_accessTokenHash_key" ON "AssessmentAttempt"("accessTokenHash");
CREATE INDEX "AssessmentAttempt_versionId_status_idx" ON "AssessmentAttempt"("versionId", "status");
CREATE INDEX "AssessmentAttempt_userId_startedAt_idx" ON "AssessmentAttempt"("userId", "startedAt");
CREATE INDEX "AssessmentAttempt_expiresAt_idx" ON "AssessmentAttempt"("expiresAt");
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "AssessmentCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AssessmentVersion" ADD CONSTRAINT "AssessmentVersion_assessmentId_fkey"
  FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Dimension" ADD CONSTRAINT "Dimension_versionId_fkey"
  FOREIGN KEY ("versionId") REFERENCES "AssessmentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Question" ADD CONSTRAINT "Question_versionId_fkey"
  FOREIGN KEY ("versionId") REFERENCES "AssessmentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Question" ADD CONSTRAINT "Question_dimensionId_fkey"
  FOREIGN KEY ("dimensionId") REFERENCES "Dimension"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AnswerOption" ADD CONSTRAINT "AnswerOption_questionId_fkey"
  FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_versionId_fkey"
  FOREIGN KEY ("versionId") REFERENCES "AssessmentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TYPE "OtpDeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

CREATE TABLE "OtpChallenge" (
  "id" TEXT NOT NULL,
  "mobile" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  "requestIpHash" TEXT,
  "deliveryStatus" "OtpDeliveryStatus" NOT NULL DEFAULT 'PENDING',
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OtpChallenge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuthSession" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "lastSeenAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");
CREATE INDEX "OtpChallenge_mobile_createdAt_idx" ON "OtpChallenge"("mobile", "createdAt");
CREATE INDEX "OtpChallenge_requestIpHash_createdAt_idx" ON "OtpChallenge"("requestIpHash", "createdAt");
CREATE INDEX "OtpChallenge_expiresAt_consumedAt_idx" ON "OtpChallenge"("expiresAt", "consumedAt");
CREATE INDEX "AuthSession_userId_expiresAt_idx" ON "AuthSession"("userId", "expiresAt");
CREATE INDEX "AuthSession_expiresAt_revokedAt_idx" ON "AuthSession"("expiresAt", "revokedAt");

ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "actorUserId" TEXT,
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuditLog_actorUserId_createdAt_idx" ON "AuditLog"("actorUserId", "createdAt");
CREATE INDEX "AuditLog_entity_entityId_createdAt_idx" ON "AuditLog"("entity", "entityId", "createdAt");

ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey"
  FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TYPE "ScientificReviewDecision" AS ENUM ('APPROVED', 'REJECTED', 'REVISION_REQUIRED');
CREATE TYPE "RightsStatus" AS ENUM ('UNKNOWN', 'PERMITTED', 'PROHIBITED');
CREATE TYPE "PersianValidationStatus" AS ENUM ('NOT_ASSESSED', 'AVAILABLE', 'UNAVAILABLE');

CREATE TABLE "AssessmentScientificProfile" (
  "id" TEXT NOT NULL,
  "versionId" TEXT NOT NULL,
  "instrumentName" TEXT NOT NULL,
  "authors" TEXT NOT NULL,
  "sourceTitle" TEXT,
  "publicationYear" INTEGER,
  "sourceUrl" TEXT,
  "theoryModel" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "targetPopulation" TEXT NOT NULL,
  "minAge" INTEGER,
  "maxAge" INTEGER,
  "translationVersion" TEXT NOT NULL,
  "itemCount" INTEGER NOT NULL,
  "constructDefinitions" JSONB NOT NULL,
  "validityEvidence" TEXT NOT NULL,
  "reliabilityEvidence" TEXT NOT NULL,
  "persianValidationStatus" "PersianValidationStatus" NOT NULL DEFAULT 'NOT_ASSESSED',
  "persianValidationEvidence" TEXT,
  "scoringMethod" TEXT NOT NULL,
  "interpretationMethod" TEXT NOT NULL,
  "limitations" TEXT NOT NULL,
  "references" JSONB NOT NULL,
  "rightsStatus" "RightsStatus" NOT NULL DEFAULT 'UNKNOWN',
  "rightsHolder" TEXT,
  "licenseName" TEXT,
  "licenseUrl" TEXT,
  "licenseNotes" TEXT,
  "updatedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AssessmentScientificProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ScientificReview" (
  "id" TEXT NOT NULL,
  "versionId" TEXT NOT NULL,
  "reviewerUserId" TEXT NOT NULL,
  "decision" "ScientificReviewDecision" NOT NULL,
  "notes" TEXT,
  "profileSnapshotHash" TEXT NOT NULL,
  "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ScientificReview_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AssessmentScientificProfile_versionId_key" ON "AssessmentScientificProfile"("versionId");
CREATE INDEX "ScientificReview_versionId_reviewedAt_idx" ON "ScientificReview"("versionId", "reviewedAt");
CREATE INDEX "ScientificReview_reviewerUserId_reviewedAt_idx" ON "ScientificReview"("reviewerUserId", "reviewedAt");

ALTER TABLE "AssessmentScientificProfile" ADD CONSTRAINT "AssessmentScientificProfile_versionId_fkey"
  FOREIGN KEY ("versionId") REFERENCES "AssessmentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AssessmentScientificProfile" ADD CONSTRAINT "AssessmentScientificProfile_updatedByUserId_fkey"
  FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ScientificReview" ADD CONSTRAINT "ScientificReview_versionId_fkey"
  FOREIGN KEY ("versionId") REFERENCES "AssessmentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ScientificReview" ADD CONSTRAINT "ScientificReview_reviewerUserId_fkey"
  FOREIGN KEY ("reviewerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
