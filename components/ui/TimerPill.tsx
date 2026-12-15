"use client";

import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

interface TimerPillProps {
  deadlineAt: number;
  onExpire?: () => void;
  frozen?: boolean;
}

export function TimerPill({ deadlineAt, onExpire, frozen }: TimerPillProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (frozen) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= deadlineAt) {
        onExpire?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [deadlineAt, frozen, onExpire]);

  const remainingMs = Math.max(0, deadlineAt - now);
  const totalSec = Math.floor(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const formatted = `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
  const isUrgent = !frozen && remainingMs <= 120_000;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-extrabold tabular-nums transition-colors ${
        frozen
          ? "bg-[#F4EFEA] text-[#6B6B6B]"
          : isUrgent
            ? "bg-[#D6361F] text-white"
            : "bg-[#FFF1E4] text-[#E26A06] border border-[#FC8019]/30"
      }`}
      aria-label={frozen ? "Cart frozen" : `Time left ${formatted}`}
    >
      <Clock className="h-3.5 w-3.5" aria-hidden />
      <span>{frozen ? "Frozen" : remainingMs === 0 ? "00:00" : formatted}</span>
    </span>
  );
}
