"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, MessageSquare, Plus, ShoppingBag, Sparkles } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  AVATAR_COLORS,
  OtpSchema,
  PhoneSchema,
  type AvatarColor,
  type User,
} from "@/lib/domain/types";
import { SEED_USERS } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { OtpInput } from "@/components/ui/OtpInput";
import { PhoneField } from "@/components/ui/PhoneField";
import { TextField } from "@/components/ui/TextField";

const NameSchema = z
  .string()
  .trim()
  .min(2, "Enter your name (at least 2 characters)")
  .max(32, "Name is too long");

const GoogleAccountSchema = z.object({
  name: NameSchema,
  email: z.string().trim().email("Enter a valid Google email address"),
});

interface GoogleAccountOption {
  id: string;
  name: string;
  email: string;
  avatarColor: AvatarColor;
}

const GOOGLE_ACCOUNTS_KEY = "squadorder_google_accounts_v1";

const DEFAULT_GOOGLE_ACCOUNTS: GoogleAccountOption[] = [
  {
    id: "g-aman",
    name: "Aman Verma",
    email: "aman.verma@gmail.com",
    avatarColor: "#2F6FDE",
  },
  {
    id: "g-sneha",
    name: "Sneha Patel",
    email: "sneha.patel@gmail.com",
    avatarColor: "#1E9E5A",
  },
  {
    id: "g-rahul",
    name: "Rahul Sharma",
    email: "rahul.sharma@gmail.com",
    avatarColor: "#FC8019",
  },
];

interface DemoChip {
  id: string;
  label: string;
  friend: string;
  emoji: string;
  itemRs: number;
  payRs: number;
  savingsRs: number;
  color: string;
}

const DEMO_CHIPS: DemoChip[] = [
  {
    id: "burger",
    label: "Burger Point - Rahul - Rs. 149",
    friend: "Rahul",
    emoji: "🍔",
    itemRs: 149,
    payRs: 164,
    savingsRs: 15,
    color: "#FC8019",
  },
  {
    id: "biryani",
    label: "Biryani House - Aman - Rs. 199",
    friend: "Aman",
    emoji: "🍛",
    itemRs: 199,
    payRs: 209,
    savingsRs: 20,
    color: "#2F6FDE",
  },
  {
    id: "roll",
    label: "Roll Corner - Sneha - Rs. 99",
    friend: "Sneha",
    emoji: "🌯",
    itemRs: 99,
    payRs: 119,
    savingsRs: 10,
    color: "#1E9E5A",
  },
];

const CONFETTI_PIECES = [
  { x: -64, y: -48, color: "#FC8019" },
  { x: 58, y: -52, color: "#1E9E5A" },
  { x: -72, y: 12, color: "#2F6FDE" },
  { x: 74, y: 8, color: "#8A4FD6" },
  { x: -34, y: -74, color: "#FC8019" },
  { x: 32, y: -72, color: "#1E9E5A" },
  { x: -42, y: 44, color: "#2F6FDE" },
  { x: 46, y: 42, color: "#FC8019" },
];

