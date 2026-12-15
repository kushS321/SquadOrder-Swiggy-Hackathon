"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useSquadStore } from "@/lib/store/useSquadStore";

export function ToastStack() {
  const toasts = useSquadStore((s) => s.toasts);
  const dismiss = useSquadStore((s) => s.dismissToast);
  const reduced = useReducedMotion();

  return (
    <div
      className="pointer-events-none fixed top-4 left-1/2 z-[70] flex w-full max-w-[390px] -translate-x-1/2 flex-col gap-2 px-4"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const icon =
            t.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-[#1E9E5A] shrink-0" />
            ) : t.tone === "error" ? (
              <AlertCircle className="h-4 w-4 text-[#D6361F] shrink-0" />
            ) : (
              <Info className="h-4 w-4 text-[#FC8019] shrink-0" />
            );

          return (
            <motion.div
              key={t.id}
              initial={reduced ? { opacity: 0 } : { y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { y: -10, opacity: 0 }}
              className="pointer-events-auto flex items-center justify-between gap-2.5 rounded-[14px] border border-[#EADFD3] bg-white px-4 py-3 text-[13px] font-semibold text-[#1F1F1F] shadow-lg"
            >
              <div className="flex items-center gap-2.5">
                {icon}
                <span>{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#6B6B6B] hover:bg-[#FFF1E4]"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
