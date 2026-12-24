import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth/cookies";
import { getSessionByToken } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value || "";
  const result = await getSessionByToken(token);

  if (!result) {
    return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
  }

  return NextResponse.json(
    { user: result.user, expiresAt: result.session.expiresAt.toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
