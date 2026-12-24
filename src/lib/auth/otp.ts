import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { OtpDeliveryStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_PER_MOBILE_HOUR = 5;
const OTP_MAX_PER_IP_HOUR = 25;
const OTP_MAX_ATTEMPTS = 5;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export class AuthFlowError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "AuthFlowError";
  }
}

function getSecret(name: "AUTH_SECRET" | "OTP_SECRET"): string {
  const value = process.env[name];
  const looksLikePlaceholder = !value || value.length < 32 || /^(replace-with|change-this|your-)/i.test(value);
  if (!looksLikePlaceholder) return value;
  if (process.env.NODE_ENV === "development") {
    return name === "AUTH_SECRET"
      ? "local-development-auth-secret-change-this-before-production"
      : "local-development-otp-secret-change-this-before-production";
  }
  throw new AuthFlowError("تنظیمات امنیتی سرور کامل نیست.", 503, "AUTH_CONFIGURATION_ERROR");
}

export function normalizeIranianMobile(input: string): string {
  const compact = input.replace(/[\s()-]/g, "");
  if (/^09\d{9}$/.test(compact)) return `+98${compact.slice(1)}`;
  if (/^\+989\d{9}$/.test(compact)) return compact;
  throw new AuthFlowError("شماره موبایل معتبر ایران را وارد کنید.", 400, "INVALID_MOBILE");
}

