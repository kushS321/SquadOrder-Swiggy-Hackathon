"use client";

import { motion, useReducedMotion } from "framer-motion";

interface ProgressBarProps {
  value: number; // 0 to 100
  color?: "orange" | "green" | "red";
  label?: string;
}

export function ProgressBar({
  value,
  color = "orange",
  label,
}: ProgressBarProps) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));
  const fillClass = {
    orange: "bg-[#FC8019]",
    green: "bg-[#1E9E5A]",
    red: "bg-[#D6361F]",
  }[color];

  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-[#EADFD3]/70"
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
    >
      <motion.div
        initial={false}
        animate={{ width: `${clamped}%` }}
        transition={reduced ? { duration: 0 } : { duration: 0.35, ease: "easeOut" }}
        className={`h-full rounded-full ${fillClass}`}
      />
    </div>
  );
}
