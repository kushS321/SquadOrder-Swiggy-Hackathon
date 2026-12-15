import { describe, expect, it } from "vitest";
import { computeSplit } from "@/lib/domain/split";
import { allocateByWeights, formatRs } from "@/lib/domain/money";
import type { CartItem, GroupMember, Restaurant } from "@/lib/domain/types";

function makeRestaurant(
  id: string,
  name: string,
  opts: Partial<Restaurant> = {},
): Restaurant {
  return {
    id,
    name,
    emoji: "🍔",
    cuisineTag: "Fast Food",
    rating: 4.4,
    etaMinutes: 25,
    priceRange: "Rs. 150 for one",
    isVeg: false,
    opensLate: true,
    closingTime: "2:00 AM",
    lat: 25.6093,
    lng: 85.1376,
    minOrderPaise: 9900,
    deliveryFeePaise: 3000,
    platformFeePaise: 500,
    categories: ["Mains"],
    menu: [],
    ...opts,
  };
}

function makeMember(userId: string, name: string): GroupMember {
  return {
    userId,
    name,
    avatarColor: "#FC8019",
    role: userId === "u1" ? "organizer" : "member",
    joinedAt: 1000,
    status: "added",
    paymentStatus: "none",
  };
}

describe("money helpers", () => {
  it("formats paise cleanly with Rs.", () => {
    expect(formatRs(14900)).toBe("Rs. 149");
    expect(formatRs(14950)).toBe("Rs. 149.50");
    expect(formatRs(0)).toBe("Rs. 0");
    expect(formatRs(-3500)).toBe("-Rs. 35");
  });

  it("allocates exact integer paise with largest remainder", () => {
    const shares = allocateByWeights(100, [1, 1, 1]);
    expect(shares).toEqual([34, 33, 33]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe("computeSplit", () => {
  const rBurger = makeRestaurant("r1", "Burger Point");
  const rBiryani = makeRestaurant("r2", "Biryani House");
  const rRoll = makeRestaurant("r3", "Roll Corner");
  const restaurantsById = {
    r1: rBurger,
    r2: rBiryani,
    r3: rRoll,
  };

  const members = [
    makeMember("u1", "Rahul"),
    makeMember("u2", "Aman"),
    makeMember("u3", "Sneha"),
  ];

  it("applies 10% group discount when >= 3 paying members and preserves exact invariants", () => {
    const items: CartItem[] = [
      {
        id: "i1",
        memberId: "u1",
        restaurantId: "r1",
        menuItemId: "m1",
        name: "Burger",
        pricePaise: 14900,
        qty: 1,
        veg: true,
        emoji: "🍔",
        addedAt: 1,
      },
      {
        id: "i2",
        memberId: "u2",
        restaurantId: "r2",
        menuItemId: "m2",
        name: "Biryani",
        pricePaise: 19900,
        qty: 1,
        veg: false,
        emoji: "🍛",
        addedAt: 2,
      },
      {
        id: "i3",
        memberId: "u3",
        restaurantId: "r3",
        menuItemId: "m3",
        name: "Paneer Roll",
        pricePaise: 9900,
        qty: 1,
        veg: true,
        emoji: "🌯",
        addedAt: 3,
      },
    ];

    const res = computeSplit({
      items,
      members,
      restaurantsById,
      mode: "byItems",
    });

    expect(res.discountApplied).toBe(true);
    expect(res.payingMemberCount).toBe(3);

    for (const mb of res.memberBreakdowns) {
      expect(Number.isInteger(mb.totalPaise)).toBe(true);
      expect(mb.totalPaise).toBeGreaterThanOrEqual(0);
    }

    const sumTotals = res.memberBreakdowns.reduce((a, b) => a + b.totalPaise, 0);
    expect(sumTotals).toBe(
      res.groupSubtotalPaise - res.groupDiscountPaise + res.groupFeesPaise,
    );
    expect(sumTotals).toBe(res.groupTotalPaise);
  });

  it("does not apply discount when fewer than 3 paying members", () => {
    const items: CartItem[] = [
      {
        id: "i1",
        memberId: "u1",
        restaurantId: "r1",
        menuItemId: "m1",
        name: "Burger",
        pricePaise: 14900,
        qty: 1,
        veg: true,
        emoji: "🍔",
        addedAt: 1,
      },
      {
        id: "i2",
        memberId: "u2",
        restaurantId: "r1",
        menuItemId: "m2",
        name: "Fries",
        pricePaise: 9900,
        qty: 1,
        veg: true,
        emoji: "🍟",
        addedAt: 2,
      },
    ];

    const res = computeSplit({
      items,
      members, // u3 has 0 items!
      restaurantsById,
      mode: "byItems",
    });

    expect(res.payingMemberCount).toBe(2);
    expect(res.excludedMemberIds).toEqual(["u3"]);
    expect(res.discountApplied).toBe(false);
    expect(res.groupDiscountPaise).toBe(0);
    expect(res.groupFeesPaise).toBe(3500);
  });

  it("splits single-restaurant fees proportionally in byItems mode and evenly in equal mode", () => {
    const items: CartItem[] = [
      {
        id: "i1",
        memberId: "u1",
        restaurantId: "r1",
        menuItemId: "m1",
        name: "Item A",
        pricePaise: 20000, // 2/3 of r1
        qty: 1,
        veg: true,
        emoji: "🍔",
        addedAt: 1,
      },
      {
        id: "i2",
        memberId: "u2",
        restaurantId: "r1",
        menuItemId: "m2",
        name: "Item B",
        pricePaise: 10000, // 1/3 of r1
        qty: 1,
        veg: true,
        emoji: "🍟",
        addedAt: 2,
      },
      {
        id: "i3",
        memberId: "u3",
        restaurantId: "r2",
        menuItemId: "m3",
        name: "Biryani",
        pricePaise: 19900,
        qty: 1,
        veg: false,
        emoji: "🍛",
        addedAt: 3,
      },
    ];

    const byItems = computeSplit({
      items,
      members,
      restaurantsById,
      mode: "byItems",
    });
    const u1ByItems = byItems.memberBreakdowns.find((b) => b.memberId === "u1")!;
    const u2ByItems = byItems.memberBreakdowns.find((b) => b.memberId === "u2")!;
    const u3ByItems = byItems.memberBreakdowns.find((b) => b.memberId === "u3")!;

    // r1 fee (3500) split 2:1 -> 2333 and 1167
    expect(u1ByItems.feeSharePaise + u2ByItems.feeSharePaise).toBe(3500);
    expect(u1ByItems.feeSharePaise).toBe(2333);
    expect(u2ByItems.feeSharePaise).toBe(1167);
    // r2 fee (3500) paid only by u3
    expect(u3ByItems.feeSharePaise).toBe(3500);

    const equal = computeSplit({
      items,
      members,
      restaurantsById,
      mode: "equal",
    });
    // Total fees = 7000 across 3 members -> 2334, 2333, 2333
    const equalFees = equal.memberBreakdowns.map((b) => b.feeSharePaise);
    expect(equalFees.reduce((a, b) => a + b, 0)).toBe(7000);
    expect(equalFees).toEqual([2334, 2333, 2333]);
  });

  it("handles tricky paise rounding with exact sum invariant", () => {
    const trickyRest = makeRestaurant("r1", "Odd Fee", {
      deliveryFeePaise: 1001,
      platformFeePaise: 0,
    });
    const items: CartItem[] = [
      {
        id: "i1",
        memberId: "u1",
        restaurantId: "r1",
        menuItemId: "m1",
        name: "A",
        pricePaise: 11100,
        qty: 1,
        veg: true,
        emoji: "🍕",
        addedAt: 1,
      },
      {
        id: "i2",
        memberId: "u2",
        restaurantId: "r1",
        menuItemId: "m2",
        name: "B",
        pricePaise: 11300,
        qty: 1,
        veg: true,
        emoji: "🍕",
        addedAt: 2,
      },
      {
        id: "i3",
        memberId: "u3",
        restaurantId: "r1",
        menuItemId: "m3",
        name: "C",
        pricePaise: 11700,
        qty: 1,
        veg: true,
        emoji: "🍕",
        addedAt: 3,
      },
    ];

    const res = computeSplit({
      items,
      members,
      restaurantsById: { r1: trickyRest },
      mode: "byItems",
    });
    expect(res.groupFeesPaise).toBe(1001);
    const totalSum = res.memberBreakdowns.reduce((a, b) => a + b.totalPaise, 0);
    expect(totalSum).toBe(
      res.groupSubtotalPaise - res.groupDiscountPaise + res.groupFeesPaise,
    );
  });
});
