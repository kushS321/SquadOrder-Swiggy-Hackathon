"use client";

import { Sparkles } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { formatRs } from "@/lib/domain/money";
import { computeSplit } from "@/lib/domain/split";
import { RESTAURANTS_BY_ID } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function SplitInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();

  const user = useSquadStore((s) => s.user);
  const setGroupSplitMode = useSquadStore((s) => s.setGroupSplitMode);
  const proceedToPay = useSquadStore((s) => s.proceedToPay);
  const pushToast = useSquadStore((s) => s.pushToast);

  return (
    <GroupRouteGuard code={code} page="split">
      {(group) => {
        const isOrganizer = user?.id === group.organizerId;
        const split = computeSplit({
          items: group.items,
          members: group.members,
          restaurantsById: RESTAURANTS_BY_ID,
          mode: group.splitMode,
        });
        const myBreakdown = split.memberBreakdowns.find(
          (b) => b.memberId === user?.id,
        );

        return (
          <PhoneShell headerTitle="Bill split" backHref={`/g/${group.code}`}>
            <div className="px-[22px] py-5 space-y-5 pb-28">
              {/* Highlighted "You pay" card */}
              <div className="rounded-[22px] bg-[#FC8019] p-5 text-white shadow-[0_12px_28px_rgba(252,128,25,0.28)]">
                <p className="text-[12px] font-bold uppercase tracking-wide text-white/85">
                  {myBreakdown ? "Your fair share" : "No items added"}
                </p>
                <p className="mt-1 text-[32px] font-extrabold leading-tight">
                  {myBreakdown
                    ? `You pay ${formatRs(myBreakdown.totalPaise)}`
                    : "You pay Rs. 0"}
                </p>
                {myBreakdown ? (
                  <p className="mt-1 text-[13px] text-white/90">
                    Items {formatRs(myBreakdown.subtotalPaise)}
                    {myBreakdown.discountPaise > 0
                      ? ` − ${formatRs(myBreakdown.discountPaise)} discount`
                      : ""}
                    {` + ${formatRs(myBreakdown.feeSharePaise)} fee share`}
                  </p>
                ) : (
                  <p className="mt-1 text-[13px] text-white/90">
                    You didn&apos;t add items, so you are excluded from paying.
                  </p>
                )}
              </div>

              {/* Group discount banner */}
              {split.discountApplied ? (
                <div className="rounded-[16px] border border-[#1E9E5A]/30 bg-[#1E9E5A]/10 p-3.5 space-y-0.5">
                  <p className="inline-flex items-center gap-1.5 text-[14px] font-extrabold text-[#1E9E5A]">
                    <Sparkles className="h-4 w-4" />
                    Group discount {split.discountPercent}% applied — Group
                    saves {formatRs(split.groupSavingsPaise)}
                  </p>
                  <p className="text-[11px] text-[#6B6B6B]">
                    Illustrative offer for {split.payingMemberCount}+ paying
                    friends; Swiggy would set live offer rules.
                  </p>
                </div>
              ) : (
                <div className="rounded-[16px] border border-[#EADFD3] bg-[#FFF1E4]/50 p-3.5 text-[12px] text-[#6B6B6B]">
                  Group discount ({split.discountPercent}% off) applies when{" "}
                  {split.discountMinMembers}+ paying friends order together.
                </div>
              )}

              {/* Split mode toggle */}
              <div className="space-y-1.5">
                <p className="text-[12px] font-extrabold uppercase tracking-wide text-[#6B6B6B]">
                  Fee split method
                </p>
                <div className="grid grid-cols-2 gap-2 rounded-[14px] border border-[#EADFD3] bg-[#FFF1E4]/40 p-1">
                  {(
                    [
                      { id: "byItems", label: "Split by items" },
                      { id: "equal", label: "Split equally" },
                    ] as const
                  ).map((opt) => {
                    const active = group.splitMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!isOrganizer && group.status !== "CLOSED"}
                        onClick={async () => {
                          const res = await setGroupSplitMode(
                            group.code,
                            opt.id,
                          );
                          if (!res.ok && res.error) {
                            pushToast(res.error, "error");
                          }
                        }}
                        className={`min-h-[42px] rounded-[10px] text-[13px] font-extrabold transition-colors cursor-pointer ${
                          active
                            ? "bg-white text-[#FC8019] shadow-sm"
                            : "text-[#6B6B6B] hover:text-[#1F1F1F]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Restaurant fees breakdown */}
              <section className="space-y-2">
                <h2 className="text-[15px] font-extrabold text-[#1F1F1F]">
                  Restaurant fees ({formatRs(split.groupFeesPaise)})
                </h2>
                <div className="space-y-2">
                  {split.restaurantSummaries.map((r) => (
                    <div
                      key={r.restaurantId}
                      className="flex items-center justify-between rounded-[16px] border border-[#EADFD3] bg-white px-4 py-3 text-[13px]"
                    >
                      <div>
                        <p className="font-bold text-[#1F1F1F]">
                          {r.restaurantEmoji} {r.restaurantName}
                        </p>
                        <p className="text-[11px] text-[#6B6B6B]">
                          Delivery {formatRs(r.deliveryFeePaise)} + Platform{" "}
                          {formatRs(r.platformFeePaise)} • Shared by{" "}
                          {group.splitMode === "byItems"
                            ? `${r.memberIds.length} ${r.memberIds.length === 1 ? "person" : "people"}`
                            : `all ${split.payingMemberCount}`}
                        </p>
                      </div>
                      <span className="font-extrabold text-[#1F1F1F]">
                        {formatRs(r.totalFeePaise)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Per-person breakdown cards */}
              <section className="space-y-2.5">
                <h2 className="text-[15px] font-extrabold text-[#1F1F1F]">
                  Per-person breakdown
                </h2>
                {split.memberBreakdowns.map((mb) => (
                  <div
                    key={mb.memberId}
                    className={`rounded-[18px] border p-4 space-y-2 ${
                      mb.memberId === user?.id
                        ? "border-[#FC8019] bg-[#FFF1E4]/50"
                        : "border-[#EADFD3] bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          name={mb.memberName}
                          color={mb.avatarColor}
                          size="sm"
                        />
                        <span className="text-[15px] font-extrabold text-[#1F1F1F]">
                          {mb.memberName}
                          {mb.memberId === user?.id ? " (You)" : ""}
                        </span>
                      </div>
                      <span className="text-[16px] font-extrabold text-[#1F1F1F]">
                        {formatRs(mb.totalPaise)}
                      </span>
                    </div>

                    <div className="space-y-1 text-[12px] text-[#6B6B6B]">
                      {mb.perRestaurant.map((pr) => (
                        <div
                          key={pr.restaurantId}
                          className="flex justify-between"
                        >
                          <span>
                            {pr.restaurantEmoji} {pr.restaurantName}
                          </span>
                          <span>
                            {formatRs(pr.itemsSubtotalPaise)}
                            {group.splitMode === "byItems"
                              ? ` + ${formatRs(pr.feeSharePaise)} fee`
                              : ""}
                          </span>
                        </div>
                      ))}
                      {mb.discountPaise > 0 ? (
                        <div className="flex justify-between text-[#1E9E5A] font-semibold">
                          <span>Group discount (10%)</span>
                          <span>-{formatRs(mb.discountPaise)}</span>
                        </div>
                      ) : null}
                      {group.splitMode === "equal" ? (
                        <div className="flex justify-between">
                          <span>Equal fee share</span>
                          <span>+{formatRs(mb.feeSharePaise)}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </section>
            </div>

            <div className="sticky bottom-0 z-20 border-t border-[#EADFD3] bg-white px-[22px] py-3.5">
              <Button
                size="big"
                onClick={async () => {
                  const res = await proceedToPay(group.code);
                  if (!res.ok && res.error) {
                    pushToast(res.error, "error");
                    return;
                  }
                  router.push(`/g/${group.code}/pay`);
                }}
              >
                Continue to pay
              </Button>
            </div>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function SplitPage() {
  return (
    <Suspense fallback={null}>
      <SplitInner />
    </Suspense>
  );
}
