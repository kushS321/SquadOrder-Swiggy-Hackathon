"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "danger" | "subtle";
  size?: "md" | "big";
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = true,
  className = "",
  disabled,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const reduced = useReducedMotion();

  const base =
    "inline-flex items-center justify-center gap-2 font-semibold transition-colors select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes =
    size === "big"
      ? "h-[56px] rounded-[14px] px-6 text-[16px]"
      : "h-[52px] rounded-[14px] px-5 text-[15px]";

  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-[#FC8019] hover:bg-[#E26A06] active:bg-[#E26A06] text-white shadow-[0_6px_16px_rgba(252,128,25,0.22)]",
    ghost:
      "bg-white border border-[#EADFD3] text-[#1F1F1F] hover:bg-[#FFF1E4]",
    danger:
      "bg-[#D6361F] hover:bg-[#b82b17] text-white",
    subtle:
      "bg-[#FFF1E4] hover:bg-[#ffe4cb] text-[#E26A06]",
  };

  return (
    <motion.button
      type={type}
      whileTap={reduced || disabled || loading ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || loading}
      className={`${base} ${sizes} ${variants[variant]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : null}
      <span>{children}</span>
    </motion.button>
  );
}
