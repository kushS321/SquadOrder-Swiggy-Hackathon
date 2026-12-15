"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { computeSplit } from "@/lib/domain/split";
import type { GroupOrder, GroupStatus } from "@/lib/domain/types";
import { RESTAURANTS_BY_ID } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { PhoneShell } from "./PhoneShell";

type GroupPageKind =
  | "lobby"
  | "browse"
  | "restaurant"
  | "cart"
  | "split"
  | "pay"
  | "placed"
  | "track"
  | "done"
  | "event";

interface GroupRouteGuardProps {
  code: string;
  page: GroupPageKind;
  children: (group: GroupOrder) => ReactNode;
}

export function getCanonicalGroupPath(
  group: GroupOrder,
  userId?: string,
): string {
  switch (group.status) {
    case "OPEN":
      return `/g/${group.code}`;
    case "CLOSED":
      return `/g/${group.code}/split`;
    case "PAYING": {
      if (userId) {
        const split = computeSplit({
          items: group.items,
          members: group.members,
          restaurantsById: RESTAURANTS_BY_ID,
          mode: group.splitMode,
        });
        const owesMoney = split.memberBreakdowns.some(
          (b) => b.memberId === userId,
        );
        if (owesMoney || group.organizerId === userId) {
          return `/g/${group.code}/pay`;
        }
      }
      return `/g/${group.code}/pay`;
    }
    case "LOCKED":
    case "ORDERED":
      return `/g/${group.code}/placed`;
    case "DELIVERING":
      return `/g/${group.code}/track`;
    case "DONE":
      return `/g/${group.code}/done`;
    case "EXPIRED":
    case "CANCELLED":
      return `/g/${group.code}`;
  }
}

const ALLOWED_STATES: Record<GroupPageKind, GroupStatus[]> = {
  lobby: ["OPEN", "EXPIRED", "CANCELLED"],
  browse: ["OPEN"],
  restaurant: ["OPEN"],
  cart: ["OPEN"],
  split: ["CLOSED", "PAYING"],
  pay: ["PAYING"],
  placed: ["LOCKED", "ORDERED", "DELIVERING"],
  track: ["ORDERED", "DELIVERING", "DONE"],
  done: ["DONE"],
  event: ["OPEN", "CLOSED", "PAYING", "LOCKED", "ORDERED", "DELIVERING", "DONE"],
};

export function GroupRouteGuard({
  code,
  page,
  children,
}: GroupRouteGuardProps) {
  const router = useRouter();
  const hydrated = useSquadStore((s) => s.hydrated);
  const repoMode = useSquadStore((s) => s.repoMode);
  const user = useSquadStore((s) => s.user);
  const group = useSquadStore((s) => s.groups[code.toUpperCase()]);
  const hydrateGroup = useSquadStore((s) => s.hydrateGroup);
  const placeAllGroupOrders = useSquadStore((s) => s.placeAllGroupOrders);
  const checkExpiry = useSquadStore((s) => s.checkExpiry);
  const [checkedCode, setCheckedCode] = useState<string | null>(null);
  const upperCode = code.toUpperCase();

  useEffect(() => {
    if (!hydrated || !user || !upperCode) return;
    let active = true;
    void hydrateGroup(upperCode).finally(() => {
      if (active) setCheckedCode(upperCode);
    });
    if (repoMode !== "local") {
      return () => {
        active = false;
      };
    }
    const interval = setInterval(() => {
      void hydrateGroup(upperCode);
    }, 2500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [hydrated, user, upperCode, repoMode, hydrateGroup]);

  useEffect(() => {
    if (!hydrated || !user || !group) return;
    if (group.status === "LOCKED" && group.orders.length === 0) {
      void placeAllGroupOrders(group.code);
    }
  }, [hydrated, user, group, placeAllGroupOrders]);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace(`/login?next=/join/${upperCode}`);
      return;
    }
    if (!group) return;

    void checkExpiry(group.code);

    const allowed = ALLOWED_STATES[page];
    if (!allowed.includes(group.status)) {
      const target = getCanonicalGroupPath(group, user.id);
      router.replace(target);
    }
  }, [hydrated, user, group, page, upperCode, router, checkExpiry]);

  if (!hydrated || !user || (!group && checkedCode !== upperCode)) {
    return (
      <PhoneShell headerTitle="Loading group...">
        <div className="space-y-4 px-[22px] py-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </PhoneShell>
    );
  }

  if (!group) {
    return (
      <PhoneShell headerTitle="Group not found" backHref="/home">
        <div className="px-[22px] py-10">
          <EmptyState
            emoji="🔍"
            title="Group order not found"
            description={`We couldn't find a group order with code "${code.toUpperCase()}". Double check the link or ask your friend to share it again.`}
            action={
              <Button onClick={() => router.push("/home")}>Back to Home</Button>
            }
          />
        </div>
      </PhoneShell>
    );
  }

  return <>{children(group)}</>;
}
