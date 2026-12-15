"use client";

import { ArrowRight, Link2, Plus, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { groupStatusMeta, StatusTag } from "@/components/ui/StatusTag";
import { TextField } from "@/components/ui/TextField";
import { getCanonicalGroupPath } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function extractInviteTarget(input: string): { code: string; g?: string } {
  const trimmed = input.trim();
  const joinMatch = trimmed.match(/\/(?:join|g)\/([A-Za-z0-9]+)/i);
  if (joinMatch) {
    let g: string | undefined;
    try {
      const parsed = new URL(
        trimmed.startsWith("http") ? trimmed : `https://example.com${trimmed.startsWith("/") ? "" : "/"}${trimmed}`,
      );
      g = parsed.searchParams.get("g") ?? undefined;
    } catch {
      // ignore invalid URL syntax
    }
    return { code: joinMatch[1].toUpperCase(), g };
  }
  return { code: trimmed.replace(/[^A-Za-z0-9]/g, "").toUpperCase() };
}

export default function HomePage() {
  const router = useRouter();
  const hydrated = useSquadStore((s) => s.hydrated);
  const user = useSquadStore((s) => s.user);
  const groups = useSquadStore((s) => s.groups);
  const squads = useSquadStore((s) => s.squads);
  const reorderFromSquad = useSquadStore((s) => s.reorderFromSquad);
  const demoLoadHostelGroup = useSquadStore((s) => s.demoLoadHostelGroup);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [joinSheetOpen, setJoinSheetOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    if (hydrated && !user) {
      router.replace("/login");
    }
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <PhoneShell showBottomNav headerTitle="SquadOrder">
        <div className="px-[22px] py-6 space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </PhoneShell>
    );
  }

  const recentGroups = Object.values(groups).sort(
    (a, b) => b.createdAt - a.createdAt,
  );

  const handleJoinSubmit = () => {
    const { code, g } = extractInviteTarget(linkInput);
    if (!code || code.length < 3) {
      setLinkError("Paste a valid invite link or group code (e.g. HOSTEL).");
      return;
    }
    setLinkError("");
    setJoinSheetOpen(false);
    router.push(g ? `/join/${code}?g=${encodeURIComponent(g)}` : `/join/${code}`);
  };

  return (
    <PhoneShell
      showBottomNav
      headerTitle="SquadOrder"
      headerRight={
        <Link href="/profile" aria-label="Your profile">
          <Avatar name={user.name} color={user.avatarColor} size="sm" />
        </Link>
      }
    >
      <div className="px-[22px] py-6 space-y-7">
        {/* Greeting + Primary Actions */}
        <section className="space-y-4">
          <div>
            <p className="text-[13px] font-semibold text-[#6B6B6B]">
              Campus group ordering
            </p>
            <h1 className="mt-0.5 text-[28px] font-extrabold text-[#1F1F1F]">
              Hi, {user.name} 👋
            </h1>
          </div>

          <div className="space-y-2.5">
            <Button size="big" onClick={() => router.push("/create")}>
              <span className="inline-flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create group order
              </span>
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="ghost" onClick={() => setJoinSheetOpen(true)}>
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="h-4 w-4 text-[#FC8019]" />
                  Join with link
                </span>
              </Button>
              <Button
                variant="subtle"
                onClick={async () => {
                  const code = await demoLoadHostelGroup();
                  pushToast("Loaded Hostel A, late-night", "success");
                  router.push(`/g/${code}`);
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  Demo group
                </span>
              </Button>
            </div>
          </div>
        </section>

        {/* My Squads */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-extrabold text-[#1F1F1F]">
              My squads
            </h2>
            <Link
              href="/squads"
              className="text-[13px] font-semibold text-[#E26A06] hover:underline"
            >
              See all
            </Link>
          </div>

          {squads.length === 0 ? (
            <EmptyState
              emoji="🫶"
              title="No saved squads yet"
              description="After your first group order arrives, save the gang for 1-tap reorders."
            />
          ) : (
            <div className="space-y-2.5">
              {squads.slice(0, 2).map((squad) => (
                <div
                  key={squad.id}
                  className="flex items-center justify-between gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-4"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-extrabold text-[#1F1F1F]">
                      {squad.name}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[#6B6B6B]">
                      {squad.dropPoint} • {squad.members.length} friends
                    </p>
                    <div className="mt-2 flex -space-x-2">
                      {squad.members.slice(0, 4).map((m) => (
                        <Avatar
                          key={m.userId}
                          name={m.name}
                          color={m.avatarColor}
                          size="xs"
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const code = await reorderFromSquad(squad.id);
                      if (code) {
                        pushToast(`New group ${code} ready!`, "success");
                        router.push(`/g/${code}`);
                      }
                    }}
                    className="min-h-[44px] shrink-0 rounded-[12px] bg-[#FFF1E4] px-3.5 text-[13px] font-extrabold text-[#E26A06] hover:bg-[#FC8019] hover:text-white transition-colors cursor-pointer"
                  >
                    Reorder
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Group Orders */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-extrabold text-[#1F1F1F]">
              Recent group orders
            </h2>
            <Link
              href="/orders"
              className="text-[13px] font-semibold text-[#E26A06] hover:underline"
            >
              View all
            </Link>
          </div>

          {recentGroups.length === 0 ? (
            <EmptyState
              emoji="🍔"
              title="No group orders yet"
              description="Start one for your hostel wing and share the link on WhatsApp."
            />
          ) : (
            <div className="space-y-2.5">
              {recentGroups.slice(0, 4).map((g) => {
                const meta = groupStatusMeta(g.status);
                const itemCount = g.items.reduce((sum, i) => sum + i.qty, 0);
                return (
                  <Link
                    key={g.code}
                    href={getCanonicalGroupPath(g, user.id)}
                    className="flex items-center justify-between gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-4 hover:border-[#FC8019]/50 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-[15px] font-extrabold text-[#1F1F1F]">
                          {g.name}
                        </h3>
                        <StatusTag label={meta.label} tone={meta.tone} />
                      </div>
                      <p className="text-[12px] text-[#6B6B6B]">
                        {g.dropPoint} • {g.members.length} members • {itemCount}{" "}
                        {itemCount === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-[#6B6B6B]" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Join with link sheet */}
      <BottomSheet
        open={joinSheetOpen}
        onClose={() => setJoinSheetOpen(false)}
        title="Join a group order"
      >
        <div className="space-y-4">
          <TextField
            label="Invite link or group code"
            placeholder="Paste link or code (e.g. HOSTEL)"
            value={linkInput}
            onChange={(e) => {
              setLinkInput(e.target.value);
              setLinkError("");
            }}
            error={linkError}
          />
          <Button onClick={handleJoinSubmit} size="big">
            <span className="inline-flex items-center gap-2">
              <Users className="h-4 w-4" />
              Open group invite
            </span>
          </Button>
        </div>
      </BottomSheet>
    </PhoneShell>
  );
}
