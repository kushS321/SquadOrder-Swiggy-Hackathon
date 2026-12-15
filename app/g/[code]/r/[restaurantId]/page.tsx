"use client";

import { ShoppingBag, Star } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatRs } from "@/lib/domain/money";
import type { Restaurant } from "@/lib/domain/types";
import { RESTAURANTS_BY_ID } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { MenuItemRow } from "@/components/domain/MenuItemRow";
import { PhoneShell } from "@/components/domain/PhoneShell";

function RestaurantMenuInner() {
  const params = useParams<{ code: string; restaurantId: string }>();
  const code = (params.code ?? "").toUpperCase();
  const restaurantId = params.restaurantId ?? "";

  const user = useSquadStore((s) => s.user);
  const updateItem = useSquadStore((s) => s.updateItem);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [restaurant, setRestaurant] = useState<Restaurant | null>(
    RESTAURANTS_BY_ID[restaurantId] ?? null,
  );
  const [loading, setLoading] = useState(!RESTAURANTS_BY_ID[restaurantId]);
  const [activeCategory, setActiveCategory] = useState<string>("All");

  useEffect(() => {
    let active = true;
    fetch(`/api/swiggy/menu?restaurantId=${encodeURIComponent(restaurantId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { restaurant?: Restaurant } | null) => {
        if (active && data?.restaurant) {
          setRestaurant(data.restaurant);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [restaurantId]);

  return (
    <GroupRouteGuard code={code} page="restaurant">
      {(group) => {
        if (loading) {
          return (
            <PhoneShell
              headerTitle="Loading menu..."
              backHref={`/g/${group.code}/browse`}
            >
              <div className="px-[22px] py-6 space-y-3">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            </PhoneShell>
          );
        }

        if (!restaurant) {
          return (
            <PhoneShell
              headerTitle="Restaurant not found"
              backHref={`/g/${group.code}/browse`}
            >
              <div className="px-[22px] py-10">
                <EmptyState
                  emoji="🍽️"
                  title="Restaurant unavailable"
                  description="Pick another restaurant from the campus list."
                />
              </div>
            </PhoneShell>
          );
        }

        const categories = ["All", ...restaurant.categories];
        const visibleMenu =
          activeCategory === "All"
            ? restaurant.menu
            : restaurant.menu.filter((m) => m.category === activeCategory);

        const myItems = group.items.filter((i) => i.memberId === user?.id);
        const myCount = myItems.reduce((s, i) => s + i.qty, 0);
        const myTotal = myItems.reduce(
          (s, i) => s + i.pricePaise * i.qty,
          0,
        );

        const restSubtotal = group.items
          .filter((i) => i.restaurantId === restaurant.id)
          .reduce((s, i) => s + i.pricePaise * i.qty, 0);
        const shortfall = Math.max(0, restaurant.minOrderPaise - restSubtotal);

        return (
          <PhoneShell
            headerTitle={restaurant.name}
            backHref={`/g/${group.code}/browse`}
          >
            <div className="px-[22px] py-5 space-y-4 pb-28">
              {/* Restaurant Hero */}
              <div className="rounded-[20px] border border-[#EADFD3] bg-[#FFF1E4]/65 p-4 space-y-2">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-white border border-[#EADFD3] text-[28px]">
                    <span aria-hidden>{restaurant.emoji}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h1 className="text-[20px] font-extrabold text-[#1F1F1F]">
                      {restaurant.name}
                    </h1>
                    <p className="text-[12px] text-[#6B6B6B]">
                      {restaurant.cuisineTag}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[12px] font-bold">
                      <span className="inline-flex items-center gap-1 text-[#1E9E5A]">
                        <Star className="h-3.5 w-3.5 fill-[#1E9E5A]" />
                        {restaurant.rating.toFixed(1)}
                      </span>
                      <span>•</span>
                      <span>{restaurant.etaMinutes} min</span>
                      <span>•</span>
                      <span>Min {formatRs(restaurant.minOrderPaise)}</span>
                    </div>
                  </div>
                </div>

                {restSubtotal > 0 && shortfall > 0 ? (
                  <p className="rounded-[10px] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#E26A06] border border-[#EADFD3]">
                    Group total here: {formatRs(restSubtotal)} — add{" "}
                    {formatRs(shortfall)} more for minimum order.
                  </p>
                ) : restSubtotal > 0 ? (
                  <p className="rounded-[10px] bg-[#1E9E5A]/12 px-3 py-1.5 text-[12px] font-bold text-[#1E9E5A]">
                    Minimum order reached ({formatRs(restSubtotal)} in group cart)
                  </p>
                ) : null}
              </div>

              {/* Category Tabs */}
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`min-h-[38px] shrink-0 rounded-full border px-3.5 text-[12px] font-bold cursor-pointer ${
                      activeCategory === cat
                        ? "border-[#1F1F1F] bg-[#1F1F1F] text-white"
                        : "border-[#EADFD3] bg-white text-[#1F1F1F] hover:bg-[#FFF1E4]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Menu list */}
              <div className="space-y-2.5">
                {visibleMenu.map((item) => {
                  const existing = group.items.find(
                    (i) =>
                      i.memberId === user?.id &&
                      i.restaurantId === restaurant.id &&
                      i.menuItemId === item.id,
                  );
                  const qty = existing?.qty ?? 0;

                  const changeBy = async (delta: number) => {
                    const res = await updateItem(
                      group.code,
                      restaurant,
                      item,
                      delta,
                    );
                    if (!res.ok && res.error) {
                      pushToast(res.error, "error");
                    }
                  };

                  return (
                    <MenuItemRow
                      key={item.id}
                      item={item}
                      qty={qty}
                      onAdd={() => void changeBy(1)}
                      onIncrement={() => void changeBy(1)}
                      onDecrement={() => void changeBy(-1)}
                    />
                  );
                })}
              </div>
            </div>

            {/* Sticky bottom bar */}
            <div className="sticky bottom-3 z-20 mx-[22px] mb-3">
              <Link
                href={`/g/${group.code}/cart`}
                className="flex h-[54px] items-center justify-between rounded-[16px] bg-[#FC8019] px-5 text-white shadow-[0_10px_24px_rgba(252,128,25,0.35)] hover:bg-[#E26A06]"
              >
                <span className="inline-flex items-center gap-2 text-[14px] font-extrabold">
                  <ShoppingBag className="h-5 w-5" />
                  Your picks: {myCount} ({formatRs(myTotal)})
                </span>
                <span className="text-[13px] font-extrabold">
                  Group cart →
                </span>
              </Link>
            </div>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function RestaurantMenuPage() {
  return (
    <Suspense fallback={null}>
      <RestaurantMenuInner />
    </Suspense>
  );
}
