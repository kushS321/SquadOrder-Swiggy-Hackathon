import {
  DELIVERY_STEPS,
  type CartItem,
  type GroupMember,
  type GroupOrder,
  type GroupStatus,
  type RestaurantOrder,
} from "./types";

const STATUS_RANK: Record<GroupStatus, number> = {
  OPEN: 0,
  CLOSED: 1,
  PAYING: 2,
  LOCKED: 3,
  ORDERED: 4,
  DELIVERING: 5,
  DONE: 6,
  EXPIRED: -1,
  CANCELLED: -1,
};

const PAYMENT_RANK: Record<GroupMember["paymentStatus"], number> = {
  none: 0,
  pending: 1,
  paid: 2,
};

const MEMBER_STATUS_RANK: Record<GroupMember["status"], number> = {
  joined: 0,
  choosing: 1,
  added: 2,
};

function mergeStatus(a: GroupStatus, b: GroupStatus): GroupStatus {
  if (a === "DONE" || b === "DONE") return "DONE";
  if (a === "CANCELLED" || b === "CANCELLED") return "CANCELLED";
  if (a === "EXPIRED" || b === "EXPIRED") {
    const other = a === "EXPIRED" ? b : a;
    return STATUS_RANK[other] >= STATUS_RANK.CLOSED ? other : "EXPIRED";
  }
  return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b;
}

function mergeMember(a: GroupMember, b: GroupMember): GroupMember {
  const payA = PAYMENT_RANK[a.paymentStatus];
  const payB = PAYMENT_RANK[b.paymentStatus];
  const paidWinner = payA >= payB ? a : b;
  const statusWinner =
    MEMBER_STATUS_RANK[a.status] >= MEMBER_STATUS_RANK[b.status] ? a : b;

  return {
    ...paidWinner,
    role: a.role === "organizer" || b.role === "organizer" ? "organizer" : "member",
    joinedAt: Math.min(a.joinedAt, b.joinedAt),
    status: statusWinner.status,
    paymentStatus: paidWinner.paymentStatus,
    paidAmountPaise: paidWinner.paidAmountPaise ?? (payA >= payB ? b.paidAmountPaise : a.paidAmountPaise),
    paidVia: paidWinner.paidVia ?? (payA >= payB ? b.paidVia : a.paidVia),
    adjustmentPaise: paidWinner.adjustmentPaise ?? b.adjustmentPaise,
    adjustmentNote: paidWinner.adjustmentNote ?? b.adjustmentNote,
  };
}

function mergeOrders(
  aOrders: RestaurantOrder[],
  bOrders: RestaurantOrder[],
): RestaurantOrder[] {
  const byRest = new Map<string, RestaurantOrder>();
  for (const ord of [...aOrders, ...bOrders]) {
    const existing = byRest.get(ord.restaurantId);
    if (!existing) {
      byRest.set(ord.restaurantId, ord);
      continue;
    }
    const existingRank = DELIVERY_STEPS.indexOf(existing.step);
    const incomingRank = DELIVERY_STEPS.indexOf(ord.step);
    if (
      incomingRank > existingRank ||
      (incomingRank === existingRank && ord.updatedAt > existing.updatedAt)
    ) {
      byRest.set(ord.restaurantId, ord);
    }
  }
  return Array.from(byRest.values());
}

/**
 * Conflict-free merge of two snapshots of the same GroupOrder across phones/tabs.
 * Preserves every friend's paid status, merges per-member items without overwriting
 * another friend's cart, and auto-locks PAYING -> LOCKED once all paying members have paid.
 */
