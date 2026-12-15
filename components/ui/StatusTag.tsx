"use client";

import type { GroupStatus } from "@/lib/domain/types";

type Tone = "orange" | "green" | "red" | "muted" | "blue";

interface StatusTagProps {
  label: string;
  tone?: Tone;
}

const TONE_MAP: Record<Tone, string> = {
  orange: "bg-[#FFF1E4] text-[#E26A06] border-[#FC8019]/30",
  green: "bg-[#1E9E5A]/12 text-[#1E9E5A] border-[#1E9E5A]/25",
  red: "bg-[#D6361F]/12 text-[#D6361F] border-[#D6361F]/25",
  muted: "bg-[#F4EFEA] text-[#6B6B6B] border-[#EADFD3]",
  blue: "bg-[#2F6FDE]/10 text-[#2F6FDE] border-[#2F6FDE]/25",
};

export function StatusTag({ label, tone = "orange" }: StatusTagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${TONE_MAP[tone]}`}
    >
      {label}
    </span>
  );
}

export function groupStatusMeta(status: GroupStatus): {
  label: string;
  tone: Tone;
} {
  switch (status) {
    case "OPEN":
      return { label: "Open", tone: "green" };
    case "CLOSED":
      return { label: "Split ready", tone: "orange" };
    case "PAYING":
      return { label: "Collecting payments", tone: "orange" };
    case "LOCKED":
      return { label: "Locked", tone: "blue" };
    case "ORDERED":
      return { label: "Orders placed", tone: "blue" };
    case "DELIVERING":
      return { label: "On the way", tone: "orange" };
    case "DONE":
      return { label: "Delivered", tone: "green" };
    case "EXPIRED":
      return { label: "Expired", tone: "red" };
    case "CANCELLED":
      return { label: "Cancelled", tone: "muted" };
  }
}
