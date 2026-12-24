import { getCurrentUser, AdminAccessError } from "@/lib/auth/admin";

export async function requireScientificReviewer() {
  const user = await getCurrentUser();
  if (!user) {
    throw new AdminAccessError("برای ثبت بازبینی ابتدا وارد شوید.", 401, "AUTHENTICATION_REQUIRED");
  }
  if (user.role !== "SCIENTIFIC_REVIEWER" && user.role !== "SUPER_ADMIN") {
    throw new AdminAccessError("فقط بازبین علمی مجاز به ثبت تصمیم بازبینی است.", 403, "SCIENTIFIC_REVIEWER_REQUIRED");
  }
  return user;
}

export async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    throw new AdminAccessError("برای این عملیات ابتدا وارد شوید.", 401, "AUTHENTICATION_REQUIRED");
  }
  if (user.role !== "SUPER_ADMIN") {
    throw new AdminAccessError("فقط مدیر ارشد مجاز به انتشار نسخه آزمون است.", 403, "SUPER_ADMIN_REQUIRED");
  }
  return user;
}
