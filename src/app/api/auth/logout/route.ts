import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, clearSessionCookie } from "@/lib/auth/cookies";
import { revokeSession } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value || "";
  await revokeSession(token);
  return clearSessionCookie(NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } }));
}
