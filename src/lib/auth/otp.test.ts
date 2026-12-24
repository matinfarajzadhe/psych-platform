import { describe, expect, it } from "vitest";
import { AuthFlowError, hashSessionToken, normalizeIranianMobile } from "./otp";

describe("OTP helpers", () => {
  it("normalizes Iranian mobile numbers to E.164", () => {
    expect(normalizeIranianMobile("09123456789")).toBe("+989123456789");
    expect(normalizeIranianMobile("+989123456789")).toBe("+989123456789");
  });

  it("removes common formatting characters", () => {
    expect(normalizeIranianMobile("0912 345 6789")).toBe("+989123456789");
  });

  it("rejects invalid mobile numbers", () => {
    expect(() => normalizeIranianMobile("12345")).toThrow(AuthFlowError);
    expect(() => normalizeIranianMobile("0912345678")).toThrow(/شماره موبایل معتبر/);
  });

  it("hashes session tokens deterministically without returning the raw token", () => {
    const token = "random-session-token-value";
    const first = hashSessionToken(token);
    expect(first).toHaveLength(64);
    expect(first).toBe(hashSessionToken(token));
    expect(first).not.toBe(token);
  });
});
