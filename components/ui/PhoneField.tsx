"use client";

import { CheckCircle2 } from "lucide-react";

interface PhoneFieldProps {
  value: string;
  onChange: (digits: string) => void;
  error?: string;
  disabled?: boolean;
}

export function PhoneField({
  value,
  onChange,
  error,
  disabled,
}: PhoneFieldProps) {
  const isValid = /^[6-9]\d{9}$/.test(value);

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor="phone-input"
        className="block text-[13px] font-semibold text-[#1F1F1F]"
      >
        Mobile number
      </label>
      <div
        className={`flex items-center min-h-[52px] rounded-[14px] border bg-white px-3.5 transition-colors ${
          error
            ? "border-[#D6361F]"
            : isValid
              ? "border-[#1E9E5A]"
              : "border-[#EADFD3] focus-within:border-[#FC8019]"
        }`}
      >
        <span className="pr-3 mr-3 border-r border-[#EADFD3] text-[16px] font-semibold text-[#1F1F1F] select-none">
          +91
        </span>
        <input
          id="phone-input"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          disabled={disabled}
          value={value}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
            onChange(digits);
          }}
          placeholder="98765 43210"
          aria-label="10-digit Indian mobile number"
          className="w-full bg-transparent text-[16px] font-medium text-[#1F1F1F] placeholder:text-[#6B6B6B]/60 outline-none"
        />
        {isValid ? (
          <CheckCircle2
            className="h-5 w-5 shrink-0 text-[#1E9E5A]"
            aria-label="Valid 10-digit number"
          />
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-[12px] font-semibold text-[#D6361F]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
