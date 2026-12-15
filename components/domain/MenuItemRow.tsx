"use client";

import { Minus, Plus } from "lucide-react";
import { formatRs } from "@/lib/domain/money";
import type { MenuItem } from "@/lib/domain/types";

interface MenuItemRowProps {
  item: MenuItem;
  qty: number;
  disabled?: boolean;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

export function MenuItemRow({
  item,
  qty,
  disabled,
  onAdd,
  onIncrement,
  onDecrement,
}: MenuItemRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-3.5">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#FFF1E4] text-[24px]">
          <span aria-hidden>{item.emoji}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
                item.veg ? "border-[#1E9E5A]" : "border-[#D6361F]"
              }`}
              aria-label={item.veg ? "Vegetarian" : "Non-vegetarian"}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  item.veg ? "bg-[#1E9E5A]" : "bg-[#D6361F]"
                }`}
              />
            </span>
            <span className="text-[11px] font-semibold text-[#6B6B6B]">
              {item.category}
            </span>
          </div>
          <h4 className="mt-0.5 text-[15px] font-bold text-[#1F1F1F] leading-snug">
            {item.name}
          </h4>
          <p className="mt-0.5 text-[14px] font-extrabold text-[#1F1F1F]">
            {formatRs(item.pricePaise)}
          </p>
        </div>
      </div>

      <div className="shrink-0">
        {qty === 0 ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onAdd}
            className="min-h-[44px] min-w-[88px] rounded-[12px] border border-[#FC8019] bg-[#FFF1E4] px-4 text-[14px] font-extrabold text-[#E26A06] hover:bg-[#FC8019] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            Add
          </button>
        ) : (
          <div className="flex min-h-[44px] items-center rounded-[12px] bg-[#FC8019] text-white shadow-sm">
            <button
              type="button"
              disabled={disabled}
              onClick={onDecrement}
              aria-label={`Remove one ${item.name}`}
              className="flex h-11 w-10 items-center justify-center rounded-l-[12px] hover:bg-[#E26A06] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[24px] text-center text-[14px] font-extrabold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={onIncrement}
              aria-label={`Add one more ${item.name}`}
              className="flex h-11 w-10 items-center justify-center rounded-r-[12px] hover:bg-[#E26A06] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
