import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  generateSixDigitOtp,
  hashOtp,
  signOtpChallenge,
} from "@/lib/auth/otp";
import { PhoneSchema } from "@/lib/domain/types";

const BodySchema = z.object({
  phone: PhoneSchema,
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
      { error: parsed.error.issues[0]?.message ?? "Invalid phone number." },
      { status: 400 },
    );
  }

  const { phone } = parsed.data;
  const otp = generateSixDigitOtp();
  const otpHash = hashOtp(phone, otp);
  const exp = Date.now() + 5 * 60_000;
  const token = signOtpChallenge({ phone, otpHash, exp });

  // Optional real SMS via Twilio when configured in server env
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const auth = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  let mode: "sms" | "simulated-sms" = "simulated-sms";
  let smsError: string | undefined;

  if (sid && auth && from) {
    try {
      const form = new URLSearchParams({
        To: `+91${phone}`,
        From: from,
        Body: `Your SquadOrder verification code is ${otp}. Valid for 5 minutes.`,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${auth}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        },
      );
      if (res.ok) {
        mode = "sms";
      } else {
        smsError = "SMS gateway rejected request; using simulated SMS fallback.";
      }
    } catch {
      smsError = "SMS gateway unreachable; using simulated SMS fallback.";
    }
  }

  const responsePayload =
    mode === "sms"
      ? { ok: true, mode }
      : {
          ok: true,
          mode,
          simulatedSmsCode: otp,
          notice: smsError,
        };

  const response = NextResponse.json(responsePayload);
  response.cookies.set("sq_otp_token", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
  return response;
}
