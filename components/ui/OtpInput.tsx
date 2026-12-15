"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

interface OtpInputProps {
  value: string;
  onChange: (next: string) => void;
  status?: "idle" | "error" | "success";
  disabled?: boolean;
}

export function OtpInput({
  value,
  onChange,
  status = "idle",
  disabled,
}: OtpInputProps) {
  const reduced = useReducedMotion();
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const setDigit = (index: number, char: string) => {
    const clean = char.replace(/\D/g, "");
    if (!clean) return;
    const arr = [...digits];
    arr[index] = clean[0];
    const next = arr.join("");
    onChange(next);
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = [...digits];
      if (arr[index]) {
        arr[index] = "";
        onChange(arr.join(""));
      } else if (index > 0) {
        arr[index - 1] = "";
        onChange(arr.join(""));
        inputsRef.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    onChange(pasted);
    const focusIdx = Math.min(5, pasted.length);
    inputsRef.current[focusIdx]?.focus();
  };

  return (
    <motion.div
      animate={
        status === "error" && !reduced
          ? { x: [0, -8, 8, -6, 6, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.35 }}
      className="grid grid-cols-6 gap-2"
      role="group"
      aria-label="6-digit verification code"
    >
      {digits.map((digit, idx) => {
        const borderClass =
          status === "success"
            ? "border-[#1E9E5A] bg-[#1E9E5A]/10 text-[#1E9E5A]"
            : status === "error"
              ? "border-[#D6361F] bg-[#D6361F]/5 text-[#D6361F]"
              : digit
                ? "border-[#FC8019] bg-white text-[#1F1F1F]"
                : "border-[#EADFD3] bg-white text-[#1F1F1F]";

        return (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            disabled={disabled}
            value={digit}
            aria-label={`OTP digit ${idx + 1}`}
            onChange={(e) => setDigit(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className={`h-[52px] w-full rounded-[14px] border-2 text-center text-[18px] font-extrabold transition-colors focus:border-[#FC8019] outline-none ${borderClass}`}
          />
        );
      })}
    </motion.div>
  );
}
