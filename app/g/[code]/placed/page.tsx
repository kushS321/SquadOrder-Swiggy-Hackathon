"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, MapPin, RefreshCw } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatRs } from "@/lib/domain/money";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Button } from "@/components/ui/Button";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function PlacedInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();
  const reduced = useReducedMotion();

  const placeAllGroupOrders = useSquadStore((s) => s.placeAllGroupOrders);
  const placingOrdersForCode = useSquadStore((s) => s.placingOrdersForCode);

  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  const group = useSquadStore((s) => s.groups[code]);

  useEffect(() => {
    if (group && group.status === "LOCKED" && group.orders.length === 0) {
      void placeAllGroupOrders(group.code).then((res) => {
        if (!res.ok) setOrderError(res.error ?? "Could not place orders.");
        if (res.notice) setOrderNotice(res.notice);
      });
    }
  }, [group, placeAllGroupOrders]);

  return (
    <GroupRouteGuard code={code} page="placed">
      {(activeGroup) => {
        const isPlacing =
          placingOrdersForCode === activeGroup.code ||
          activeGroup.orders.length === 0;

        return (
          <PhoneShell headerTitle="Orders placed">
            <div className="px-[22px] py-7 space-y-6">
              {/* Merging animation */}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="relative flex h-20 items-center justify-center gap-2">
                  {activeGroup.orders.map((ord, idx) => (
                    <motion.div
                      key={ord.id}
                      initial={
                        reduced
                          ? false
                          : { x: (idx - 1) * 28, opacity: 0, scale: 0.8 }
                      }
                      animate={{ x: 0, opacity: 1, scale: 1 }}
                      transition={{ duration: 0.45, delay: idx * 0.08 }}
                      className="flex h-14 w-14 items-center justify-center rounded-[16px] border border-[#EADFD3] bg-[#FFF1E4] text-[26px] shadow-sm"
                    >
                      <span aria-hidden>{ord.restaurantEmoji}</span>
                    </motion.div>
                  ))}
                  {activeGroup.orders.length === 0 ? (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1E9E5A]/15 text-[#1E9E5A]">
                      <CheckCircle2 className="h-9 w-9" />
                    </div>
                  ) : null}
                </div>

                <h1 className="text-[24px] font-extrabold text-[#1F1F1F]">
                  {isPlacing
                    ? "Placing your restaurant orders..."
                    : "Your orders are placed!"}
                </h1>
                <p className="text-[14px] text-[#6B6B6B]">
                  {activeGroup.orders.length} separate Swiggy{" "}
                  {activeGroup.orders.length === 1 ? "order" : "orders"} sent
                  for your group.
                </p>
              </div>

              {/* Honest drop point info box */}
              <div className="flex items-start gap-3 rounded-[18px] border border-[#1E9E5A]/30 bg-[#1E9E5A]/10 p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1E9E5A]" />
                <div className="space-y-0.5">
                  <p className="text-[14px] font-extrabold text-[#1F1F1F]">
                    Delivered together to {activeGroup.dropPoint}
                  </p>
                  <p className="text-[12px] text-[#6B6B6B]">
                    Each restaurant gets its own order with a shared drop
                    location so nearby pickups arrive in the same window.
                  </p>
                </div>
              </div>

              {orderError ? (
                <div
                  role="alert"
                  className="rounded-[16px] border border-[#D6361F]/35 bg-[#D6361F]/8 p-4 space-y-3"
                >
                  <p className="text-[13px] font-semibold text-[#D6361F]">
                    {orderError}
                  </p>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setOrderError(null);
                      void placeAllGroupOrders(activeGroup.code, true);
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw className="h-4 w-4" />
                      Retry placing orders
                    </span>
                  </Button>
                </div>
              ) : null}

              {orderNotice ? (
                <p className="rounded-[12px] bg-[#FFF1E4] px-3 py-2 text-[12px] font-semibold text-[#E26A06]">
                  {orderNotice}
                </p>
              ) : null}

              {/* Per-restaurant order rows */}
              <div className="space-y-2.5">
                {activeGroup.orders.map((ord) => {
                  const itemCount = ord.items.reduce((s, i) => s + i.qty, 0);
                  return (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-[26px]" aria-hidden>
                          {ord.restaurantEmoji}
                        </span>
                        <div className="min-w-0">
                          <h2 className="truncate text-[15px] font-extrabold text-[#1F1F1F]">
                            {ord.restaurantName}
                          </h2>
                          <p className="text-[12px] text-[#6B6B6B]">
                            {itemCount} {itemCount === 1 ? "item" : "items"} •{" "}
                            {formatRs(ord.subtotalPaise)} • Ref{" "}
                            {ord.swiggyOrderId}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#FFF1E4] px-2.5 py-1 text-[11px] font-extrabold text-[#E26A06]">
                        ~{ord.etaMinutes} min
                      </span>
                    </div>
                  );
                })}
              </div>

              <Button
                size="big"
                disabled={activeGroup.orders.length === 0}
                onClick={() => router.push(`/g/${activeGroup.code}/track`)}
              >
                Track live orders
              </Button>
            </div>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function PlacedPage() {
  return (
    <Suspense fallback={null}>
      <PlacedInner />
    </Suspense>
  );
}
