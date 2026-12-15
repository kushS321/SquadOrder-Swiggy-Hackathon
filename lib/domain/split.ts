import { allocateByWeights, allocateEqually } from "./money";
import type {
  AvatarColor,
  CartItem,
  GroupMember,
  Restaurant,
  SplitMode,
} from "./types";

export interface SplitConfig {
  discountPercent: number;
  discountMinMembers: number;
}

export const DEFAULT_SPLIT_CONFIG: SplitConfig = {
  discountPercent: 10,
  discountMinMembers: 3,
};

export interface MemberRestaurantLine {
  restaurantId: string;
  restaurantName: string;
  restaurantEmoji: string;
  itemsSubtotalPaise: number;
  feeSharePaise: number;
}

export interface MemberSplitBreakdown {
  memberId: string;
  memberName: string;
  avatarColor: AvatarColor;
  subtotalPaise: number;
  discountPaise: number;
  feeSharePaise: number;
  totalPaise: number;
  perRestaurant: MemberRestaurantLine[];
}

export interface RestaurantSplitSummary {
  restaurantId: string;
  restaurantName: string;
  restaurantEmoji: string;
  itemsSubtotalPaise: number;
  deliveryFeePaise: number;
  platformFeePaise: number;
  totalFeePaise: number;
  minOrderPaise: number;
  shortfallPaise: number;
  memberIds: string[];
}

export interface SplitResult {
  mode: SplitMode;
  discountApplied: boolean;
  discountPercent: number;
  discountMinMembers: number;
  payingMemberCount: number;
  excludedMemberIds: string[];
  memberBreakdowns: MemberSplitBreakdown[];
  restaurantSummaries: RestaurantSplitSummary[];
  shortfalls: RestaurantSplitSummary[];
  groupSubtotalPaise: number;
  groupDiscountPaise: number;
  groupFeesPaise: number;
  groupTotalPaise: number;
  groupSavingsPaise: number;
}

export interface ComputeSplitInput {
  items: CartItem[];
  members: GroupMember[];
  restaurantsById: Record<string, Restaurant>;
  mode: SplitMode;
  config?: SplitConfig;
}

/**
 * Computes exact whole-paise group bill split with optional illustrative group
 * discount and either "byItems" (per-restaurant proportional fees) or "equal" fee splitting.
 */
