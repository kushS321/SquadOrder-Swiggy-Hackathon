"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { AvatarColor } from "@/lib/domain/types";

interface AvatarProps {
  name: string;
  color: AvatarColor | string;
  size?: "xs" | "sm" | "md" | "lg";
  popIn?: boolean;
  className?: string;
}

export function Avatar({
  name,
  color,
  size = "md",
  popIn = false,
  className = "",
}: AvatarProps) {
  const reduced = useReducedMotion();
  const initial = (name.trim()[0] ?? "?").toUpperCase();

  const sizeClasses = {
    xs: "h-6 w-6 text-[11px]",
    sm: "h-8 w-8 text-[12px]",
    md: "h-10 w-10 text-[14px]",
    lg: "h-12 w-12 text-[16px]",
  }[size];

  return (
    <motion.div
      initial={popIn && !reduced ? { scale: 0.5, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 360, damping: 22 }}
      style={{ backgroundColor: color }}
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white ring-2 ring-white ${sizeClasses} ${className}`}
    >
      {initial}
    </motion.div>
  );
}
