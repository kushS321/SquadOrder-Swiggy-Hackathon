"use client";

import { Search, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { getRestaurantProximityTag } from "@/lib/domain/nearby";
import { rupeesToPaise } from "@/lib/domain/money";
import { suggestRestaurants } from "@/lib/domain/suggest";
import type { Restaurant } from "@/lib/domain/types";
import { RESTAURANTS_BY_ID, SEED_RESTAURANTS } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { TimerPill } from "@/components/ui/TimerPill";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";
import { RestaurantCard } from "@/components/domain/RestaurantCard";

function BrowseInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const group = useSquadStore((s) => s.groups[code]);

  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [underRs150, setUnderRs150] = useState(false);
  const [openLateOverride, setOpenLateOverride] = useState<boolean | null>(null);
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const openLate = openLateOverride ?? Boolean(group?.lateNightMode);

  const [restaurants, setRestaurants] = useState<Restaurant[]>(SEED_RESTAURANTS);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Suggest sheet state
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [groupBudgetRs, setGroupBudgetRs] = useState("600");
  const [vegPref, setVegPref] = useState<"mixed" | "veg" | "nonveg">("mixed");

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (query.trim()) qs.set("query", query.trim());
    if (vegOnly) qs.set("vegOnly", "true");
    if (underRs150) qs.set("underRs150", "true");
    if (openLate) qs.set("openLate", "true");

    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/swiggy/search?${qs.toString()}`);
        const data = (await res.json()) as {
          restaurants?: Restaurant[];
          notice?: string;
        };
        if (!active) return;
        if (Array.isArray(data.restaurants)) {
          setRestaurants(data.restaurants);
        }
        setNotice(data.notice ?? null);
      } catch {
        if (!active) return;
        setRestaurants(SEED_RESTAURANTS);
        setNotice("Could not reach search API; showing offline campus catalog.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();

    return () => {
      active = false;
    };
  }, [query, vegOnly, underRs150, openLate]);

  const cartRestaurants = useMemo(() => {
    if (!group) return [];
    const ids = new Set(group.items.map((i) => i.restaurantId));
    return Array.from(ids)
      .map((id) => RESTAURANTS_BY_ID[id])
      .filter(Boolean);
  }, [group]);

  const filteredRestaurants = useMemo(() => {
    if (!nearbyOnly || cartRestaurants.length === 0) return restaurants;
    return restaurants.filter((r) => {
      if (cartRestaurants.some((c) => c.id === r.id)) return true;
      const tag = getRestaurantProximityTag(r, cartRestaurants);
      return tag?.kind === "nearby";
    });
  }, [restaurants, nearbyOnly, cartRestaurants]);

  const suggestions = useMemo(() => {
    const ratio = vegPref === "veg" ? 1 : vegPref === "nonveg" ? 0.1 : 0.5;
    const budget = Number.parseInt(groupBudgetRs, 10);
    return suggestRestaurants({
      restaurants: SEED_RESTAURANTS,
      cartRestaurants,
      memberCount: group?.members.length ?? 3,
      vegRatio: ratio,
      groupBudgetPaise: Number.isFinite(budget) ? rupeesToPaise(budget) : undefined,
      lateNightMode: openLate,
    }).slice(0, 4);
  }, [vegPref, groupBudgetRs, cartRestaurants, group?.members.length, openLate]);

  return (
    <GroupRouteGuard code={code} page="browse">
      {(activeGroup) => {
        const totalItems = activeGroup.items.reduce((s, i) => s + i.qty, 0);

        return (
          <PhoneShell
            headerTitle="Pick any restaurant"
            backHref={`/g/${activeGroup.code}`}
            headerRight={<TimerPill deadlineAt={activeGroup.deadlineAt} />}
          >
            <div className="px-[22px] py-4 space-y-4 pb-28">
              {/* Search bar */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6B6B]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search burgers, biryani, rolls, chai..."
                  aria-label="Search restaurants or dishes"
                  className="w-full min-h-[48px] rounded-[14px] border border-[#EADFD3] bg-white pl-10 pr-4 text-[16px] text-[#1F1F1F] placeholder:text-[#6B6B6B]/70 focus:border-[#FC8019] outline-none"
                />
              </div>

              {/* Filter chips + AI suggest */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {[
                  { label: "Veg", active: vegOnly, toggle: () => setVegOnly((v) => !v) },
                  {
                    label: "Under Rs. 150",
                    active: underRs150,
                    toggle: () => setUnderRs150((v) => !v),
                  },
                  {
                    label: "Open late",
                    active: openLate,
                    toggle: () => setOpenLateOverride(!openLate),
                  },
                  {
                    label: "Nearby",
                    active: nearbyOnly,
                    toggle: () => setNearbyOnly((v) => !v),
                  },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.toggle}
                    className={`min-h-[38px] shrink-0 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer ${
                      chip.active
                        ? "border-[#FC8019] bg-[#FC8019] text-white"
                        : "border-[#EADFD3] bg-white text-[#1F1F1F] hover:bg-[#FFF1E4]"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSuggestOpen(true)}
                className="flex w-full min-h-[44px] items-center justify-between rounded-[14px] border border-[#FC8019]/35 bg-[#FFF1E4] px-4 py-2.5 text-left cursor-pointer hover:bg-[#ffe5cd]"
              >
                <span className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#E26A06]">
                  <Sparkles className="h-4 w-4" />
                  Suggest for our group
                </span>
                <span className="text-[12px] font-semibold text-[#1F1F1F]">
                  Quick picks →
                </span>
              </button>

              {notice ? (
                <p className="rounded-[12px] bg-[#FFF1E4] px-3 py-2 text-[12px] font-semibold text-[#E26A06]">
                  {notice}
                </p>
              ) : null}

              {/* Restaurant cards */}
              {loading ? (
                <div className="space-y-3">
                  <CardSkeleton />
                  <CardSkeleton />
                  <CardSkeleton />
                </div>
              ) : filteredRestaurants.length === 0 ? (
                <EmptyState
                  emoji="🍽️"
                  title="No matching restaurants"
                  description="Try clearing a filter chip or searching for another dish."
                  action={
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setQuery("");
                        setVegOnly(false);
                        setUnderRs150(false);
                        setOpenLateOverride(false);
                        setNearbyOnly(false);
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {filteredRestaurants.map((restaurant) => {
                    const countInCart = activeGroup.items
                      .filter((i) => i.restaurantId === restaurant.id)
                      .reduce((sum, i) => sum + i.qty, 0);
                    const proximity = getRestaurantProximityTag(
                      restaurant,
                      cartRestaurants,
                    );

                    return (
                      <RestaurantCard
                        key={restaurant.id}
                        restaurant={restaurant}
                        href={`/g/${activeGroup.code}/r/${restaurant.id}`}
                        proximity={proximity}
                        itemCountInCart={countInCart}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* Floating Group Cart bar */}
            <div className="sticky bottom-3 z-20 mx-[22px] mb-3">
              <Link
                href={`/g/${activeGroup.code}/cart`}
                className="flex h-[54px] items-center justify-between rounded-[16px] bg-[#FC8019] px-5 text-white shadow-[0_10px_24px_rgba(252,128,25,0.35)] hover:bg-[#E26A06]"
              >
                <span className="inline-flex items-center gap-2 text-[14px] font-extrabold">
                  <ShoppingBag className="h-5 w-5" />
                  Group cart: {totalItems}{" "}
                  {totalItems === 1 ? "item" : "items"}
                </span>
                <span className="text-[13px] font-extrabold">View cart →</span>
              </Link>
            </div>

            {/* Suggest for our group sheet */}
            <BottomSheet
              open={suggestOpen}
              onClose={() => setSuggestOpen(false)}
              title="Suggest for our group"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <TextField
                    type="number"
                    label="Group budget target (Rs.)"
                    value={groupBudgetRs}
                    onChange={(e) => setGroupBudgetRs(e.target.value)}
                    helperText="For ranking only"
                  />
                  <div className="space-y-1.5">
                    <p className="text-[13px] font-semibold text-[#1F1F1F]">
                      Group preference
                    </p>
                    <select
                      value={vegPref}
                      onChange={(e) =>
                        setVegPref(e.target.value as "mixed" | "veg" | "nonveg")
                      }
                      className="w-full min-h-[48px] rounded-[14px] border border-[#EADFD3] bg-white px-3 text-[15px] font-semibold"
                    >
                      <option value="mixed">Veg + Non-veg</option>
                      <option value="veg">Pure Veg</option>
                      <option value="nonveg">Non-veg heavy</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {suggestions.map((s) => (
                    <Link
                      key={s.restaurant.id}
                      href={`/g/${activeGroup.code}/r/${s.restaurant.id}`}
                      onClick={() => setSuggestOpen(false)}
                      className="flex items-center justify-between gap-3 rounded-[16px] border border-[#EADFD3] bg-[#FFFDFB] p-3.5 hover:border-[#FC8019]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-[26px]" aria-hidden>
                          {s.restaurant.emoji}
                        </span>
                        <div className="min-w-0">
                          <h4 className="truncate text-[14px] font-extrabold text-[#1F1F1F]">
                            {s.restaurant.name}
                          </h4>
                          <p className="truncate text-[12px] text-[#1E9E5A] font-semibold">
                            {s.reasons.join(" • ")}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[12px] font-extrabold text-[#FC8019]">
                        Menu →
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </BottomSheet>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={null}>
      <BrowseInner />
    </Suspense>
  );
}
