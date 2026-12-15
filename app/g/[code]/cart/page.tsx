"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Minus, Plus, Store, Utensils } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { formatRs } from "@/lib/domain/money";
import { computeSplit } from "@/lib/domain/split";
import { RESTAURANTS_BY_ID } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { TimerPill } from "@/components/ui/TimerPill";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function CartInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();
  const reduced = useReducedMotion();

  const user = useSquadStore((s) => s.user);
  const updateItem = useSquadStore((s) => s.updateItem);
  const closeGroupCart = useSquadStore((s) => s.closeGroupCart);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [closeError, setCloseError] = useState("");

  return (
    <GroupRouteGuard code={code} page="cart">
      {(group) => {
        const isOrganizer = user?.id === group.organizerId;
        const split = computeSplit({
          items: group.items,
          members: group.members,
          restaurantsById: RESTAURANTS_BY_ID,
          mode: group.splitMode,
        });

        const membersById = Object.fromEntries(
          group.members.map((m) => [m.userId, m]),
        );

        // Find a friend whose restaurant has met minimum order for helpful suggestion
        const healthySummary = split.restaurantSummaries.find(
          (r) => r.shortfallPaise === 0,
        );
        const healthyFriend = healthySummary
          ? group.members.find((m) => healthySummary.memberIds.includes(m.userId))
              ?.name
          : undefined;

        return (
          <PhoneShell
            headerTitle="Shared cart"
            backHref={`/g/${group.code}/browse`}
            headerRight={<TimerPill deadlineAt={group.deadlineAt} />}
          >
            <div className="px-[22px] py-5 space-y-5 pb-28">
              {group.items.length === 0 ? (
                <EmptyState
                  emoji="🛒"
                  title="Your shared cart is empty"
                  description="Pick food from any restaurant—your friends' picks will slide in here live."
                  action={
                    <Button
                      onClick={() => router.push(`/g/${group.code}/browse`)}
                    >
                      Browse restaurants
                    </Button>
                  }
                />
              ) : (
                <>
                  {/* Discount progress banner */}
                  <div className="rounded-[18px] border border-[#EADFD3] bg-[#FFF1E4]/70 p-3.5 text-[13px] font-semibold text-[#1F1F1F]">
                    {split.discountApplied ? (
                      <span className="text-[#1E9E5A] font-extrabold">
                        10% group discount active! Saving{" "}
                        {formatRs(split.groupSavingsPaise)} across{" "}
                        {split.payingMemberCount} friends.
                      </span>
                    ) : (
                      <span>
                        {split.payingMemberCount} of 3 paying friends added food.
                        Add {Math.max(1, 3 - split.payingMemberCount)} more for
                        10% off!
                      </span>
                    )}
                  </div>

                  {/* Grouped by restaurant */}
                  {split.restaurantSummaries.map((restSummary) => {
                    const rest = RESTAURANTS_BY_ID[restSummary.restaurantId];
                    const restItems = group.items.filter(
                      (i) => i.restaurantId === restSummary.restaurantId,
                    );
                    const pct =
                      restSummary.minOrderPaise > 0
                        ? Math.min(
                            100,
                            (restSummary.itemsSubtotalPaise /
                              restSummary.minOrderPaise) *
                              100,
                          )
                        : 100;

                    return (
                      <section
                        key={restSummary.restaurantId}
                        className="rounded-[20px] border border-[#EADFD3] bg-white p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[24px]" aria-hidden>
                              {restSummary.restaurantEmoji}
                            </span>
                            <div className="min-w-0">
                              <h2 className="truncate text-[16px] font-extrabold text-[#1F1F1F]">
                                {restSummary.restaurantName}
                              </h2>
                              <p className="text-[12px] text-[#6B6B6B]">
                                Subtotal {formatRs(restSummary.itemsSubtotalPaise)} •
                                Fee {formatRs(restSummary.totalFeePaise)} split
                              </p>
                            </div>
                          </div>
                          <Link
                            href={`/g/${group.code}/r/${restSummary.restaurantId}`}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] bg-[#FFF1E4] px-2.5 text-[12px] font-extrabold text-[#E26A06]"
                          >
                            <Store className="h-3.5 w-3.5" />+ Add
                          </Link>
                        </div>

                        {/* Minimum order helper card */}
                        {restSummary.shortfallPaise > 0 ? (
                          <div className="rounded-[14px] border border-[#FC8019]/40 bg-[#FFF1E4]/70 p-3 space-y-2">
                            <div className="flex items-center justify-between text-[12px] font-bold text-[#E26A06]">
                              <span>
                                Add {formatRs(restSummary.shortfallPaise)} more
                                {healthyFriend &&
                                healthySummary?.restaurantId !==
                                  restSummary.restaurantId
                                  ? ` or join ${healthyFriend}'s order`
                                  : ""}
                              </span>
                              <span>
                                Min {formatRs(restSummary.minOrderPaise)}
                              </span>
                            </div>
                            <ProgressBar value={pct} color="orange" />
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold text-[#1E9E5A]">
                              <span>Minimum order reached</span>
                              <span>
                                {formatRs(restSummary.itemsSubtotalPaise)} /{" "}
                                {formatRs(restSummary.minOrderPaise)}
                              </span>
                            </div>
                            <ProgressBar value={100} color="green" />
                          </div>
                        )}

                        {/* Items in this restaurant */}
                        <div className="divide-y divide-[#EADFD3]/70">
                          <AnimatePresence initial={false}>
                            {restItems.map((item) => {
                              const owner = membersById[item.memberId];
                              const isMine = item.memberId === user?.id;

                              return (
                                <motion.div
                                  key={item.id}
                                  initial={
                                    reduced
                                      ? { opacity: 1 }
                                      : { opacity: 0, x: -12 }
                                  }
                                  animate={{ opacity: 1, x: 0 }}
                                  exit={
                                    reduced
                                      ? { opacity: 0 }
                                      : { opacity: 0, height: 0 }
                                  }
                                  transition={{ duration: 0.2 }}
                                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <Avatar
                                      name={owner?.name ?? "?"}
                                      color={owner?.avatarColor ?? "#FC8019"}
                                      size="sm"
                                    />
                                    <div className="min-w-0">
                                      <p className="truncate text-[14px] font-bold text-[#1F1F1F]">
                                        {item.name}
                                      </p>
                                      <p className="text-[12px] text-[#6B6B6B]">
                                        {owner?.name ?? "Friend"} •{" "}
                                        {formatRs(item.pricePaise * item.qty)}
                                      </p>
                                    </div>
                                  </div>

                                  {isMine && rest ? (
                                    <div className="flex items-center rounded-[10px] border border-[#FC8019] bg-[#FFF1E4] text-[#E26A06]">
                                      <button
                                        type="button"
                                        aria-label={`Decrease ${item.name}`}
                                        onClick={() => {
                                          const menuObj = rest.menu.find(
                                            (m) => m.id === item.menuItemId,
                                          );
                                          if (menuObj) {
                                            void updateItem(
                                              group.code,
                                              rest,
                                              menuObj,
                                              -1,
                                            );
                                          }
                                        }}
                                        className="flex h-9 w-8 items-center justify-center cursor-pointer"
                                      >
                                        <Minus className="h-3.5 w-3.5" />
                                      </button>
                                      <span className="min-w-[20px] text-center text-[13px] font-extrabold">
                                        {item.qty}
                                      </span>
                                      <button
                                        type="button"
                                        aria-label={`Increase ${item.name}`}
                                        onClick={() => {
                                          const menuObj = rest.menu.find(
                                            (m) => m.id === item.menuItemId,
                                          );
                                          if (menuObj) {
                                            void updateItem(
                                              group.code,
                                              rest,
                                              menuObj,
                                              1,
                                            );
                                          }
                                        }}
                                        className="flex h-9 w-8 items-center justify-center cursor-pointer"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="rounded-full bg-[#F4EFEA] px-2.5 py-1 text-[12px] font-bold text-[#6B6B6B]">
                                      ×{item.qty}
                                    </span>
                                  )}
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>
                        </div>
                      </section>
                    );
                  })}

                  <Button
                    variant="ghost"
                    onClick={() => router.push(`/g/${group.code}/browse`)}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Utensils className="h-4 w-4 text-[#FC8019]" />
                      Add from another restaurant
                    </span>
                  </Button>

                  {closeError ? (
                    <div
                      role="alert"
                      className="rounded-[14px] border border-[#D6361F]/35 bg-[#D6361F]/8 p-3.5 text-[13px] font-semibold text-[#D6361F]"
                    >
                      {closeError}
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {group.items.length > 0 ? (
              <div className="sticky bottom-0 z-20 border-t border-[#EADFD3] bg-white px-[22px] py-3.5">
                {isOrganizer ? (
                  <Button
                    size="big"
                    onClick={async () => {
                      const res = await closeGroupCart(group.code);
                      if (!res.ok) {
                        setCloseError(res.error ?? "Cannot close cart yet.");
                        pushToast(res.error ?? "Minimum order not met", "error");
                        return;
                      }
                      setCloseError("");
                      router.push(`/g/${group.code}/split`);
                    }}
                  >
                    Close cart ({formatRs(split.groupSubtotalPaise)})
                  </Button>
                ) : (
                  <div className="rounded-[14px] bg-[#FFF1E4] px-4 py-3 text-center text-[13px] font-semibold text-[#E26A06]">
                    Waiting for organizer to close cart • Total{" "}
                    {formatRs(split.groupSubtotalPaise)}
                  </div>
                )}
              </div>
            ) : null}
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={null}>
      <CartInner />
    </Suspense>
  );
}
