import { getCurrentUser, AdminAccessError } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";
import { OrganizationMemberRole } from "@/generated/prisma/client";

export class OrganizationAccessError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) {
    super(message);
    this.name = "OrganizationAccessError";
  }
}

export async function requireOrganizationAccess(
  organizationId: string,
  allowedRoles?: OrganizationMemberRole[],
) {
  const user = await getCurrentUser();
  if (!user) throw new AdminAccessError("برای ادامه ابتدا وارد حساب شوید.", 401, "AUTHENTICATION_REQUIRED");

  if (user.role === "SUPER_ADMIN") {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, status: true },
    });
    if (!organization) throw new OrganizationAccessError("سازمان پیدا نشد.", 404, "ORGANIZATION_NOT_FOUND");
    return { user, membership: null, organization };
  }

  const membership = await prisma.organizationMembership.findFirst({
    where: {
      organizationId,
      userId: user.id,
      status: "ACTIVE",
      organization: { status: "ACTIVE" },
    },
    include: { organization: { select: { id: true, status: true } } },
  });

  if (!membership) {
    throw new OrganizationAccessError("عضویت فعال در این سازمان ندارید.", 403, "ORGANIZATION_ACCESS_REQUIRED");
  }
  if (allowedRoles && !allowedRoles.includes(membership.role)) {
    throw new OrganizationAccessError("نقش سازمانی شما اجازه انجام این عملیات را نمی‌دهد.", 403, "ORGANIZATION_ROLE_REQUIRED");
  }

  return { user, membership, organization: membership.organization };
}

export function organizationErrorResponse(error: unknown) {
  if (error instanceof OrganizationAccessError || error instanceof AdminAccessError) {
    return Response.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  console.error("Organization API error:", error);
  return Response.json(
    { error: { code: "INTERNAL_ERROR", message: "در پردازش درخواست سازمانی خطایی رخ داد." } },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
