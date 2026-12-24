import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganizationAccess, organizationErrorResponse } from "@/lib/auth/organization";

export const dynamic = "force-dynamic";

const statusSchema = z.object({ status: z.enum(["ACTIVE", "CLOSED"]) }).strict();

export async function PATCH(request: Request, context: { params: Promise<{ organizationId: string; assignmentId: string }> }) {
  try {
    const { organizationId, assignmentId } = await context.params;
    const access = await requireOrganizationAccess(organizationId, ["OWNER", "ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_STATUS", message: "وضعیت درخواستی معتبر نیست." } }, { status: 400 });

    const assignment = await prisma.assessmentAssignment.findFirst({
      where: { id: assignmentId, organizationId },
      select: { id: true, status: true, opensAt: true, closesAt: true, version: { select: { isPublished: true, assessment: { select: { status: true } } } } },
    });
    if (!assignment) return NextResponse.json({ error: { code: "ASSIGNMENT_NOT_FOUND", message: "تکلیف ارزیابی پیدا نشد." } }, { status: 404 });
    if (assignment.status === "CLOSED") return NextResponse.json({ error: { code: "ASSIGNMENT_CLOSED", message: "تکلیف بسته‌شده قابل فعال‌سازی مجدد نیست." } }, { status: 409 });

    if (parsed.data.status === "ACTIVE" && (!assignment.version.isPublished || assignment.version.assessment.status !== "PUBLISHED")) {
      return NextResponse.json({ error: { code: "ASSESSMENT_NOT_PUBLISHED", message: "نسخه آزمون دیگر منتشرشده نیست و امکان فعال‌سازی تکلیف وجود ندارد." } }, { status: 409 });
    }

    const updated = await prisma.$transaction(async tx => {
      const result = await tx.assessmentAssignment.update({
        where: { id: assignmentId },
        data: { status: parsed.data.status },
      });
      await tx.auditLog.create({
        data: { actorUserId: access.user.id, action: parsed.data.status === "ACTIVE" ? "ACTIVATE_ASSESSMENT_ASSIGNMENT" : "CLOSE_ASSESSMENT_ASSIGNMENT", entity: "ASSESSMENT_ASSIGNMENT", entityId: assignmentId, metadata: { organizationId } },
      });
      return result;
    });
    return NextResponse.json({ assignment: updated }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return organizationErrorResponse(error);
  }
}
