import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AttemptAccessError } from "@/lib/assessment/attempts";

const ATTEMPT_COOKIE_PREFIX = "agah_attempt_";

export function attemptCookieName(attemptId: string): string {
  return `${ATTEMPT_COOKIE_PREFIX}${attemptId}`;
}

export async function readAttemptAccessToken(attemptId: string): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(attemptCookieName(attemptId))?.value ?? "";
}

export function attachAttemptAccessCookie(
  response: NextResponse,
  attemptId: string,
  token: string,
  expiresAt: Date,
): NextResponse {
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  response.cookies.set({
    name: attemptCookieName(attemptId),
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/api/attempts/${attemptId}`,
    expires: expiresAt,
    maxAge,
  });
  return response;
}

export function attemptErrorResponse(error: unknown) {
  if (error instanceof AttemptAccessError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  console.error("Assessment attempt API error:", error);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "در پردازش درخواست خطایی رخ داد." } },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
