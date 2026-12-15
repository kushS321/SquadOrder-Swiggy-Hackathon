import { formatRs } from "./money";
import { computeSplit } from "./split";
import {
  DELIVERY_STEPS,
  type AppNotification,
  type CartItem,
  type DeliveryStep,
  type GroupMember,
  type GroupOrder,
  type MenuItem,
  type Restaurant,
  type RestaurantOrder,
  type SplitMode,
  type User,
} from "./types";

export interface TransitionResult {
  group: GroupOrder;
  notifications: AppNotification[];
  error?: string;
  flaggedRestaurants?: string[];
}

function makeNotif(
  groupCode: string,
  type: AppNotification["type"],
  title: string,
  body: string,
  now: number,
): AppNotification {
  return {
    id: `notif-${groupCode}-${now}-${Math.random().toString(36).slice(2, 7)}`,
    groupCode,
    type,
    title,
    body,
    createdAt: now,
    read: false,
  };
}

export function canOrganizerAct(group: GroupOrder, actorId: string): boolean {
  return group.organizerId === actorId;
}

export function canUserEditItem(
  group: GroupOrder,
  actorId: string,
  itemOwnerId: string,
): boolean {
  return group.status === "OPEN" && actorId === itemOwnerId;
}

/**
 * Adds a member to an OPEN group. Idempotent if the member is already in the group.
 */
export function joinGroup(
  group: GroupOrder,
  user: User,
  now = Date.now(),
): TransitionResult {
  if (group.status === "EXPIRED") {
    return {
      group,
      notifications: [],
      error: "This group order has expired and is no longer accepting members.",
    };
  }
  if (group.status !== "OPEN") {
    return {
      group,
      notifications: [],
      error: "This group order has closed.",
    };
  }
  if (group.members.some((m) => m.userId === user.id)) {
    return { group, notifications: [] };
  }

  const newMember: GroupMember = {
    userId: user.id,
    name: user.name,
    avatarColor: user.avatarColor,
    role: "member",
    joinedAt: now,
    status: "joined",
    paymentStatus: "none",
  };

  return {
    group: {
      ...group,
      members: [...group.members, newMember],
    },
    notifications: [
      makeNotif(
        group.code,
        "update",
        `${user.name} joined ${group.name}`,
        `Drop point: ${group.dropPoint}`,
        now,
      ),
    ],
  };
}

/**
 * Adds, increments, decrements, or removes an item owned by actorId while OPEN.
 */
export function updateCartItemQty(
  group: GroupOrder,
  actorId: string,
  restaurant: Restaurant,
  menuItem: MenuItem,
  delta: number,
  now = Date.now(),
): TransitionResult {
  if (group.status !== "OPEN") {
    return {
      group,
      notifications: [],
      error: "Cart is frozen because the group order is no longer open.",
    };
  }
  const member = group.members.find((m) => m.userId === actorId);
  if (!member) {
    return {
      group,
      notifications: [],
      error: "Join the group first before adding items.",
    };
  }

  const existingIdx = group.items.findIndex(
    (it) =>
      it.memberId === actorId &&
      it.restaurantId === restaurant.id &&
      it.menuItemId === menuItem.id,
  );

  const nextItems: CartItem[] = [...group.items];
  if (existingIdx >= 0) {
    const current = nextItems[existingIdx];
    const nextQty = current.qty + delta;
    if (nextQty <= 0) {
      nextItems.splice(existingIdx, 1);
    } else {
      nextItems[existingIdx] = { ...current, qty: nextQty };
    }
  } else if (delta > 0) {
    nextItems.push({
      id: `item-${actorId}-${menuItem.id}-${now}`,
      memberId: actorId,
      restaurantId: restaurant.id,
      menuItemId: menuItem.id,
      name: menuItem.name,
      pricePaise: menuItem.pricePaise,
      qty: delta,
      veg: menuItem.veg,
      emoji: menuItem.emoji,
      addedAt: now,
    });
  }

  const actorHasItems = nextItems.some((it) => it.memberId === actorId && it.qty > 0);
  const nextMembers = group.members.map((m) =>
    m.userId === actorId
      ? { ...m, status: actorHasItems ? ("added" as const) : ("choosing" as const) }
      : m,
  );

  return {
    group: {
      ...group,
      items: nextItems,
      members: nextMembers,
      memberItemUpdatedAt: {
        ...(group.memberItemUpdatedAt ?? {}),
        [actorId]: now,
      },
    },
    notifications: [],
  };
}

