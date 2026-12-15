import crypto from "node:crypto";

const SECRET =
  process.env.OTP_HMAC_SECRET ||
  "squadorder-local-dev-otp-secret-change-in-prod";

export interface OtpChallengePayload {
  phone: string;
  otpHash: string;
  exp: number;
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(phone: string, otp: string): string {
  return crypto
    .createHmac("sha256", SECRET)
    .update(`${phone}:${otp}`)
    .digest("hex");
}

export function signOtpChallenge(payload: OtpChallengePayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyOtpChallengeToken(
  token: string,
): OtpChallengePayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as OtpChallengePayload;
    if (
      typeof parsed.phone !== "string" ||
      typeof parsed.otpHash !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
