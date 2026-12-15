"use client";

import { Clock, MapPin, Moon, Star } from "lucide-react";
import Link from "next/link";
import type { ProximityTag } from "@/lib/domain/nearby";
import { formatRs } from "@/lib/domain/money";
import type { Restaurant } from "@/lib/domain/types";

interface RestaurantCardProps {
  restaurant: Restaurant;
  href: string;
  proximity?: ProximityTag | null;
  itemCountInCart?: number;
}

export function RestaurantCard({
  restaurant,
  href,
  proximity,
  itemCountInCart = 0,
}: RestaurantCardProps) {
  return (
    <Link
      href={href}
      className="block rounded-[20px] border border-[#EADFD3] bg-white p-4 transition-all hover:border-[#FC8019]/50 hover:shadow-[0_6px_20px_rgba(31,31,31,0.06)] active:scale-[0.99]"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#FFF1E4] to-[#ffe1c4] border border-[#EADFD3] text-[30px]">
          <span aria-hidden>{restaurant.emoji}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[16px] font-extrabold text-[#1F1F1F]">
              {restaurant.name}
            </h3>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1E9E5A]/12 px-2 py-0.5 text-[12px] font-extrabold text-[#1E9E5A]">
              <Star className="h-3 w-3 fill-[#1E9E5A]" aria-hidden />
              {restaurant.rating.toFixed(1)}
            </span>
          </div>

          <p className="mt-0.5 truncate text-[12px] text-[#6B6B6B]">
            {restaurant.cuisineTag}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-semibold text-[#1F1F1F]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[#6B6B6B]" aria-hidden />
              {restaurant.etaMinutes} min
            </span>
            <span className="text-[#6B6B6B]">•</span>
            <span>{restaurant.priceRange}</span>
            <span className="text-[#6B6B6B]">•</span>
            <span className="text-[#6B6B6B]">
              Min {formatRs(restaurant.minOrderPaise)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {restaurant.isVeg ? (
          <span className="rounded-full bg-[#1E9E5A]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E9E5A]">
            Pure veg
          </span>
        ) : null}
        {restaurant.opensLate ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#2F6FDE]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2F6FDE]">
            <Moon className="h-3 w-3" aria-hidden />
            Open till {restaurant.closingTime}
          </span>
        ) : null}
        {proximity ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              proximity.kind === "nearby"
                ? "bg-[#1E9E5A]/12 text-[#1E9E5A]"
                : proximity.kind === "far"
                  ? "bg-[#D6361F]/10 text-[#D6361F]"
                  : "bg-[#FFF1E4] text-[#E26A06]"
            }`}
          >
            <MapPin className="h-3 w-3" aria-hidden />
            {proximity.label}
          </span>
        ) : null}
        {itemCountInCart > 0 ? (
          <span className="ml-auto rounded-full bg-[#FC8019] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
            {itemCountInCart} in group cart
          </span>
        ) : null}
      </div>
    </Link>
  );
}
