import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminErrorResponse } from "@/lib/auth/admin-response";
import { requireAdminUser } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdminUser();
    const [users, assessments, publishedAssessments, draftAssessments, attempts, activeAttempts, orders, pendingOrders] = await Promise.all([
      prisma.user.count(),
      prisma.assessment.count(),
      prisma.assessment.count({ where: { status: "PUBLISHED" } }),
      prisma.assessment.count({ where: { status: "DRAFT" } }),
      prisma.assessmentAttempt.count(),
      prisma.assessmentAttempt.count({ where: { status: "IN_PROGRESS" } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
    ]);

    return NextResponse.json({
      metrics: { users, assessments, publishedAssessments, draftAssessments, attempts, activeAttempts, orders, pendingOrders },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return adminErrorResponse(error);
  }
}