/**
 * Formats a friendly minimum-order error message referencing another friend's order if helpful.
 */
export function formatMinOrderError(
  group: GroupOrder,
  restaurantsById: Record<string, Restaurant>,
): string | null {
  const split = computeSplit({
    items: group.items,
    members: group.members,
    restaurantsById,
    mode: group.splitMode,
  });
  if (split.shortfalls.length === 0) return null;

  const first = split.shortfalls[0];
  // Suggest joining a friend who ordered from a restaurant that already met min order or has more items
  const healthyRest = split.restaurantSummaries.find(
    (r) => r.restaurantId !== first.restaurantId && r.shortfallPaise === 0,
  );
  const friendName = healthyRest
    ? group.members.find((m) => healthyRest.memberIds.includes(m.userId))?.name
    : undefined;

  if (friendName) {
    return `${first.restaurantName} needs ${formatRs(first.shortfallPaise)} more to reach its ${formatRs(first.minOrderPaise)} minimum. Add ${formatRs(first.shortfallPaise)} more or join ${friendName}'s order.`;
  }
  return `${first.restaurantName} needs ${formatRs(first.shortfallPaise)} more to reach its ${formatRs(first.minOrderPaise)} minimum.`;
}

/**
 * Closes the cart (OPEN -> CLOSED) after verifying all active restaurants meet minimum orders.
 */
export function closeCart(
  group: GroupOrder,
  actorId: string,
  restaurantsById: Record<string, Restaurant>,
  now = Date.now(),
  bypassOrganizerCheck = false,
): TransitionResult {
  if (!bypassOrganizerCheck && !canOrganizerAct(group, actorId)) {
    return {
      group,
      notifications: [],
      error: "Only the organizer can close the group cart.",
    };
  }
  if (group.status !== "OPEN") {
    return {
      group,
      notifications: [],
      error: `Cannot close cart while group is ${group.status}.`,
    };
  }
  if (group.items.length === 0) {
    return {
      group,
      notifications: [],
      error: "Add at least one item before closing the cart.",
    };
  }

  const minErr = formatMinOrderError(group, restaurantsById);
  if (minErr) {
    return { group, notifications: [], error: minErr };
  }

  const split = computeSplit({
    items: group.items,
    members: group.members,
    restaurantsById,
    mode: group.splitMode,
  });

  return {
    group: {
      ...group,
      status: "CLOSED",
      belowMinWarnings: undefined,
    },
    notifications: [
      makeNotif(
        group.code,
        "update",
        "Cart closed — review split",
        `Group total ${formatRs(split.groupTotalPaise)}${
          split.discountApplied ? ` (saved ${formatRs(split.groupSavingsPaise)})` : ""
        }.`,
        now,
      ),
    ],
  };
}

/**
 * Allows the organizer to switch between "byItems" and "equal" while CLOSED or before anyone pays in PAYING.
 */
export function changeSplitMode(
  group: GroupOrder,
  actorId: string,
  mode: SplitMode,
): TransitionResult {
  if (!canOrganizerAct(group, actorId)) {
    return {
      group,
      notifications: [],
      error: "Only the organizer can change the fee split method.",
    };
  }
  const someonePaid = group.members.some((m) => m.paymentStatus === "paid");
  if (group.status !== "CLOSED" && !(group.status === "PAYING" && !someonePaid)) {
    return {
      group,
      notifications: [],
      error: "Split mode cannot be changed after members have started paying.",
    };
  }
  return {
    group: {
      ...group,
      splitMode: mode,
      splitModeUpdatedAt: Date.now(),
    },
    notifications: [],
  };
}