function keyedHash(namespace: string, value: string, secretName: "AUTH_SECRET" | "OTP_SECRET") {
  return createHmac("sha256", getSecret(secretName)).update(`${namespace}:${value}`).digest("hex");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function hashOtp(challengeId: string, code: string): string {
  return keyedHash(challengeId, code, "OTP_SECRET");
}

function safeEquals(left: string, right: string): boolean {
  const a = Buffer.from(left, "hex");
  const b = Buffer.from(right, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

function hashClientIp(ip: string): string {
  return keyedHash("ip", ip || "unknown", "AUTH_SECRET");
}

export async function sendOtpMessage(mobile: string, code: string): Promise<"console"> {
  const provider = process.env.SMS_PROVIDER ?? "unconfigured";
  if (provider === "console" && process.env.NODE_ENV === "development") {
    console.info(`[DEV SMS PROVIDER] OTP for ${mobile}: ${code}`);
    return "console";
  }
  // Add a provider adapter here when the owner selects and configures an SMS panel.
  // Never silently pretend an OTP was sent when no real provider is configured.
  throw new AuthFlowError("سرویس پیامک هنوز روی سرور پیکربندی نشده است.", 503, "SMS_PROVIDER_NOT_CONFIGURED");
}

export async function requestOtp(input: { mobile: string; clientIp: string }) {
  const mobile = normalizeIranianMobile(input.mobile);
  const now = new Date();
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const cooldownStart = new Date(now.getTime() - OTP_RESEND_COOLDOWN_MS);
  const ipHash = hashClientIp(input.clientIp);

  const [recentMobileRequest, mobileCount, ipCount] = await Promise.all([
    prisma.otpChallenge.findFirst({
      where: { mobile, createdAt: { gte: cooldownStart } },
      select: { id: true },
    }),
    prisma.otpChallenge.count({ where: { mobile, createdAt: { gte: hourAgo } } }),
    prisma.otpChallenge.count({ where: { requestIpHash: ipHash, createdAt: { gte: hourAgo } } }),
  ]);

  if (recentMobileRequest) {
    throw new AuthFlowError("برای ارسال مجدد کد، یک دقیقه صبر کنید.", 429, "OTP_COOLDOWN");
  }
  if (mobileCount >= OTP_MAX_PER_MOBILE_HOUR || ipCount >= OTP_MAX_PER_IP_HOUR) {
    throw new AuthFlowError("تعداد درخواست کد بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.", 429, "OTP_RATE_LIMITED");
  }

  const id = randomBytes(18).toString("base64url");
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  await prisma.otpChallenge.create({
    data: {
      id,
      mobile,
      codeHash: hashOtp(id, code),
      requestIpHash: ipHash,
      maxAttempts: OTP_MAX_ATTEMPTS,
      expiresAt,
      deliveryStatus: OtpDeliveryStatus.PENDING,
    },
  });

  try {
    await sendOtpMessage(mobile, code);
    await prisma.otpChallenge.update({
      where: { id },
      data: { deliveryStatus: OtpDeliveryStatus.SENT },
    });
  } catch (error) {
    await prisma.otpChallenge.update({
      where: { id },
      data: { deliveryStatus: OtpDeliveryStatus.FAILED },
    });
    throw error;
  }

  const exposeDevCode =
    process.env.NODE_ENV === "development" &&
    process.env.OTP_DEV_MODE === "true" &&
    process.env.SMS_PROVIDER === "console";

  return {
    challengeId: id,
    expiresInSeconds: OTP_TTL_MS / 1000,
    resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
    ...(exposeDevCode ? { developmentCode: code } : {}),
  };
}

export async function verifyOtp(input: { mobile: string; challengeId: string; code: string }) {
  const mobile = normalizeIranianMobile(input.mobile);
  const challenge = await prisma.otpChallenge.findFirst({
    where: { id: input.challengeId, mobile },
  });
  const now = new Date();

  if (!challenge || challenge.consumedAt || challenge.expiresAt <= now || challenge.deliveryStatus !== OtpDeliveryStatus.SENT) {
    throw new AuthFlowError("کد تأیید معتبر نیست یا منقضی شده است.", 400, "OTP_INVALID_OR_EXPIRED");
  }
  if (challenge.attempts >= challenge.maxAttempts) {
    throw new AuthFlowError("تعداد تلاش‌های مجاز تمام شده است. کد جدید درخواست کنید.", 429, "OTP_ATTEMPTS_EXCEEDED");
  }

  if (!safeEquals(challenge.codeHash, hashOtp(challenge.id, input.code))) {
    const incremented = await prisma.otpChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: challenge.maxAttempts },
      },
      data: { attempts: { increment: 1 } },
    });
    if (incremented.count !== 1) {
      throw new AuthFlowError("تعداد تلاش‌های مجاز تمام شده است. کد جدید درخواست کنید.", 429, "OTP_ATTEMPTS_EXCEEDED");
    }
    throw new AuthFlowError("کد تأیید اشتباه است.", 400, "OTP_INCORRECT");
  }

  const rawSessionToken = randomBytes(32).toString("base64url");
  const sessionExpiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  const user = await prisma.$transaction(async (tx) => {
    const consumed = await tx.otpChallenge.updateMany({
      where: {
        id: challenge.id,
        mobile,
        codeHash: challenge.codeHash,
        consumedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: challenge.maxAttempts },
        deliveryStatus: OtpDeliveryStatus.SENT,
      },
      data: { consumedAt: now },
    });

    if (consumed.count !== 1) {
      throw new AuthFlowError("این کد قبلاً استفاده شده یا اعتبار آن پایان یافته است.", 409, "OTP_ALREADY_USED");
    }

    const account = await tx.user.upsert({
      where: { mobile },
      create: { mobile },
      update: {},
      select: { id: true, mobile: true, displayName: true, role: true, createdAt: true },
    });

    await tx.authSession.create({
      data: {
        userId: account.id,
        tokenHash: hashSessionToken(rawSessionToken),
        expiresAt: sessionExpiresAt,
      },
    });

    const activeSessions = await tx.authSession.findMany({
      where: { userId: account.id, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    const oldSessionIds = activeSessions.slice(10).map((session) => session.id);
    if (oldSessionIds.length > 0) {
      await tx.authSession.updateMany({
        where: { id: { in: oldSessionIds } },
        data: { revokedAt: now },
      });
    }

    return account;
  });

  return {
    token: rawSessionToken,
    expiresAt: sessionExpiresAt,
    user,
  };
}

export async function getSessionByToken(token: string) {
  if (!token) return null;
  const session = await prisma.authSession.findFirst({
    where: {
      tokenHash: hashSessionToken(token),
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: { select: { id: true, mobile: true, displayName: true, role: true } } },
  });
  if (!session) return null;
  await prisma.authSession.update({
    where: { id: session.id },
    data: { lastSeenAt: new Date() },
  });
  return { session, user: session.user };
}

export async function revokeSession(token: string) {
  if (!token) return;
  await prisma.authSession.updateMany({
    where: { tokenHash: hashSessionToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function getClientIp(request: Request): string {
  // For rate-limiting only. Configure the reverse proxy to overwrite this header;
  // do not treat a client-supplied forwarding header as an authorization signal.
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export function safeJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

export const AUTH_SESSION_TTL_SECONDS = SESSION_TTL_MS / 1000;
