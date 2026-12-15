"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Bottom sheet"}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45"
          />
          <motion.div
            initial={reduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-[430px] max-h-[88vh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-white p-6 shadow-2xl border border-[#EADFD3]"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              {title ? (
                <h2 className="text-[18px] font-extrabold text-[#1F1F1F]">
                  {title}
                </h2>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF1E4] text-[#1F1F1F] hover:bg-[#ffe4cb] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
