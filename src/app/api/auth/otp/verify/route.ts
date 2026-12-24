import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth/cookies";
import { AuthFlowError, verifyOtp } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

const verifySchema = z.object({
  mobile: z.string().min(10).max(16),
  challengeId: z.string().min(12).max(128),
  code: z.string().regex(/^\d{6}$/),
}).strict();

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REQUEST", message: "اطلاعات کد تأیید معتبر نیست." } },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const result = await verifyOtp(parsed.data);
    const response = NextResponse.json({
      user: result.user,
      expiresAt: result.expiresAt.toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });

    return attachSessionCookie(response, result.token);
  } catch (error) {
    if (error instanceof AuthFlowError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    console.error("OTP verification error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "تأیید کد انجام نشد." } },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
