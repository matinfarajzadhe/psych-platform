import { NextResponse } from "next/server";
import { AdminAccessError } from "@/lib/auth/admin";
import { AuthFlowError } from "@/lib/auth/otp";

export function adminErrorResponse(error: unknown) {
  if (error instanceof AdminAccessError || error instanceof AuthFlowError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  console.error("Admin API error:", error);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "در پردازش درخواست مدیریتی خطایی رخ داد." } },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
