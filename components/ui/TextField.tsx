"use client";

import type { InputHTMLAttributes } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function TextField({
  label,
  error,
  helperText,
  id,
  className = "",
  ...rest
}: TextFieldProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="w-full space-y-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-semibold text-[#1F1F1F]"
        >
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={`w-full min-h-[48px] rounded-[14px] border bg-white px-4 py-2.5 text-[16px] text-[#1F1F1F] placeholder:text-[#6B6B6B]/70 transition-colors ${
          error
            ? "border-[#D6361F] focus:border-[#D6361F]"
            : "border-[#EADFD3] focus:border-[#FC8019]"
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p role="alert" className="text-[12px] font-semibold text-[#D6361F]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[12px] text-[#6B6B6B]">{helperText}</p>
      ) : null}
    </div>
  );
}