/**
 * Moves CLOSED -> PAYING and initializes paymentStatus for every member.
 */
export function startPaying(
  group: GroupOrder,
  restaurantsById: Record<string, Restaurant>,
  now = Date.now(),
): TransitionResult {
  if (group.status === "PAYING") {
    return { group, notifications: [] };
  }
  if (group.status !== "CLOSED") {
    return {
      group,
      notifications: [],
      error: "Close the cart before starting payments.",
    };
  }

  const split = computeSplit({
    items: group.items,
    members: group.members,
    restaurantsById,
    mode: group.splitMode,
  });

  const breakdownMap = new Map(
    split.memberBreakdowns.map((b) => [b.memberId, b]),
  );

  const nextMembers: GroupMember[] = group.members.map((m) => {
    const owed = breakdownMap.get(m.userId);
    if (!owed) {
      return { ...m, paymentStatus: "none" };
    }
    return {
      ...m,
      paymentStatus: "pending",
    };
  });

  const notifications = split.memberBreakdowns.map((b) =>
    makeNotif(
      group.code,
      "payment",
      `Your share is ${formatRs(b.totalPaise)}, pay now`,
      `${b.memberName}: tap to pay your share for ${group.name}.`,
      now,
    ),
  );

  return {
    group: {
      ...group,
      status: "PAYING",
      members: nextMembers,
    },
    notifications,
  };
}

/**
 * Records a member's simulated payment (idempotent against double-taps).
 * Automatically locks the cart (PAYING -> LOCKED) once all paying members have paid.
 */
export function recordPayment(
  group: GroupOrder,
  memberId: string,
  method: string,
  restaurantsById: Record<string, Restaurant>,
  now = Date.now(),
): TransitionResult {
  if (group.status !== "PAYING") {
    return {
      group,
      notifications: [],
      error: "Payments are only accepted while the group is in paying mode.",
    };
  }

  const member = group.members.find((m) => m.userId === memberId);
  if (!member) {
    return { group, notifications: [], error: "Member not found in group." };
  }
  if (member.paymentStatus === "paid") {
    // Double-tap protection: return cleanly without duplicating state or errors.
    return { group, notifications: [] };
  }
  if (member.paymentStatus === "none") {
    return {
      group,
      notifications: [],
      error: "You have no items in this order, so your share is Rs. 0.",
    };
  }

  const split = computeSplit({
    items: group.items,
    members: group.members,
    restaurantsById,
    mode: group.splitMode,
  });
  const breakdown = split.memberBreakdowns.find((b) => b.memberId === memberId);
  if (!breakdown) {
    return {
      group,
      notifications: [],
      error: "No payable balance found for this member.",
    };
  }

  const nextMembers = group.members.map((m) =>
    m.userId === memberId
      ? {
          ...m,
          paymentStatus: "paid" as const,
          paidAmountPaise: breakdown.totalPaise,
          paidVia: method,
        }
      : m,
  );

  const allPayingPaid = nextMembers
    .filter((m) => m.paymentStatus !== "none")
    .every((m) => m.paymentStatus === "paid");

  const nextStatus = allPayingPaid ? ("LOCKED" as const) : ("PAYING" as const);
  const notifications: AppNotification[] = [];

  if (allPayingPaid) {
    notifications.push(
      makeNotif(
        group.code,
        "update",
        "Everyone paid — cart locked!",
        `Placing separate Swiggy orders to ${group.dropPoint}...`,
        now,
      ),
    );
  }

  return {
    group: {
      ...group,
      status: nextStatus,
      members: nextMembers,
    },
    notifications,
  };
}

