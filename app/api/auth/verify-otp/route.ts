import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashOtp, verifyOtpChallengeToken } from "@/lib/auth/otp";
import { OtpSchema, PhoneSchema } from "@/lib/domain/types";

const BodySchema = z.object({
  phone: PhoneSchema,
  otp: OtpSchema,
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid 6-digit OTP." },
      { status: 400 },
    );
  }

  const token = request.cookies.get("sq_otp_token")?.value;
  if (!token) {
    return NextResponse.json(
      { error: "OTP expired or not requested. Tap Resend OTP." },
      { status: 400 },
    );
  }

  const challenge = verifyOtpChallengeToken(token);
  if (!challenge) {
    return NextResponse.json(
      { error: "Invalid OTP session. Please request a new OTP." },
      { status: 400 },
    );
  }

  if (Date.now() > challenge.exp) {
    return NextResponse.json(
      { error: "OTP expired. Please tap Resend OTP." },
      { status: 400 },
    );
  }

  const { phone, otp } = parsed.data;
  const candidateHash = hashOtp(phone, otp);
  if (challenge.phone !== phone || challenge.otpHash !== candidateHash) {
    return NextResponse.json(
      { error: "Incorrect OTP. Enter the exact code sent to your number." },
      { status: 400 },
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete("sq_otp_token");
  return response;
}