export function mergeGroupOrders(a: GroupOrder, b: GroupOrder): GroupOrder {
  const removedSet = new Set<string>([
    ...(a.removedMemberIds ?? []),
    ...(b.removedMemberIds ?? []),
  ]);

  const memberMap = new Map<string, GroupMember>();
  for (const m of a.members) {
    if (!removedSet.has(m.userId)) memberMap.set(m.userId, m);
  }
  for (const m of b.members) {
    if (removedSet.has(m.userId)) continue;
    const prev = memberMap.get(m.userId);
    memberMap.set(m.userId, prev ? mergeMember(prev, m) : m);
  }

  let mergedStatus = mergeStatus(a.status, b.status);

  // Merge items per memberId using latest memberItemUpdatedAt (or richer list)
  const mergedMemberItemUpdatedAt: Record<string, number> = {
    ...(a.memberItemUpdatedAt ?? {}),
  };
  for (const [uid, ts] of Object.entries(b.memberItemUpdatedAt ?? {})) {
    mergedMemberItemUpdatedAt[uid] = Math.max(
      mergedMemberItemUpdatedAt[uid] ?? 0,
      ts,
    );
  }

  const aItemsByMember = new Map<string, CartItem[]>();
  const bItemsByMember = new Map<string, CartItem[]>();
  for (const item of a.items) {
    if (removedSet.has(item.memberId)) continue;
    const list = aItemsByMember.get(item.memberId) ?? [];
    list.push(item);
    aItemsByMember.set(item.memberId, list);
  }
  for (const item of b.items) {
    if (removedSet.has(item.memberId)) continue;
    const list = bItemsByMember.get(item.memberId) ?? [];
    list.push(item);
    bItemsByMember.set(item.memberId, list);
  }

  const allItemOwners = new Set([
    ...aItemsByMember.keys(),
    ...bItemsByMember.keys(),
  ]);
  const mergedItems: CartItem[] = [];
  for (const ownerId of allItemOwners) {
    const listA = aItemsByMember.get(ownerId) ?? [];
    const listB = bItemsByMember.get(ownerId) ?? [];
    const tsA = a.memberItemUpdatedAt?.[ownerId] ?? 0;
    const tsB = b.memberItemUpdatedAt?.[ownerId] ?? 0;

    if (tsA !== tsB) {
      mergedItems.push(...(tsB > tsA ? listB : listA));
    } else {
      mergedItems.push(...(listB.length > listA.length ? listB : listA));
    }
  }

  // Ensure paymentStatus reflects items if already in PAYING
  const itemOwnersSet = new Set(
    mergedItems.filter((i) => i.qty > 0).map((i) => i.memberId),
  );
  const mergedMembers = Array.from(memberMap.values()).map((m) => {
    if (mergedStatus === "PAYING" && m.paymentStatus === "none" && itemOwnersSet.has(m.userId)) {
      return { ...m, paymentStatus: "pending" as const };
    }
    return m;
  });

  const payingMembers = mergedMembers.filter((m) => m.paymentStatus !== "none");
  const allPayingPaid =
    payingMembers.length > 0 &&
    payingMembers.every((m) => m.paymentStatus === "paid");

  const warnings =
    (b.belowMinWarnings?.length ?? 0) > 0
      ? b.belowMinWarnings
      : a.belowMinWarnings;

  if (
    mergedStatus === "PAYING" &&
    allPayingPaid &&
    (!warnings || warnings.length === 0)
  ) {
    mergedStatus = "LOCKED";
  }

  const useBSplit = (b.splitModeUpdatedAt ?? 0) > (a.splitModeUpdatedAt ?? 0);
  const orders = mergeOrders(a.orders, b.orders);

  return {
    ...(STATUS_RANK[b.status] >= STATUS_RANK[a.status] ? b : a),
    status: mergedStatus,
    splitMode: useBSplit ? b.splitMode : a.splitMode,
    splitModeUpdatedAt: Math.max(
      a.splitModeUpdatedAt ?? 0,
      b.splitModeUpdatedAt ?? 0,
    ) || undefined,
    members: mergedMembers,
    items: mergedItems,
    orders,
    rating: b.rating ?? a.rating,
    squadSavedId: b.squadSavedId ?? a.squadSavedId,
    removedMemberIds:
      removedSet.size > 0 ? Array.from(removedSet) : undefined,
    memberItemUpdatedAt:
      Object.keys(mergedMemberItemUpdatedAt).length > 0
        ? mergedMemberItemUpdatedAt
        : undefined,
    belowMinWarnings: warnings,
  };
}