/**
 * Organizer cutoff rule during PAYING: removes unpaid members & their items,
 * recomputes the split, sets simulated refund/adjustment notes on already-paid members,
 * and flags any restaurants that drop below minimum order after removal.
 */
export function removePendingMembersAndContinue(
  group: GroupOrder,
  actorId: string,
  restaurantsById: Record<string, Restaurant>,
  now = Date.now(),
): TransitionResult {
  if (!canOrganizerAct(group, actorId)) {
    return {
      group,
      notifications: [],
      error: "Only the organizer can remove pending members.",
    };
  }
  if (group.status !== "PAYING") {
    return {
      group,
      notifications: [],
      error: "Pending members can only be removed while collecting payments.",
    };
  }

  const pendingIds = new Set(
    group.members
      .filter((m) => m.paymentStatus === "pending")
      .map((m) => m.userId),
  );
  if (pendingIds.size === 0) {
    return { group, notifications: [] };
  }

  const remainingMembers = group.members.filter((m) => !pendingIds.has(m.userId));
  const remainingItems = group.items.filter((it) => !pendingIds.has(it.memberId));

  if (remainingItems.length === 0) {
    return {
      group,
      notifications: [],
      error: "Removing pending members leaves an empty cart. Cancel the group instead.",
    };
  }

  const newSplit = computeSplit({
    items: remainingItems,
    members: remainingMembers,
    restaurantsById,
    mode: group.splitMode,
  });
  const newBreakdownMap = new Map(
    newSplit.memberBreakdowns.map((b) => [b.memberId, b]),
  );

  const adjustedMembers = remainingMembers.map((m) => {
    if (m.paymentStatus !== "paid") return m;
    const prevPaid = m.paidAmountPaise ?? 0;
    const updated = newBreakdownMap.get(m.userId)?.totalPaise ?? prevPaid;
    const diff = prevPaid - updated;
    if (diff > 0) {
      return {
        ...m,
        paidAmountPaise: updated,
        adjustmentPaise: diff,
        adjustmentNote: `Refund ${formatRs(diff)} (simulated)`,
      };
    }
    if (diff < 0) {
      const extra = Math.abs(diff);
      return {
        ...m,
        adjustmentPaise: -extra,
        adjustmentNote: `Share adjusted +${formatRs(extra)} (fee re-split, simulated)`,
      };
    }
    return m;
  });

  const flaggedRestaurants = newSplit.shortfalls.map(
    (s) =>
      `${s.restaurantName} fell below its ${formatRs(s.minOrderPaise)} minimum (short by ${formatRs(s.shortfallPaise)}).`,
  );

  const allRemainingPaid = adjustedMembers
    .filter((m) => m.paymentStatus !== "none")
    .every((m) => m.paymentStatus === "paid");

  const nextStatus =
    flaggedRestaurants.length === 0 && allRemainingPaid ? "LOCKED" : "PAYING";

  const notifications = [
    makeNotif(
      group.code,
      "update",
      "Pending members removed",
      flaggedRestaurants.length > 0
        ? flaggedRestaurants[0]
        : "Split recomputed and cart locked for ordering.",
      now,
    ),
  ];

  return {
    group: {
      ...group,
      status: nextStatus,
      members: adjustedMembers,
      items: remainingItems,
      removedMemberIds: [
        ...(group.removedMemberIds ?? []),
        ...Array.from(pendingIds),
      ],
      belowMinWarnings: flaggedRestaurants.length > 0 ? flaggedRestaurants : undefined,
    },
    notifications,
    flaggedRestaurants,
  };
}

/**
 * Transitions LOCKED -> ORDERED with created per-restaurant orders.
 */
