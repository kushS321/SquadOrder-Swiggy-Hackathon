import { describe, expect, it } from "vitest";
import {
  generateSixDigitOtp,
  hashOtp,
  signOtpChallenge,
  verifyOtpChallengeToken,
} from "@/lib/auth/otp";

describe("OTP challenge signing & verification", () => {
  it("generates 6-digit numeric OTPs and validates matching signed challenges", () => {
    const otp = generateSixDigitOtp();
    expect(otp).toMatch(/^\d{6}$/);

    const phone = "9123456789";
    const token = signOtpChallenge({
      phone,
      otpHash: hashOtp(phone, otp),
      exp: Date.now() + 60_000,
    });

    const verified = verifyOtpChallengeToken(token);
    expect(verified).not.toBeNull();
    expect(verified!.phone).toBe(phone);
    expect(verified!.otpHash).toBe(hashOtp(phone, otp));
    expect(verified!.otpHash).not.toBe(hashOtp(phone, "123456" === otp ? "654321" : "123456"));
  });

  it("rejects tampered challenge tokens", () => {
    const token = signOtpChallenge({
      phone: "9123456789",
      otpHash: hashOtp("9123456789", "482913"),
      exp: Date.now() + 60_000,
    });
    const tampered = `${token}tamper`;
    expect(verifyOtpChallengeToken(tampered)).toBeNull();
  });
});
