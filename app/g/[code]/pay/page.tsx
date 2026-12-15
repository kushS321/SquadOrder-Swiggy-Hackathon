"use client";

import { AlertTriangle, Bell, CheckCircle2, Lock, UserX } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { formatRs } from "@/lib/domain/money";
import { computeSplit } from "@/lib/domain/split";
import { RESTAURANTS_BY_ID } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusTag } from "@/components/ui/StatusTag";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

const UPI_OPTIONS = [
  { id: "Google Pay", badge: "GPay" },
  { id: "PhonePe", badge: "Pe" },
  { id: "Paytm", badge: "Paytm" },
  { id: "Other UPI", badge: "UPI" },
];

function PayInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();

  const user = useSquadStore((s) => s.user);
  const payMyShare = useSquadStore((s) => s.payMyShare);
  const placeAllGroupOrders = useSquadStore((s) => s.placeAllGroupOrders);
  const removePendingMembers = useSquadStore((s) => s.removePendingMembers);
  const sendPaymentReminders = useSquadStore((s) => s.sendPaymentReminders);
  const cancelGroupOrder = useSquadStore((s) => s.cancelGroupOrder);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [selectedUpi, setSelectedUpi] = useState("Google Pay");
  const [payingNow, setPayingNow] = useState(false);

  return (
    <GroupRouteGuard code={code} page="pay">
      {(group) => {
        const isOrganizer = user?.id === group.organizerId;
        const split = computeSplit({
          items: group.items,
          members: group.members,
          restaurantsById: RESTAURANTS_BY_ID,
          mode: group.splitMode,
        });

        const payingMembers = group.members.filter(
          (m) => m.paymentStatus !== "none",
        );
        const paidCount = payingMembers.filter(
          (m) => m.paymentStatus === "paid",
        ).length;
        const pendingCount = payingMembers.length - paidCount;
        const pct =
          payingMembers.length > 0
            ? (paidCount / payingMembers.length) * 100
            : 100;

        const myMember = group.members.find((m) => m.userId === user?.id);
        const myBreakdown = split.memberBreakdowns.find(
          (b) => b.memberId === user?.id,
        );
        const canIPay =
          myMember?.paymentStatus === "pending" && Boolean(myBreakdown);

        return (
          <PhoneShell
            headerTitle="Pay your share"
            backHref={`/g/${group.code}/split`}
          >
            <div className="px-[22px] py-5 space-y-5 pb-12">
              {/* Payment progress card */}
              <div className="rounded-[20px] border border-[#EADFD3] bg-[#FFF1E4]/65 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-extrabold text-[#1F1F1F]">
                    {paidCount} of {payingMembers.length} paid
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#E26A06]">
                    <Lock className="h-3.5 w-3.5" />
                    Simulated UPI
                  </span>
                </div>
                <ProgressBar
                  value={pct}
                  color={paidCount === payingMembers.length ? "green" : "orange"}
                  label="Member payment progress"
                />
                <p className="text-[12px] font-semibold text-[#6B6B6B]">
                  Cart locks when everyone has paid
                </p>
              </div>

              {/* Flagged below-minimum warning after removing unpaid members */}
              {group.belowMinWarnings && group.belowMinWarnings.length > 0 ? (
                <div
                  role="alert"
                  className="rounded-[18px] border border-[#D6361F]/40 bg-[#D6361F]/8 p-4 space-y-2"
                >
                  <div className="flex items-center gap-2 text-[14px] font-extrabold text-[#D6361F]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Minimum order warning after cutoff</span>
                  </div>
                  {group.belowMinWarnings.map((w, idx) => (
                    <p key={idx} className="text-[12px] text-[#1F1F1F]">
                      {w}
                    </p>
                  ))}
                  {isOrganizer ? (
                    <Button
                      variant="danger"
                      onClick={async () => {
                        await cancelGroupOrder(group.code);
                        router.push("/home");
                      }}
                    >
                      Cancel & refund all (simulated)
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {/* Member payment checklist */}
              <section className="space-y-2">
                <h2 className="text-[15px] font-extrabold text-[#1F1F1F]">
                  Friends
                </h2>
                <div className="space-y-2">
                  {group.members.map((m) => {
                    const share = split.memberBreakdowns.find(
                      (b) => b.memberId === m.userId,
                    );
                    if (m.paymentStatus === "none") return null;

                    const isPaid = m.paymentStatus === "paid";
                    return (
                      <div
                        key={m.userId}
                        className="rounded-[16px] border border-[#EADFD3] bg-white p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              name={m.name}
                              color={m.avatarColor}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-extrabold text-[#1F1F1F]">
                                {m.name}
                                {m.userId === user?.id ? " (You)" : ""}
                              </p>
                              <p className="text-[12px] text-[#6B6B6B]">
                                {formatRs(
                                  share?.totalPaise ?? m.paidAmountPaise ?? 0,
                                )}
                                {m.paidVia ? ` via ${m.paidVia}` : ""}
                              </p>
                            </div>
                          </div>
                          <StatusTag
                            label={isPaid ? "Paid" : "Pending"}
                            tone={isPaid ? "green" : "orange"}
                          />
                        </div>
                        {m.adjustmentNote ? (
                          <p className="pl-10 text-[12px] font-bold text-[#1E9E5A]">
                            {m.adjustmentNote}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* My payment section */}
              {canIPay && myBreakdown ? (
                <section className="space-y-3 rounded-[20px] border border-[#EADFD3] bg-white p-4">
                  <h2 className="text-[15px] font-extrabold text-[#1F1F1F]">
                    Pay with UPI (simulated)
                  </h2>
                  <div className="space-y-2">
                    {UPI_OPTIONS.map((opt) => {
                      const active = selectedUpi === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedUpi(opt.id)}
                          className={`flex w-full min-h-[48px] items-center justify-between rounded-[14px] border px-3.5 text-left transition-colors cursor-pointer ${
                            active
                              ? "border-[#FC8019] bg-[#FFF1E4]/70"
                              : "border-[#EADFD3] bg-white hover:bg-[#FFFDFB]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-8 w-11 items-center justify-center rounded-[8px] bg-[#1F1F1F] text-[11px] font-extrabold text-white">
                              {opt.badge}
                            </span>
                            <span className="text-[14px] font-bold text-[#1F1F1F]">
                              {opt.id}
                            </span>
                          </div>
                          <span
                            className={`h-4 w-4 rounded-full border-2 ${
                              active
                                ? "border-[#FC8019] bg-[#FC8019]"
                                : "border-[#EADFD3]"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <Button
                    size="big"
                    loading={payingNow}
                    disabled={payingNow}
                    onClick={async () => {
                      if (payingNow) return;
                      setPayingNow(true);
                      const res = await payMyShare(group.code, selectedUpi);
                      setPayingNow(false);
                      if (!res.ok) {
                        pushToast(res.error ?? "Payment failed", "error");
                        return;
                      }
                      pushToast("Payment recorded!", "success");
                      if (res.locked) {
                        router.push(`/g/${group.code}/placed`);
                      }
                    }}
                  >
                    Pay {formatRs(myBreakdown.totalPaise)}
                  </Button>
                </section>
              ) : myMember?.paymentStatus === "paid" ? (
                <div className="space-y-3 rounded-[18px] border border-[#1E9E5A]/30 bg-[#1E9E5A]/10 p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-[#1E9E5A]" />
                    <div>
                      <p className="text-[14px] font-extrabold text-[#1E9E5A]">
                        You&apos;ve paid {formatRs(myMember.paidAmountPaise ?? 0)}!
                      </p>
                      <p className="text-[12px] text-[#6B6B6B]">
                        {pendingCount > 0
                          ? `Waiting for ${pendingCount} more ${pendingCount === 1 ? "friend" : "friends"} to pay.`
                          : "Everyone paid — finalizing your orders!"}
                      </p>
                    </div>
                  </div>
                  {pendingCount === 0 && isOrganizer ? (
                    <Button
                      size="big"
                      onClick={async () => {
                        await placeAllGroupOrders(group.code);
                        router.push(`/g/${group.code}/placed`);
                      }}
                    >
                      Complete & place orders
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {/* Reminder & Organizer cutoff controls */}
              {pendingCount > 0 ? (
                <div className="space-y-2.5 pt-1">
                  <Button
                    variant="ghost"
                    onClick={() => void sendPaymentReminders(group.code)}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Bell className="h-4 w-4 text-[#FC8019]" />
                      Remind pending friends
                    </span>
                  </Button>

                  {isOrganizer ? (
                    <Button
                      variant="subtle"
                      onClick={async () => {
                        const res = await removePendingMembers(group.code);
                        if (!res.ok && res.error) {
                          pushToast(res.error, "error");
                          return;
                        }
                        if (
                          res.flaggedRestaurants &&
                          res.flaggedRestaurants.length > 0
                        ) {
                          pushToast(
                            "Removed pending members — check minimum order warning",
                            "error",
                          );
                        } else {
                          pushToast(
                            "Removed pending members & updated split",
                            "success",
                          );
                          router.push(`/g/${group.code}/placed`);
                        }
                      }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <UserX className="h-4 w-4" />
                        Remove pending members and continue
                      </span>
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function PayPage() {
  return (
    <Suspense fallback={null}>
      <PayInner />
    </Suspense>
  );
}