function LoginContent() {
  const authVersion = useSquadStore((s) => s.authVersion);
  return <LoginForm key={authVersion} />;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/home";
  const reduced = useReducedMotion();

  const user = useSquadStore((s) => s.user);
  const hydrated = useSquadStore((s) => s.hydrated);
  const loginUser = useSquadStore((s) => s.loginUser);
  const pushToast = useSquadStore((s) => s.pushToast);

  // Interactive mini demo state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [userTouchedDemo, setUserTouchedDemo] = useState(false);
  const [flyingEmoji, setFlyingEmoji] = useState<{
    key: number;
    emoji: string;
  } | null>(null);
  const [bagPulse, setBagPulse] = useState(false);

  // Phone + OTP auth state
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpJustSentTick, setOtpJustSentTick] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpStatus, setOtpStatus] = useState<"idle" | "error" | "success">(
    "idle",
  );
  const [otpError, setOtpError] = useState("");
  const [smsMode, setSmsMode] = useState<"sms" | "simulated-sms" | null>(null);
  const [receivedSmsCode, setReceivedSmsCode] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  // Name step after phone OTP verification
  const [nameStep, setNameStep] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [nameError, setNameError] = useState("");
  const [avatarColor, setAvatarColor] = useState<AvatarColor>(AVATAR_COLORS[0]);

  // Google account chooser state
  const [googleSheetOpen, setGoogleSheetOpen] = useState(false);
  const [googleAccounts, setGoogleAccounts] = useState<GoogleAccountOption[]>(
    () => {
      if (typeof window === "undefined") return DEFAULT_GOOGLE_ACCOUNTS;
      try {
        const raw = window.localStorage.getItem(GOOGLE_ACCOUNTS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as GoogleAccountOption[];
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // ignore storage errors
      }
      return DEFAULT_GOOGLE_ACCOUNTS;
    },
  );
  const [addingGoogleAccount, setAddingGoogleAccount] = useState(false);
  const [googleName, setGoogleName] = useState("");
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleFormError, setGoogleFormError] = useState("");

  const [authSuccess, setAuthSuccess] = useState(false);
  const flyCounterRef = useRef(0);

  useEffect(() => {
    if (hydrated && user && !authSuccess) {
      router.replace(nextPath);
    }
  }, [hydrated, user, authSuccess, nextPath, router]);

  // Auto-play the interactive demo card until touched
  useEffect(() => {
    if (userTouchedDemo) return;
    let step = 0;
    const triggerNext = () => {
      const chip = DEMO_CHIPS[step % DEMO_CHIPS.length];
      setSelectedIds((prev) => {
        if (prev.length >= DEMO_CHIPS.length) {
          return [chip.id];
        }
        return prev.includes(chip.id) ? prev : [...prev, chip.id];
      });
      if (!reduced) {
        flyCounterRef.current += 1;
        setFlyingEmoji({ key: flyCounterRef.current, emoji: chip.emoji });
        setBagPulse(true);
        setTimeout(() => setBagPulse(false), 320);
      }
      step += 1;
    };

    const initialTimer = setTimeout(triggerNext, 650);
    const interval = setInterval(triggerNext, 2200);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [userTouchedDemo, reduced]);

  // Resend countdown
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = setInterval(() => {
      setResendSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendSeconds]);

  const handleTapChip = (chip: DemoChip) => {
    setUserTouchedDemo(true);
    setSelectedIds((prev) =>
      prev.includes(chip.id) ? prev : [...prev, chip.id],
    );
    if (!reduced) {
      flyCounterRef.current += 1;
      setFlyingEmoji({ key: flyCounterRef.current, emoji: chip.emoji });
      setBagPulse(true);
      setTimeout(() => setBagPulse(false), 320);
    }
  };

  const selectedChips = DEMO_CHIPS.filter((c) => selectedIds.includes(c.id));
  const totalSavings = selectedChips.reduce((sum, c) => sum + c.savingsRs, 0);

  const handleSendOtp = async () => {
    const parsed = PhoneSchema.safeParse(phone);
    if (!parsed.success) {
      setPhoneError(parsed.error.issues[0]?.message ?? "Invalid phone number");
      return;
    }
    setPhoneError("");
    setSendingOtp(true);

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "sms" | "simulated-sms";
        simulatedSmsCode?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setPhoneError(data.error ?? "Failed to send OTP. Try again.");
        return;
      }

      setOtpJustSentTick(true);
      setOtpSent(true);
      setResendSeconds(30);
      setOtp("");
      setOtpStatus("idle");
      setOtpError("");
      setSmsMode(data.mode ?? "simulated-sms");
      setReceivedSmsCode(data.simulatedSmsCode ?? null);

      if (data.simulatedSmsCode) {
        pushToast(
          `SMS to +91 ${phone}: Your SquadOrder OTP is ${data.simulatedSmsCode}`,
          "info",
        );
      } else {
        pushToast(`OTP sent via SMS to +91 ${phone}`, "success");
      }

      setTimeout(() => setOtpJustSentTick(false), 900);
    } catch {
      setPhoneError("Could not reach OTP service. Check your connection.");
    } finally {
      setSendingOtp(false);
    }
  };

  const finishLoginWithUser = (loggedInUser: User) => {
    setAuthSuccess(true);
    loginUser(loggedInUser);
    setTimeout(() => {
      router.replace(nextPath);
    }, 1100);
  };

  const handleVerifyOtp = async (codeToCheck = otp) => {
    const parsed = OtpSchema.safeParse(codeToCheck);
    if (!parsed.success) {
      setOtpStatus("error");
      setOtpError("Enter all 6 digits.");
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: codeToCheck }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setOtpStatus("error");
        setOtpError(
          data.error ?? "Wrong code. Enter the OTP sent to your number.",
        );
        return;
      }

      setOtpError("");
      setOtpStatus("success");
      const matchedSeed = SEED_USERS.find((u) => u.phone === phone);
      if (matchedSeed) {
        setNameInput(matchedSeed.name);
        setAvatarColor(matchedSeed.avatarColor);
      } else {
        setNameInput("");
        setAvatarColor(AVATAR_COLORS[0]);
      }
      setTimeout(() => setNameStep(true), 350);
    } catch {
      setOtpStatus("error");
      setOtpError("Verification request failed. Please try again.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleCompleteName = () => {
    const parsed = NameSchema.safeParse(nameInput);
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message ?? "Enter your name.");
      return;
    }
    setNameError("");
    const trimmedName = parsed.data;
    const matchedSeed = SEED_USERS.find((u) => u.phone === phone);
    const loggedInUser: User =
      matchedSeed &&
        matchedSeed.name.toLowerCase() === trimmedName.toLowerCase()
        ? { ...matchedSeed, avatarColor }
        : {
          id: `u-${phone}`,
          name: trimmedName,
          phone,
          avatarColor,
        };
    finishLoginWithUser(loggedInUser);
  };

  const handleSelectGoogleAccount = (account: GoogleAccountOption) => {
    setGoogleSheetOpen(false);
    const matchedSeed = SEED_USERS.find(
      (u) => u.name.toLowerCase() === account.name.toLowerCase(),
    );
    const googleUser: User = {
      id: matchedSeed?.id ?? account.id,
      name: account.name,
      phone: matchedSeed?.phone ?? "Google Account",
      avatarColor: account.avatarColor,
    };
    finishLoginWithUser(googleUser);
  };

  const handleAddGoogleAccount = () => {
    const parsed = GoogleAccountSchema.safeParse({
      name: googleName,
      email: googleEmail,
    });
    if (!parsed.success) {
      setGoogleFormError(
        parsed.error.issues[0]?.message ?? "Check your Google name and email.",
      );
      return;
    }
    setGoogleFormError("");
    const color =
      AVATAR_COLORS[googleAccounts.length % AVATAR_COLORS.length];
    const newAcc: GoogleAccountOption = {
      id: `g-${Date.now().toString(36)}`,
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      avatarColor: color,
    };
    const nextList = [newAcc, ...googleAccounts];
    setGoogleAccounts(nextList);
    try {
      window.localStorage.setItem(
        GOOGLE_ACCOUNTS_KEY,
        JSON.stringify(nextList),
      );
    } catch {
      // ignore storage failure
    }
    setAddingGoogleAccount(false);
    setGoogleName("");
    setGoogleEmail("");
    handleSelectGoogleAccount(newAcc);
  };

  if (authSuccess && user) {
    return (
      <div className="min-h-screen w-full bg-[#FFF1E4] flex items-center justify-center p-4">
        <div className="w-full max-w-[430px] min-h-[560px] rounded-[28px] border border-[#EADFD3] bg-white p-8 flex flex-col items-center justify-center text-center shadow-xl">
          <div className="relative flex h-24 w-24 items-center justify-center">
            {!reduced
              ? CONFETTI_PIECES.map((c, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
                  animate={{ x: c.x, y: c.y, opacity: 0, scale: 1.1 }}
                  transition={{ duration: 0.85, ease: "easeOut" }}
                  style={{ backgroundColor: c.color }}
                  className="absolute h-2.5 w-2.5 rounded-full"
                />
              ))
              : null}
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FC8019] shadow-[0_10px_28px_rgba(252,128,25,0.35)]">
              <svg
                viewBox="0 0 36 36"
                className="h-11 w-11 stroke-white"
                fill="none"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <motion.path
                  d="M8 18.5L15 25.5L28 11.5"
                  initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
              </svg>
            </div>
          </div>
          <h1 className="mt-6 text-[28px] font-extrabold text-[#1F1F1F]">
            You&apos;re in!
          </h1>
          <p className="mt-2 text-[15px] text-[#6B6B6B]">
            Taking you to your campus orders...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#FFF1E4] sm:py-6 flex justify-center">
      <div className="w-full max-w-[430px] bg-white sm:rounded-[28px] sm:border sm:border-[#EADFD3] sm:shadow-[0_18px_50px_rgba(31,31,31,0.08)] flex flex-col justify-between px-[22px] py-7">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <span className="text-[18px] font-extrabold text-[#1F1F1F]">
              SquadOrder
            </span>
          </div>

          <div>
            <h1 className="text-[28px] leading-[1.15] font-extrabold text-[#1F1F1F]">
              Order together.
              <br />
              Split fairly.
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-[#6B6B6B]">
              Pick food from any restaurant, pay only your share, get it
              delivered together.
            </p>
          </div>

          {/* Interactive Mini Demo Card */}
          <section
            aria-label="Interactive bill split preview"
            className="relative rounded-[20px] border border-[#EADFD3] bg-[#FFF1E4]/65 p-4 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-[12px] font-extrabold uppercase tracking-wide text-[#E26A06]">
                  Live preview
                </p>
                <p className="text-[13px] font-semibold text-[#1F1F1F]">
                  Tap a restaurant to try it
                </p>
              </div>
              <motion.div
                animate={
                  bagPulse && !reduced ? { scale: [1, 1.22, 1] } : { scale: 1 }
                }
                transition={{ duration: 0.3 }}
                className="relative flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#FC8019] text-white shadow-sm"
                aria-label={`Demo bag with ${selectedChips.length} items`}
              >
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1F1F1F] px-1 text-[11px] font-extrabold text-white">
                  {selectedChips.length}
                </span>
              </motion.div>
            </div>

            {/* Flying emoji */}
            <AnimatePresence>
              {flyingEmoji && !reduced ? (
                <motion.span
                  key={flyingEmoji.key}
                  initial={{ x: 40, y: 50, scale: 1.3, opacity: 1 }}
                  animate={{ x: 290, y: -8, scale: 0.6, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: "easeInOut" }}
                  className="pointer-events-none absolute text-[26px] z-20"
                  aria-hidden
                >
                  {flyingEmoji.emoji}
                </motion.span>
              ) : null}
            </AnimatePresence>

            <div className="flex flex-wrap gap-2">
              {DEMO_CHIPS.map((chip) => {
                const picked = selectedIds.includes(chip.id);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleTapChip(chip)}
                    className={`min-h-[38px] rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-all cursor-pointer ${picked
                        ? "border-[#FC8019] bg-[#FC8019] text-white shadow-sm"
                        : "border-[#EADFD3] bg-white text-[#1F1F1F] hover:border-[#FC8019]"
                      }`}
                  >
                    <span className="mr-1" aria-hidden>
                      {chip.emoji}
                    </span>
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {selectedChips.length > 0 ? (
              <div className="mt-3 space-y-1.5 rounded-[14px] bg-white p-3 border border-[#EADFD3]">
                {selectedChips.map((chip) => (
                  <div
                    key={chip.id}
                    className="flex items-center justify-between text-[12px]"
                  >
                    <span className="font-semibold text-[#1F1F1F]">
                      {chip.emoji} {chip.friend} pays
                    </span>
                    <span className="font-extrabold text-[#1F1F1F]">
                      Rs. {chip.payRs}
                    </span>
                  </div>
                ))}
                <div className="pt-1.5 border-t border-[#EADFD3] flex items-center justify-between gap-2 text-[12px] font-extrabold text-[#1E9E5A]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    10% group discount + Rs. 30 fee
                  </span>
                  <span className="shrink-0 whitespace-nowrap">
                    Saves Rs. {totalSavings}
                  </span>
                </div>
              </div>
            ) : null}
          </section>

          {/* Phone, OTP & Name Auth */}
          <div className="space-y-4">
            {nameStep ? (
              <div className="space-y-4 rounded-[18px] border border-[#EADFD3] bg-[#FFFDFB] p-4">
                <div>
                  <p className="text-[12px] font-extrabold uppercase tracking-wide text-[#1E9E5A]">
                    Number verified (+91 {phone})
                  </p>
                  <h2 className="mt-0.5 text-[18px] font-extrabold text-[#1F1F1F]">
                    What&apos;s your name?
                  </h2>
                  <p className="text-[12px] text-[#6B6B6B]">
                    Friends will see this name in your shared cart and split.
                  </p>
                </div>

                <TextField
                  label="Your name"
                  placeholder="Enter your name"
                  autoFocus
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setNameError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCompleteName();
                  }}
                  error={nameError}
                />

                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#1F1F1F]">
                    Pick avatar color
                  </p>
                  <div className="flex items-center gap-2.5">
                    {AVATAR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setAvatarColor(color)}
                        aria-label={`Select color ${color}`}
                        style={{ backgroundColor: color }}
                        className={`h-9 w-9 rounded-full cursor-pointer transition-transform ${avatarColor === color
                            ? "ring-3 ring-[#1F1F1F]/30 scale-110"
                            : "opacity-80 hover:opacity-100"
                          }`}
                      />
                    ))}
                  </div>
                </div>

                <Button onClick={handleCompleteName} size="big">
                  Continue
                </Button>
              </div>
            ) : (
              <>
                <PhoneField
                  value={phone}
                  onChange={(digits) => {
                    setPhone(digits);
                    setPhoneError("");
                    if (otpSent) {
                      setOtpSent(false);
                      setOtp("");
                      setReceivedSmsCode(null);
                    }
                  }}
                  error={phoneError}
                  disabled={sendingOtp}
                />

                {!otpSent ? (
                  <Button
                    onClick={() => void handleSendOtp()}
                    loading={sendingOtp}
                    size="big"
                  >
                    {otpJustSentTick ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-5 w-5" /> OTP sent
                      </span>
                    ) : (
                      "Send OTP"
                    )}
                  </Button>
                ) : (
                  <div className="space-y-3 rounded-[18px] border border-[#EADFD3] bg-[#FFFDFB] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-extrabold text-[#1F1F1F]">
                        Enter 6-digit OTP
                      </p>
                      <button
                        type="button"
                        disabled={resendSeconds > 0 || sendingOtp}
                        onClick={() => void handleSendOtp()}
                        className="text-[12px] font-semibold text-[#E26A06] disabled:text-[#6B6B6B] cursor-pointer"
                      >
                        {resendSeconds > 0
                          ? `Resend in ${resendSeconds}s`
                          : "Resend OTP"}
                      </button>
                    </div>

                    {/* Incoming OTP message banner */}
                    {smsMode === "simulated-sms" && receivedSmsCode ? (
                      <div
                        role="status"
                        className="flex items-start gap-2.5 rounded-[12px] border border-[#1E9E5A]/30 bg-[#1E9E5A]/10 px-3 py-2.5 text-[12px]"
                      >
                        <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#1E9E5A]" />
                        <div className="text-[#1F1F1F]">
                          <p className="font-extrabold text-[#1E9E5A]">
                            Simulated SMS to +91 {phone}
                          </p>
                          <p>
                            Your SquadOrder OTP is{" "}
                            <strong
                              data-testid="received-otp"
                              className="text-[13px] tracking-wider"
                            >
                              {receivedSmsCode}
                            </strong>
                            . Only this generated code works.
                          </p>
                        </div>
                      </div>
                    ) : smsMode === "sms" ? (
                      <p className="text-[12px] font-semibold text-[#1E9E5A]">
                        SMS sent to +91 {phone}. Enter the 6-digit code you
                        received.
                      </p>
                    ) : null}

                    <OtpInput
                      value={otp}
                      onChange={(val) => {
                        setOtp(val);
                        setOtpStatus("idle");
                        setOtpError("");
                        if (val.length === 6) {
                          void handleVerifyOtp(val);
                        }
                      }}
                      status={otpStatus}
                      disabled={verifyingOtp}
                    />

                    {otpError ? (
                      <p
                        role="alert"
                        className="text-[12px] font-semibold text-[#D6361F]"
                      >
                        {otpError}
                      </p>
                    ) : null}

                    <Button
                      onClick={() => void handleVerifyOtp(otp)}
                      loading={verifyingOtp}
                      size="big"
                    >
                      Verify & continue
                    </Button>
                  </div>
                )}

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[#EADFD3]" />
                  <span className="mx-3 text-[12px] font-semibold text-[#6B6B6B]">
                    or
                  </span>
                  <div className="flex-grow border-t border-[#EADFD3]" />
                </div>

                <Button
                  variant="ghost"
                  onClick={() => {
                    setAddingGoogleAccount(false);
                    setGoogleFormError("");
                    setGoogleSheetOpen(true);
                  }}
                >
                  <span className="font-extrabold text-[#2F6FDE]"><h1> G </h1></span>
                  <span>Continue with Google</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Google Account Chooser BottomSheet */}
      <BottomSheet
        open={googleSheetOpen}
        onClose={() => setGoogleSheetOpen(false)}
        title="Choose a Google account"
      >
        <div className="space-y-3">
          <p className="text-[13px] text-[#6B6B6B]">
            Select an account or add your own Google account to continue to
            SquadOrder.
          </p>

          {!addingGoogleAccount ? (
            <>
              <div className="space-y-2">
                {googleAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleSelectGoogleAccount(acc)}
                    className="flex w-full min-h-[58px] items-center justify-between gap-3 rounded-[16px] border border-[#EADFD3] bg-white px-3.5 py-2.5 text-left hover:border-[#FC8019] hover:bg-[#FFF1E4]/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={acc.name}
                        color={acc.avatarColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-extrabold text-[#1F1F1F]">
                          {acc.name}
                        </p>
                        <p className="truncate text-[12px] text-[#6B6B6B]">
                          {acc.email}
                        </p>
                      </div>
                    </div>
                    <span className="text-[12px] font-extrabold text-[#FC8019] shrink-0">
                      Continue →
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAddingGoogleAccount(true)}
                className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-[14px] border border-dashed border-[#EADFD3] bg-[#FFFDFB] px-4 text-[13px] font-extrabold text-[#1F1F1F] hover:border-[#FC8019] hover:bg-[#FFF1E4]/40 cursor-pointer"
              >
                <Plus className="h-4 w-4 text-[#FC8019]" />
                <span>Use another Google account</span>
              </button>
            </>
          ) : (
            <div className="space-y-3 rounded-[18px] border border-[#EADFD3] bg-[#FFFDFB] p-4">
              <TextField
                label="Google account name"
                placeholder="e.g. Kush Kumar"
                autoFocus
                value={googleName}
                onChange={(e) => {
                  setGoogleName(e.target.value);
                  setGoogleFormError("");
                }}
              />
              <TextField
                label="Gmail address"
                type="email"
                placeholder="e.g. kush@gmail.com"
                value={googleEmail}
                onChange={(e) => {
                  setGoogleEmail(e.target.value);
                  setGoogleFormError("");
                }}
              />
              {googleFormError ? (
                <p
                  role="alert"
                  className="text-[12px] font-semibold text-[#D6361F]"
                >
                  {googleFormError}
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setAddingGoogleAccount(false);
                    setGoogleFormError("");
                  }}
                >
                  Back
                </Button>
                <Button onClick={handleAddGoogleAccount}>
                  Use this account
                </Button>
              </div>
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
