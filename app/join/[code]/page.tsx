"use client";

import { MapPin, Users } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { SEED_USERS } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { TimerPill } from "@/components/ui/TimerPill";
import { TextField } from "@/components/ui/TextField";
import { PhoneShell } from "@/components/domain/PhoneShell";

function JoinGroupInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("g");
  const router = useRouter();

  const hydrated = useSquadStore((s) => s.hydrated);
  const user = useSquadStore((s) => s.user);
  const group = useSquadStore((s) => s.groups[code]);
  const loginUser = useSquadStore((s) => s.loginUser);
  const hydrateGroup = useSquadStore((s) => s.hydrateGroup);
  const joinGroupByCode = useSquadStore((s) => s.joinGroupByCode);
  const checkExpiry = useSquadStore((s) => s.checkExpiry);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [friendName, setFriendName] = useState("Aman");
  const [joining, setJoining] = useState(false);
  const [checkedKey, setCheckedKey] = useState<string | null>(null);
  const currentKey = `${code}:${inviteToken ?? ""}`;

  useEffect(() => {
    if (!hydrated || !code) return;
    let active = true;
    void hydrateGroup(code, inviteToken).finally(() => {
      if (active) setCheckedKey(currentKey);
    });
    return () => {
      active = false;
    };
  }, [hydrated, code, inviteToken, currentKey, hydrateGroup]);

  useEffect(() => {
    if (hydrated && group) {
      void checkExpiry(group.code);
    }
  }, [hydrated, group, checkExpiry]);

  if (!hydrated || (!group && checkedKey !== currentKey)) {
    return (
      <PhoneShell headerTitle="Group invite">
        <div className="px-[22px] py-6 space-y-4">
          <CardSkeleton />
        </div>
      </PhoneShell>
    );
  }

  if (!group) {
    return (
      <PhoneShell headerTitle="Invite not found" backHref="/home">
        <div className="px-[22px] py-10">
          <EmptyState
            emoji="🔗"
            title="Invalid or expired link"
            description={`No group order found for code "${code}". Ask your friend to send a fresh SquadOrder link.`}
            action={
              <Button onClick={() => router.push("/home")}>Go to Home</Button>
            }
          />
        </div>
      </PhoneShell>
    );
  }

  const organizer = group.members.find((m) => m.userId === group.organizerId);
  const isClosed = group.status !== "OPEN";
  const alreadyMember = user
    ? group.members.some((m) => m.userId === user.id)
    : false;

  const handleJoin = async () => {
    setJoining(true);
    // If not signed in in this tab yet, create/pick a friend session quickly so multi-tab demos are effortless!
    if (!user) {
      const cleanName = friendName.trim() || "Aman";
      const matched = SEED_USERS.find(
        (u) => u.name.toLowerCase() === cleanName.toLowerCase(),
      );
      loginUser(
        matched ?? {
          id: `u-${cleanName.toLowerCase().replace(/\W+/g, "-")}-${Date.now().toString(36)}`,
          name: cleanName,
          phone: "9876543299",
          avatarColor: "#2F6FDE",
        },
      );
    }

    const res = await joinGroupByCode(code, inviteToken);
    setJoining(false);
    if (!res.ok) {
      pushToast(res.error ?? "Could not join group", "error");
      return;
    }
    router.push(`/g/${code}`);
  };

  return (
    <PhoneShell headerTitle="You're invited" backHref="/home">
      <div className="px-[22px] py-7 space-y-6">
        <div className="rounded-[22px] border border-[#EADFD3] bg-[#FFF1E4]/65 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-extrabold uppercase tracking-wide text-[#E26A06]">
                Group food order
              </p>
              <h1 className="mt-1 text-[22px] font-extrabold text-[#1F1F1F]">
                {group.name}
              </h1>
              <p className="mt-1 text-[13px] text-[#6B6B6B]">
                Started by <strong className="text-[#1F1F1F]">{organizer?.name ?? "Organizer"}</strong>
              </p>
            </div>
            <TimerPill deadlineAt={group.deadlineAt} frozen={isClosed} />
          </div>

          <div className="flex items-center gap-2 rounded-[14px] bg-white px-3.5 py-2.5 border border-[#EADFD3] text-[13px] font-semibold text-[#1F1F1F]">
            <MapPin className="h-4 w-4 text-[#FC8019]" />
            <span>Drop point: {group.dropPoint}</span>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[12px] font-bold text-[#6B6B6B]">
              <Users className="h-3.5 w-3.5" />
              {group.members.length} already in the room
            </p>
            <div className="flex flex-wrap gap-2">
              {group.members.map((m) => (
                <div
                  key={m.userId}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#EADFD3] pl-1 pr-3 py-1 text-[12px] font-semibold text-[#1F1F1F]"
                >
                  <Avatar name={m.name} color={m.avatarColor} size="xs" />
                  <span>{m.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {isClosed ? (
          <div className="rounded-[20px] border border-[#D6361F]/30 bg-[#D6361F]/8 p-5 text-center space-y-3">
            <h2 className="text-[18px] font-extrabold text-[#D6361F]">
              {group.status === "EXPIRED"
                ? "This group order has expired"
                : "This group order has closed"}
            </h2>
            <p className="text-[13px] text-[#6B6B6B]">
              {alreadyMember
                ? "You are already in this group. Open it to check your payment or delivery status."
                : "New members can't join after the cart closes. Start a fresh group order instead!"}
            </p>
            {alreadyMember ? (
              <Button onClick={() => router.push(`/g/${code}`)}>
                Open group status
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => router.push("/create")}>
                Start a new group
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {!user ? (
              <div className="rounded-[18px] border border-[#EADFD3] bg-white p-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {SEED_USERS.slice(1).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setFriendName(u.name)}
                      className={`min-h-[34px] rounded-full border px-3 text-[12px] font-bold cursor-pointer ${
                        friendName === u.name
                          ? "border-[#FC8019] bg-[#FFF1E4] text-[#E26A06]"
                          : "border-[#EADFD3] bg-white text-[#6B6B6B]"
                      }`}
                    >
                      {u.name}
                    </button>
                  ))}
                </div>
                <TextField
                  label="Your name for this tab"
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  helperText="Each browser tab can act as a different friend."
                />
              </div>
            ) : null}

            <Button size="big" loading={joining} onClick={handleJoin}>
              {alreadyMember ? "Open group room" : "Join group"}
            </Button>
          </div>
        )}
      </div>
    </PhoneShell>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <JoinGroupInner />
    </Suspense>
  );
}
