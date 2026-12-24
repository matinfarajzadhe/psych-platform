import { NextResponse } from "next/server";
import { AttemptAccessError } from "@/lib/assessment/attempts";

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

export function readBearerToken(request: Request): string {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return "";
  return authorization.slice("Bearer ".length).trim();
}
