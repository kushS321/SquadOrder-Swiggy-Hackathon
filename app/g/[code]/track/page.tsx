"use client";

import { BellRing, CheckCircle2, MapPin, Navigation } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { DELIVERY_STEPS } from "@/lib/domain/types";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Button } from "@/components/ui/Button";
import { StatusTag } from "@/components/ui/StatusTag";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function TrackInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();

  const deliverySpeed = useSquadStore((s) => s.deliverySpeed);
  const advanceDelivery = useSquadStore((s) => s.advanceDelivery);
  const group = useSquadStore((s) => s.groups[code]);

  // Simulated timer advancing order statuses according to demo speed (x1, x5, x20)
  useEffect(() => {
    if (!group) return;
    if (group.status !== "ORDERED" && group.status !== "DELIVERING") return;

    const intervalMs = Math.max(1100, Math.round(12000 / deliverySpeed));
    const id = setInterval(() => {
      void advanceDelivery(group.code);
    }, intervalMs);
    return () => clearInterval(id);
  }, [group, deliverySpeed, advanceDelivery]);

  return (
    <GroupRouteGuard code={code} page="track">
      {(activeGroup) => {
        const arrivedOrders = activeGroup.orders.filter(
          (o) => o.step === "Arrived",
        );
        const allArrived =
          activeGroup.orders.length > 0 &&
          arrivedOrders.length === activeGroup.orders.length;

        return (
          <PhoneShell headerTitle="Live tracking">
            <div className="px-[22px] py-5 space-y-5 pb-12">
              {/* Pickup alert banner */}
              {arrivedOrders.length > 0 ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-[18px] bg-[#1E9E5A] p-4 text-white shadow-md"
                >
                  <BellRing className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-[15px] font-extrabold">
                      Your food reached the gate. Come pick it up!
                    </p>
                    <p className="mt-0.5 text-[12px] text-white/90">
                      Arrived at {activeGroup.dropPoint}:{" "}
                      {arrivedOrders.map((o) => o.restaurantName).join(", ")}
                    </p>
                  </div>
                </div>
              ) : null}

              {/* Campus Drop Point Map Placeholder */}
              <div className="relative overflow-hidden rounded-[22px] border border-[#EADFD3] bg-gradient-to-br from-[#FFF1E4] via-[#fff8f0] to-[#fde5cf] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#E26A06]">
                      Shared drop point
                    </p>
                    <h1 className="text-[18px] font-extrabold text-[#1F1F1F]">
                      {activeGroup.dropPoint}
                    </h1>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#1F1F1F] border border-[#EADFD3]">
                    <Navigation className="h-3 w-3 text-[#FC8019]" />
                    Sim x{deliverySpeed}
                  </span>
                </div>

                {/* Stylized campus paths */}
                <div className="mt-4 flex items-center justify-between rounded-[16px] bg-white/85 px-4 py-3 border border-[#EADFD3]">
                  <div className="flex -space-x-1.5">
                    {activeGroup.orders.map((o) => (
                      <span
                        key={o.id}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EADFD3] bg-white text-[18px] shadow-xs"
                        title={o.restaurantName}
                      >
                        {o.restaurantEmoji}
                      </span>
                    ))}
                  </div>
                  <div className="mx-3 flex-1 border-t-2 border-dashed border-[#FC8019]" />
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FC8019] text-white shadow">
                    <MapPin className="h-5 w-5" />
                  </div>
                </div>

                <p className="mt-2.5 text-[11px] text-[#6B6B6B]">
                  Delivered together to {activeGroup.dropPoint}. Separate
                  restaurant orders show individual ETAs below.
                </p>
              </div>

              {/* Per-restaurant order status cards */}
              <div className="space-y-3">
                {activeGroup.orders.map((order) => {
                  const currentIdx = DELIVERY_STEPS.indexOf(order.step);
                  return (
                    <div
                      key={order.id}
                      className="rounded-[20px] border border-[#EADFD3] bg-white p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[24px]" aria-hidden>
                            {order.restaurantEmoji}
                          </span>
                          <div className="min-w-0">
                            <h2 className="truncate text-[15px] font-extrabold text-[#1F1F1F]">
                              {order.restaurantName}
                            </h2>
                            <p className="text-[11px] text-[#6B6B6B]">
                              Order {order.swiggyOrderId}
                            </p>
                          </div>
                        </div>

                        <StatusTag
                          label={
                            order.step === "Arrived"
                              ? "Arrived"
                              : `ETA ${order.etaMinutes} min`
                          }
                          tone={order.step === "Arrived" ? "green" : "orange"}
                        />
                      </div>

                      {/* 4-step stepper */}
                      <div className="grid grid-cols-4 gap-1.5 pt-1">
                        {DELIVERY_STEPS.map((step, idx) => {
                          const done = idx <= currentIdx;
                          return (
                            <div key={step} className="space-y-1">
                              <div
                                className={`h-2 rounded-full transition-colors ${
                                  done ? "bg-[#1E9E5A]" : "bg-[#EADFD3]"
                                }`}
                              />
                              <p
                                className={`text-[10px] font-bold leading-tight ${
                                  done ? "text-[#1F1F1F]" : "text-[#6B6B6B]"
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {allArrived || activeGroup.status === "DONE" ? (
                <Button
                  size="big"
                  onClick={() => router.push(`/g/${activeGroup.code}/done`)}
                >
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    View order summary
                  </span>
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => void advanceDelivery(activeGroup.code)}
                >
                  Simulate next delivery update
                </Button>
              )}
            </div>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={null}>
      <TrackInner />
    </Suspense>
  );
}
