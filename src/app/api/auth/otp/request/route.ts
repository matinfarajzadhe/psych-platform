import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthFlowError, getClientIp, requestOtp } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  mobile: z.string().min(10).max(16),
}).strict();

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REQUEST", message: "شماره موبایل را به‌درستی وارد کنید." } },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const result = await requestOtp({
      mobile: parsed.data.mobile,
      clientIp: getClientIp(request),
    });

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AuthFlowError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    console.error("OTP request error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "درخواست کد تأیید انجام نشد." } },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
