"use client";

import type { ReactNode } from "react";

interface EmptyStateProps {
  emoji: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  emoji,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#EADFD3] bg-[#FFF1E4]/40 px-6 py-8 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[28px] shadow-sm border border-[#EADFD3]">
        <span aria-hidden>{emoji}</span>
      </div>
      <h3 className="text-[16px] font-extrabold text-[#1F1F1F]">{title}</h3>
      <p className="mt-1 max-w-[280px] text-[13px] leading-relaxed text-[#6B6B6B]">
        {description}
      </p>
      {action ? <div className="mt-4 w-full max-w-[240px]">{action}</div> : null}
    </div>
  );
}
