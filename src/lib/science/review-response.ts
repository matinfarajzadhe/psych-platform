import { NextResponse } from "next/server";
import { AdminAccessError } from "@/lib/auth/admin";

export function scientificReviewErrorResponse(error: unknown) {
  if (error instanceof AdminAccessError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  console.error("Scientific review API error:", error);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "در پردازش بازبینی علمی خطایی رخ داد." } },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