export function markOrdersPlaced(
  group: GroupOrder,
  orders: RestaurantOrder[],
  now = Date.now(),
): TransitionResult {
  if (group.status !== "LOCKED" && group.status !== "ORDERED") {
    return {
      group,
      notifications: [],
      error: "Cart must be locked before placing orders.",
    };
  }
  return {
    group: {
      ...group,
      status: "ORDERED",
      orders,
    },
    notifications: [
      makeNotif(
        group.code,
        "update",
        `${orders.length} restaurant order${orders.length > 1 ? "s" : ""} placed`,
        `All orders headed to ${group.dropPoint}.`,
        now,
      ),
    ],
  };
}

export function startDelivering(group: GroupOrder): TransitionResult {
  if (group.status !== "ORDERED" && group.status !== "DELIVERING") {
    return { group, notifications: [] };
  }
  return {
    group: {
      ...group,
      status: "DELIVERING",
    },
    notifications: [],
  };
}

/**
 * Advances one order (or the earliest incomplete order) to the next delivery step.
 * Marks group DONE once all restaurant orders reach "Arrived".
 */
export function advanceDeliveryStep(
  group: GroupOrder,
  orderId?: string,
  targetStep?: DeliveryStep,
  now = Date.now(),
): TransitionResult {
  if (group.status !== "ORDERED" && group.status !== "DELIVERING") {
    return { group, notifications: [] };
  }
  if (group.orders.length === 0) {
    return { group, notifications: [] };
  }

  let targetId = orderId;
  if (!targetId) {
    const nextIncomplete = group.orders.find((o) => o.step !== "Arrived");
    targetId = nextIncomplete?.id;
  }
  if (!targetId) {
    return {
      group: { ...group, status: "DONE" },
      notifications: [],
    };
  }

  const notifications: AppNotification[] = [];
  const nextOrders = group.orders.map((order) => {
    if (order.id !== targetId) return order;
    const currentIdx = DELIVERY_STEPS.indexOf(order.step);
    const resolvedStep =
      targetStep ??
      DELIVERY_STEPS[Math.min(DELIVERY_STEPS.length - 1, currentIdx + 1)];

    if (resolvedStep === "Arrived" && order.step !== "Arrived") {
      notifications.push(
        makeNotif(
          group.code,
          "arrival",
          "Your food has arrived at the gate",
          `${order.restaurantName} reached ${group.dropPoint}. Come pick it up!`,
          now,
        ),
      );
    }

    return {
      ...order,
      step: resolvedStep,
      etaMinutes:
        resolvedStep === "Arrived"
          ? 0
          : Math.max(2, Math.round(order.etaMinutes * 0.6)),
      updatedAt: now,
    };
  });

  const allArrived = nextOrders.every((o) => o.step === "Arrived");

  return {
    group: {
      ...group,
      status: allArrived ? "DONE" : "DELIVERING",
      orders: nextOrders,
    },
    notifications,
  };
}

export function expireGroupIfPastDeadline(
  group: GroupOrder,
  now = Date.now(),
): TransitionResult {
  if (group.status === "OPEN" && now >= group.deadlineAt) {
    return {
      group: { ...group, status: "EXPIRED" },
      notifications: [
        makeNotif(
          group.code,
          "deadline",
          "Group order expired",
          `${group.name} reached its deadline before closing.`,
          now,
        ),
      ],
    };
  }
  return { group, notifications: [] };
}

export function cancelGroup(
  group: GroupOrder,
  actorId: string,
  now = Date.now(),
): TransitionResult {
  if (!canOrganizerAct(group, actorId)) {
    return {
      group,
      notifications: [],
      error: "Only the organizer can cancel this group order.",
    };
  }
  if (group.status === "DONE" || group.status === "CANCELLED") {
    return { group, notifications: [] };
  }
  return {
    group: { ...group, status: "CANCELLED" },
    notifications: [
      makeNotif(
        group.code,
        "update",
        "Group order cancelled",
        `${group.name} was cancelled by the organizer.`,
        now,
      ),
    ],
  };
}
