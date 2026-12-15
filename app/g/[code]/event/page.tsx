"use client";

import { Calendar, Download, Users } from "lucide-react";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { formatRs, rupeesToPaise } from "@/lib/domain/money";
import { computeSplit } from "@/lib/domain/split";
import { RESTAURANTS_BY_ID } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function EventModeInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const updateEventConfig = useSquadStore((s) => s.updateEventConfig);

  return (
    <GroupRouteGuard code={code} page="event">
      {(group) => {
        const split = computeSplit({
          items: group.items,
          members: group.members,
          restaurantsById: RESTAURANTS_BY_ID,
          mode: group.splitMode,
        });
        const headcount = Math.max(1, group.eventConfig.headcount || 1);
        const targetBudgetTotal =
          group.eventConfig.perHeadBudgetPaise * headcount;
        const actualPerHead = Math.round(split.groupTotalPaise / headcount);

        return (
          <PhoneShell
            headerTitle="Club event invoice"
            backHref={`/g/${group.code}`}
          >
            <div className="px-[22px] py-6 space-y-6">
              <div className="rounded-[20px] border border-[#EADFD3] bg-[#FFF1E4]/65 p-5 space-y-2">
                <div className="flex items-center gap-2 text-[#E26A06]">
                  <Calendar className="h-5 w-5" />
                  <span className="text-[12px] font-extrabold uppercase tracking-wide">
                    Event mode summary
                  </span>
                </div>
                <h1 className="text-[22px] font-extrabold text-[#1F1F1F]">
                  {group.eventConfig.eventName || group.name}
                </h1>
                <p className="text-[13px] text-[#6B6B6B]">
                  Drop point: {group.dropPoint} • Code: {group.code}
                </p>
              </div>

              {/* Editable headcount & planning budget target (never enforced per person) */}
              <div className="no-print grid grid-cols-2 gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-4">
                <TextField
                  type="number"
                  label="Headcount"
                  value={String(headcount)}
                  onChange={(e) => {
                    const val = Number.parseInt(e.target.value, 10);
                    if (Number.isFinite(val) && val >= 1) {
                      void updateEventConfig(group.code, { headcount: val });
                    }
                  }}
                />
                <TextField
                  type="number"
                  label="Target / head (Rs.)"
                  value={String(
                    Math.round(group.eventConfig.perHeadBudgetPaise / 100),
                  )}
                  onChange={(e) => {
                    const val = Number.parseInt(e.target.value, 10);
                    if (Number.isFinite(val) && val >= 0) {
                      void updateEventConfig(group.code, {
                        perHeadBudgetPaise: rupeesToPaise(val),
                      });
                    }
                  }}
                  helperText="Reference target only"
                />
              </div>

              {/* Combined Invoice Summary */}
              <section className="rounded-[20px] border border-[#EADFD3] bg-white p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#EADFD3] pb-3">
                  <div>
                    <h2 className="text-[16px] font-extrabold text-[#1F1F1F]">
                      Combined event invoice
                    </h2>
                    <p className="text-[12px] text-[#6B6B6B]">
                      {new Date(group.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E4] px-3 py-1 text-[12px] font-extrabold text-[#E26A06]">
                    <Users className="h-3.5 w-3.5" />
                    {headcount} attendees
                  </span>
                </div>

                {/* Restaurant lines */}
                <div className="space-y-2 text-[13px]">
                  {split.restaurantSummaries.length === 0 ? (
                    <p className="text-[#6B6B6B]">
                      No food items added to this event order yet.
                    </p>
                  ) : (
                    split.restaurantSummaries.map((r) => (
                      <div
                        key={r.restaurantId}
                        className="flex justify-between"
                      >
                        <span className="font-semibold text-[#1F1F1F]">
                          {r.restaurantEmoji} {r.restaurantName}
                        </span>
                        <span className="font-bold text-[#1F1F1F]">
                          {formatRs(r.itemsSubtotalPaise)} (+{" "}
                          {formatRs(r.totalFeePaise)} fees)
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-1.5 border-t border-[#EADFD3] pt-3 text-[13px]">
                  <div className="flex justify-between text-[#6B6B6B]">
                    <span>Items subtotal</span>
                    <span>{formatRs(split.groupSubtotalPaise)}</span>
                  </div>
                  <div className="flex justify-between text-[#1E9E5A] font-semibold">
                    <span>Group discount (10%)</span>
                    <span>-{formatRs(split.groupDiscountPaise)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B6B6B]">
                    <span>Delivery & platform fees</span>
                    <span>{formatRs(split.groupFeesPaise)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#EADFD3] text-[16px] font-extrabold text-[#1F1F1F]">
                    <span>Combined total</span>
                    <span>{formatRs(split.groupTotalPaise)}</span>
                  </div>
                </div>

                <div className="rounded-[14px] bg-[#FFF1E4]/70 p-3 text-[12px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#6B6B6B]">
                      Target budget ({headcount} ×{" "}
                      {formatRs(group.eventConfig.perHeadBudgetPaise)})
                    </span>
                    <span className="font-bold text-[#1F1F1F]">
                      {formatRs(targetBudgetTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6B6B]">Actual cost / head</span>
                    <span className="font-extrabold text-[#E26A06]">
                      {formatRs(actualPerHead)}
                    </span>
                  </div>
                </div>
              </section>

              <div className="no-print">
                <Button size="big" onClick={() => window.print()}>
                  <span className="inline-flex items-center gap-2">
                    <Download className="h-5 w-5" />
                    Download invoice
                  </span>
                </Button>
              </div>
            </div>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function EventPage() {
  return (
    <Suspense fallback={null}>
      <EventModeInner />
    </Suspense>
  );
}
