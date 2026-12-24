import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME } from "@/lib/auth/cookies";
import { getSessionByToken } from "@/lib/auth/otp";

export class AdminAccessError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "AdminAccessError";
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value || "";
  const result = await getSessionByToken(token);
  return result?.user ?? null;
}

export async function requireAdminUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new AdminAccessError("برای دسترسی به پنل مدیریت ابتدا وارد شوید.", 401, "AUTHENTICATION_REQUIRED");
  }
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    throw new AdminAccessError("شما مجوز دسترسی به پنل مدیریت را ندارید.", 403, "ADMIN_ACCESS_REQUIRED");
  }
  return user;
}