export function computeSplit({
  items,
  members,
  restaurantsById,
  mode,
  config = DEFAULT_SPLIT_CONFIG,
}: ComputeSplitInput): SplitResult {
  const validItems = items.filter((item) => item.qty > 0 && item.pricePaise >= 0);

  // Subtotal per member & per (member, restaurant)
  const memberSubtotals = new Map<string, number>();
  const memberRestSubtotals = new Map<string, Map<string, number>>();
  const restSubtotals = new Map<string, number>();
  const restMemberIds = new Map<string, Set<string>>();

  for (const item of validItems) {
    const lineTotal = item.pricePaise * item.qty;
    memberSubtotals.set(
      item.memberId,
      (memberSubtotals.get(item.memberId) ?? 0) + lineTotal,
    );

    let perRest = memberRestSubtotals.get(item.memberId);
    if (!perRest) {
      perRest = new Map<string, number>();
      memberRestSubtotals.set(item.memberId, perRest);
    }
    perRest.set(
      item.restaurantId,
      (perRest.get(item.restaurantId) ?? 0) + lineTotal,
    );

    restSubtotals.set(
      item.restaurantId,
      (restSubtotals.get(item.restaurantId) ?? 0) + lineTotal,
    );

    let rMembers = restMemberIds.get(item.restaurantId);
    if (!rMembers) {
      rMembers = new Set<string>();
      restMemberIds.set(item.restaurantId, rMembers);
    }
    rMembers.add(item.memberId);
  }

  // Members with no items are excluded from paying and from the split.
  const payingMembers = members.filter(
    (m) => (memberSubtotals.get(m.userId) ?? 0) > 0,
  );
  const excludedMemberIds = members
    .filter((m) => (memberSubtotals.get(m.userId) ?? 0) === 0)
    .map((m) => m.userId);

  const discountApplied =
    payingMembers.length >= config.discountMinMembers && config.discountPercent > 0;

  // Build active restaurant summaries in deterministic restaurantId order
  const activeRestaurantIds = Array.from(restSubtotals.keys()).sort();
  const restaurantSummaries: RestaurantSplitSummary[] = activeRestaurantIds.map(
    (restaurantId) => {
      const rest = restaurantsById[restaurantId];
      const itemsSubtotalPaise = restSubtotals.get(restaurantId) ?? 0;
      const deliveryFeePaise = rest?.deliveryFeePaise ?? 3000;
      const platformFeePaise = rest?.platformFeePaise ?? 500;
      const minOrderPaise = rest?.minOrderPaise ?? 0;
      const shortfallPaise = Math.max(0, minOrderPaise - itemsSubtotalPaise);

      return {
        restaurantId,
        restaurantName: rest?.name ?? restaurantId,
        restaurantEmoji: rest?.emoji ?? "🍽️",
        itemsSubtotalPaise,
        deliveryFeePaise,
        platformFeePaise,
        totalFeePaise: deliveryFeePaise + platformFeePaise,
        minOrderPaise,
        shortfallPaise,
        memberIds: Array.from(restMemberIds.get(restaurantId) ?? []),
      };
    },
  );

  // Fee allocation
  const memberFeeTotal = new Map<string, number>();
  const memberRestFee = new Map<string, Map<string, number>>();
  for (const m of payingMembers) {
    memberFeeTotal.set(m.userId, 0);
    memberRestFee.set(m.userId, new Map<string, number>());
  }

  if (payingMembers.length > 0) {
    if (mode === "byItems") {
      for (const summary of restaurantSummaries) {
        const orderingMembers = payingMembers.filter((m) =>
          (memberRestSubtotals.get(m.userId)?.get(summary.restaurantId) ?? 0) > 0,
        );
        const weights = orderingMembers.map(
          (m) => memberRestSubtotals.get(m.userId)?.get(summary.restaurantId) ?? 0,
        );
        const shares = allocateByWeights(summary.totalFeePaise, weights);
        orderingMembers.forEach((m, idx) => {
          const share = shares[idx] ?? 0;
          memberFeeTotal.set(m.userId, (memberFeeTotal.get(m.userId) ?? 0) + share);
          memberRestFee.get(m.userId)?.set(summary.restaurantId, share);
        });
      }
    } else {
      const totalGroupFees = restaurantSummaries.reduce(
        (acc, r) => acc + r.totalFeePaise,
        0,
      );
      const equalShares = allocateEqually(totalGroupFees, payingMembers.length);
      payingMembers.forEach((m, idx) => {
        memberFeeTotal.set(m.userId, equalShares[idx] ?? 0);
      });
    }
  }

  const memberBreakdowns: MemberSplitBreakdown[] = payingMembers.map((m) => {
    const subtotalPaise = memberSubtotals.get(m.userId) ?? 0;
    const discountPaise = discountApplied
      ? Math.round((subtotalPaise * config.discountPercent) / 100)
      : 0;
    const feeSharePaise = memberFeeTotal.get(m.userId) ?? 0;
    const totalPaise = Math.max(0, subtotalPaise - discountPaise + feeSharePaise);

    const perRestMap = memberRestSubtotals.get(m.userId) ?? new Map<string, number>();
    const perRestaurant: MemberRestaurantLine[] = Array.from(perRestMap.keys())
      .sort()
      .map((restaurantId) => {
        const rest = restaurantsById[restaurantId];
        return {
          restaurantId,
          restaurantName: rest?.name ?? restaurantId,
          restaurantEmoji: rest?.emoji ?? "🍽️",
          itemsSubtotalPaise: perRestMap.get(restaurantId) ?? 0,
          feeSharePaise: memberRestFee.get(m.userId)?.get(restaurantId) ?? 0,
        };
      });

    return {
      memberId: m.userId,
      memberName: m.name,
      avatarColor: m.avatarColor,
      subtotalPaise,
      discountPaise,
      feeSharePaise,
      totalPaise,
      perRestaurant,
    };
  });

  const groupSubtotalPaise = memberBreakdowns.reduce(
    (acc, m) => acc + m.subtotalPaise,
    0,
  );
  const groupDiscountPaise = memberBreakdowns.reduce(
    (acc, m) => acc + m.discountPaise,
    0,
  );
  const groupFeesPaise = memberBreakdowns.reduce(
    (acc, m) => acc + m.feeSharePaise,
    0,
  );
  const groupTotalPaise = memberBreakdowns.reduce(
    (acc, m) => acc + m.totalPaise,
    0,
  );

  return {
    mode,
    discountApplied,
    discountPercent: config.discountPercent,
    discountMinMembers: config.discountMinMembers,
    payingMemberCount: payingMembers.length,
    excludedMemberIds,
    memberBreakdowns,
    restaurantSummaries,
    shortfalls: restaurantSummaries.filter((r) => r.shortfallPaise > 0),
    groupSubtotalPaise,
    groupDiscountPaise,
    groupFeesPaise,
    groupTotalPaise,
    groupSavingsPaise: groupDiscountPaise,
  };
}
