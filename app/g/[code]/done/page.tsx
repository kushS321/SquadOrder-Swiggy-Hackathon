"use client";

import { CheckCircle2, RotateCcw, Star, Users } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { formatRs } from "@/lib/domain/money";
import { computeSplit } from "@/lib/domain/split";
import { SaveSquadSchema } from "@/lib/domain/types";
import { RESTAURANTS_BY_ID } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function DoneInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();

  const rateOrder = useSquadStore((s) => s.rateOrder);
  const saveGroupAsSquad = useSquadStore((s) => s.saveGroupAsSquad);
  const createGroup = useSquadStore((s) => s.createGroup);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [squadName, setSquadName] = useState("Hostel Wing Squad");
  const [squadError, setSquadError] = useState("");
  const [savedSquad, setSavedSquad] = useState(false);

  return (
    <GroupRouteGuard code={code} page="done">
      {(group) => {
        const split = computeSplit({
          items: group.items,
          members: group.members,
          restaurantsById: RESTAURANTS_BY_ID,
          mode: group.splitMode,
        });

        return (
          <PhoneShell headerTitle="Order complete" backHref="/home">
            <div className="px-[22px] py-6 space-y-6">
              {/* Savings hero */}
              <div className="rounded-[22px] border border-[#1E9E5A]/30 bg-[#1E9E5A]/10 p-5 text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1E9E5A] text-white">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h1 className="text-[22px] font-extrabold text-[#1F1F1F]">
                  Delivered to {group.dropPoint}!
                </h1>
                <p className="text-[16px] font-extrabold text-[#1E9E5A]">
                  {split.groupSavingsPaise > 0
                    ? `Total saved with group discount: ${formatRs(split.groupSavingsPaise)}`
                    : `Group total: ${formatRs(split.groupTotalPaise)}`}
                </p>
              </div>

              {/* Each person's payment */}
              <section className="space-y-2">
                <h2 className="text-[15px] font-extrabold text-[#1F1F1F]">
                  Paid by each friend
                </h2>
                <div className="space-y-2">
                  {split.memberBreakdowns.map((mb) => {
                    const memberRecord = group.members.find(
                      (m) => m.userId === mb.memberId,
                    );
                    return (
                      <div
                        key={mb.memberId}
                        className="flex items-center justify-between rounded-[16px] border border-[#EADFD3] bg-white px-4 py-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            name={mb.memberName}
                            color={mb.avatarColor}
                            size="sm"
                          />
                          <div>
                            <p className="text-[14px] font-extrabold text-[#1F1F1F]">
                              {mb.memberName}
                            </p>
                            {memberRecord?.paidVia ? (
                              <p className="text-[11px] text-[#6B6B6B]">
                                Paid via {memberRecord.paidVia}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <span className="text-[15px] font-extrabold text-[#1F1F1F]">
                          {formatRs(mb.totalPaise)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 1-5 Star Rating */}
              <section className="rounded-[18px] border border-[#EADFD3] bg-white p-4 text-center space-y-2.5">
                <p className="text-[14px] font-extrabold text-[#1F1F1F]">
                  How smooth was this group order?
                </p>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = (group.rating ?? 0) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} stars`}
                        onClick={() => {
                          void rateOrder(group.code, star);
                          pushToast(`Rated ${star}/5 stars — thanks!`, "success");
                        }}
                        className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#FFF1E4] cursor-pointer"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            filled
                              ? "fill-[#FC8019] text-[#FC8019]"
                              : "text-[#EADFD3]"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Save as squad */}
              {!group.squadSavedId && !savedSquad ? (
                <section className="rounded-[20px] border border-[#EADFD3] bg-[#FFF1E4]/55 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#FC8019]" />
                    <h2 className="text-[15px] font-extrabold text-[#1F1F1F]">
                      Save this group as a squad
                    </h2>
                  </div>
                  <TextField
                    label="Squad name"
                    value={squadName}
                    onChange={(e) => {
                      setSquadName(e.target.value);
                      setSquadError("");
                    }}
                    error={squadError}
                  />
                  <Button
                    variant="subtle"
                    onClick={async () => {
                      const parsed = SaveSquadSchema.safeParse({
                        name: squadName,
                      });
                      if (!parsed.success) {
                        setSquadError(
                          parsed.error.issues[0]?.message ?? "Invalid name",
                        );
                        return;
                      }
                      await saveGroupAsSquad(group.code, parsed.data.name);
                      setSavedSquad(true);
                      pushToast("Squad saved for 1-tap reorders!", "success");
                    }}
                  >
                    Save squad
                  </Button>
                </section>
              ) : (
                <div className="rounded-[16px] border border-[#1E9E5A]/30 bg-[#1E9E5A]/10 p-3.5 text-center text-[13px] font-extrabold text-[#1E9E5A]">
                  Saved to My Squads!
                </div>
              )}

              <Button
                size="big"
                onClick={async () => {
                  const newCode = await createGroup({
                    name: `${group.name} (Again)`,
                    dropPoint: group.dropPoint,
                    deadlineMinutes: 20,
                    lateNightMode: group.lateNightMode,
                    eventMode: group.eventConfig.enabled,
                  });
                  if (newCode) router.push(`/g/${newCode}`);
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <RotateCcw className="h-4 w-4" />
                  Order again
                </span>
              </Button>
            </div>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function DonePage() {
  return (
    <Suspense fallback={null}>
      <DoneInner />
    </Suspense>
  );
}
