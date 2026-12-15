"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { PhoneShell } from "@/components/domain/PhoneShell";

export default function SquadsPage() {
  const router = useRouter();
  const hydrated = useSquadStore((s) => s.hydrated);
  const user = useSquadStore((s) => s.user);
  const squads = useSquadStore((s) => s.squads);
  const reorderFromSquad = useSquadStore((s) => s.reorderFromSquad);
  const pushToast = useSquadStore((s) => s.pushToast);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login?next=/squads");
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <PhoneShell showBottomNav headerTitle="My squads">
        <div className="px-[22px] py-6">
          <CardSkeleton />
        </div>
      </PhoneShell>
    );
  }

  return (
    <PhoneShell showBottomNav headerTitle="My squads" backHref="/home">
      <div className="px-[22px] py-6 space-y-4">
        <div>
          <h1 className="text-[22px] font-extrabold text-[#1F1F1F]">
            Saved squads
          </h1>
          <p className="mt-1 text-[13px] text-[#6B6B6B]">
            One tap starts a fresh group order with the same hostel gate and
            friends.
          </p>
        </div>

        {squads.length === 0 ? (
          <EmptyState
            emoji="🫂"
            title="No squads saved yet"
            description="Complete any group order and tap 'Save this group as a squad' on the summary screen."
            action={
              <Button onClick={() => router.push("/create")}>
                Start a group order
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {squads.map((squad) => (
              <div
                key={squad.id}
                className="rounded-[20px] border border-[#EADFD3] bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-extrabold text-[#1F1F1F]">
                      {squad.name}
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[#6B6B6B]">
                      Drop point: {squad.dropPoint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const code = await reorderFromSquad(squad.id);
                      if (code) {
                        pushToast(`Reordered! Share code ${code}`, "success");
                        router.push(`/g/${code}`);
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#FC8019] px-4 text-[13px] font-extrabold text-white hover:bg-[#E26A06] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reorder</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {squad.members.map((m) => (
                    <div
                      key={m.userId}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#EADFD3] bg-[#FFF1E4]/50 pl-1 pr-2.5 py-0.5 text-[12px] font-semibold text-[#1F1F1F]"
                    >
                      <Avatar name={m.name} color={m.avatarColor} size="xs" />
                      <span>{m.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PhoneShell>
  );
}
