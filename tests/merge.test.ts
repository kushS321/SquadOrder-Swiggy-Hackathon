import { describe, expect, it } from "vitest";
import { mergeGroupOrders } from "@/lib/domain/merge";
import { createDemoGroupHostelA } from "@/lib/seed/data";
import type { GroupOrder } from "@/lib/domain/types";

describe("mergeGroupOrders", () => {
  it("merges concurrent payments from two phones without overwriting either and auto-locks", () => {
    const base: GroupOrder = {
      ...createDemoGroupHostelA(1000),
      status: "PAYING",
      members: [
        {
          userId: "u-kush",
          name: "kush Kumar",
          avatarColor: "#FC8019",
          role: "organizer",
          joinedAt: 1000,
          status: "added",
          paymentStatus: "pending",
        },
        {
          userId: "u-aman",
          name: "Aman",
          avatarColor: "#2F6FDE",
          role: "member",
          joinedAt: 1001,
          status: "added",
          paymentStatus: "pending",
        },
      ],
      items: [
        {
          id: "i1",
          memberId: "u-kush",
          restaurantId: "burger-point",
          menuItemId: "burger-point-m1",
          name: "Veg Burger",
          pricePaise: 14900,
          qty: 2,
          veg: true,
          emoji: "🍔",
          addedAt: 1000,
        },
        {
          id: "i2",
          memberId: "u-aman",
          restaurantId: "biryani-house",
          menuItemId: "biryani-house-m1",
          name: "Chicken Biryani",
          pricePaise: 19900,
          qty: 2,
          veg: false,
          emoji: "🍛",
          addedAt: 1001,
        },
      ],
    };

    const phone1Paid: GroupOrder = {
      ...base,
      members: [
        {
          ...base.members[0],
          paymentStatus: "paid",
          paidAmountPaise: 33300,
          paidVia: "Google Pay",
        },
        base.members[1],
      ],
    };

    const phone2Paid: GroupOrder = {
      ...base,
      members: [
        base.members[0],
        {
          ...base.members[1],
          paymentStatus: "paid",
          paidAmountPaise: 37300,
          paidVia: "Google Pay",
        },
      ],
    };

    const merged = mergeGroupOrders(phone1Paid, phone2Paid);

    expect(merged.members.every((m) => m.paymentStatus === "paid")).toBe(true);
    expect(merged.status).toBe("LOCKED");
  });

  it("merges items per member without losing another friend's cart items", () => {
    const base = createDemoGroupHostelA(1000);
    const phone1: GroupOrder = {
      ...base,
      memberItemUpdatedAt: { "u-rahul": 2000 },
    };
    const phone2: GroupOrder = {
      ...base,
      members: [
        ...base.members,
        {
          userId: "u-aman",
          name: "Aman",
          avatarColor: "#2F6FDE",
          role: "member",
          joinedAt: 1500,
          status: "added",
          paymentStatus: "none",
        },
      ],
      items: [
        {
          id: "aman-item",
          memberId: "u-aman",
          restaurantId: "biryani-house",
          menuItemId: "biryani-house-m1",
          name: "Chicken Biryani",
          pricePaise: 19900,
          qty: 1,
          veg: false,
          emoji: "🍛",
          addedAt: 2100,
        },
      ],
      memberItemUpdatedAt: { "u-aman": 2100 },
    };

    const merged = mergeGroupOrders(phone1, phone2);
    expect(merged.items).toHaveLength(2);
    expect(merged.items.some((i) => i.memberId === "u-rahul")).toBe(true);
    expect(merged.items.some((i) => i.memberId === "u-aman")).toBe(true);
  });
});
