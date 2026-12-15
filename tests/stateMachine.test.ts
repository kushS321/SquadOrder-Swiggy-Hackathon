import { describe, expect, it } from "vitest";
import {
  advanceDeliveryStep,
  cancelGroup,
  closeCart,
  expireGroupIfPastDeadline,
  joinGroup,
  markOrdersPlaced,
  recordPayment,
  removePendingMembersAndContinue,
  startPaying,
  updateCartItemQty,
} from "@/lib/domain/stateMachine";
import type { GroupOrder, MenuItem, Restaurant, User } from "@/lib/domain/types";

const organizer: User = {
  id: "u-rahul",
  name: "Rahul",
  phone: "9876543210",
  avatarColor: "#FC8019",
};

const aman: User = {
  id: "u-aman",
  name: "Aman",
  phone: "9876543211",
  avatarColor: "#2F6FDE",
};

const sneha: User = {
  id: "u-sneha",
  name: "Sneha",
  phone: "9876543212",
  avatarColor: "#1E9E5A",
};

const burgerPlace: Restaurant = {
  id: "burger-point",
  name: "Burger Point",
  emoji: "🍔",
  cuisineTag: "Burgers",
  rating: 4.5,
  etaMinutes: 20,
  priceRange: "Rs. 149",
  isVeg: false,
  opensLate: true,
  closingTime: "2:00 AM",
  lat: 25.6093,
  lng: 85.1376,
  minOrderPaise: 14900,
  deliveryFeePaise: 3000,
  platformFeePaise: 500,
  categories: ["Burgers"],
  menu: [],
};

const biryaniPlace: Restaurant = {
  ...burgerPlace,
  id: "biryani-house",
  name: "Biryani House",
  emoji: "🍛",
  minOrderPaise: 19900,
};

const burgerItem: MenuItem = {
  id: "m-burger",
  restaurantId: "burger-point",
  name: "Classic Burger",
  pricePaise: 14900,
  veg: true,
  category: "Burgers",
  emoji: "🍔",
};

const friesItem: MenuItem = {
  id: "m-fries",
  restaurantId: "burger-point",
  name: "Peri Fries",
  pricePaise: 9900,
  veg: true,
  category: "Burgers",
  emoji: "🍟",
};

const biryaniItem: MenuItem = {
  id: "m-biryani",
  restaurantId: "biryani-house",
  name: "Chicken Biryani",
  pricePaise: 19900,
  veg: false,
  category: "Biryani",
  emoji: "🍛",
};

const restaurantsById = {
  "burger-point": burgerPlace,
  "biryani-house": biryaniPlace,
};

function createOpenGroup(now = 1000): GroupOrder {
  return {
    code: "TEST99",
    name: "Hostel A Late Night",
    organizerId: organizer.id,
    dropPoint: "Hostel A gate",
    deadlineAt: now + 20 * 60_000,
    createdAt: now,
    status: "OPEN",
    lateNightMode: true,
    eventConfig: {
      enabled: false,
      eventName: "",
      headcount: 10,
      perHeadBudgetPaise: 20000,
    },
    splitMode: "byItems",
    members: [
      {
        userId: organizer.id,
        name: organizer.name,
        avatarColor: organizer.avatarColor,
        role: "organizer",
        joinedAt: now,
        status: "joined",
        paymentStatus: "none",
      },
    ],
    items: [],
    orders: [],
  };
}

describe("group order state machine", () => {
  it("blocks closing when a restaurant is below minimum order and suggests joining a friend", () => {
    let g = createOpenGroup();
    g = joinGroup(g, aman).group;
    g = updateCartItemQty(g, organizer.id, biryaniPlace, biryaniItem, 1).group;
    // Aman adds only fries (Rs. 99) at Burger Point whose min order is Rs. 149
    g = updateCartItemQty(g, aman.id, burgerPlace, friesItem, 1).group;

    const closeRes = closeCart(g, organizer.id, restaurantsById);
    expect(closeRes.error).toBeDefined();
    expect(closeRes.error).toContain("Burger Point");
    expect(closeRes.error).toContain("Rs. 50");
    expect(closeRes.group.status).toBe("OPEN");
  });

  it("enforces organizer-only closeCart and transitions OPEN -> CLOSED -> PAYING -> LOCKED -> ORDERED -> DELIVERING -> DONE", () => {
    let g = createOpenGroup();
    g = joinGroup(g, aman).group;
    g = joinGroup(g, sneha).group;

    g = updateCartItemQty(g, organizer.id, burgerPlace, burgerItem, 1).group;
    g = updateCartItemQty(g, aman.id, biryaniPlace, biryaniItem, 1).group;
    // Sneha adds nothing (excluded from paying)

    // Non-organizer cannot close
    const unauthorizedClose = closeCart(g, aman.id, restaurantsById);
    expect(unauthorizedClose.error).toBeDefined();

    // Organizer closes
    const closed = closeCart(g, organizer.id, restaurantsById);
    expect(closed.error).toBeUndefined();
    expect(closed.group.status).toBe("CLOSED");

    // Start paying
    const paying = startPaying(closed.group, restaurantsById);
    expect(paying.group.status).toBe("PAYING");
    expect(
      paying.group.members.find((m) => m.userId === sneha.id)?.paymentStatus,
    ).toBe("none");

    // Rahul pays (and double-tapping is safe/idempotent)
    const afterRahul = recordPayment(
      paying.group,
      organizer.id,
      "Google Pay",
      restaurantsById,
    );
    expect(afterRahul.group.status).toBe("PAYING");
    const doubleTap = recordPayment(
      afterRahul.group,
      organizer.id,
      "Google Pay",
      restaurantsById,
    );
    expect(doubleTap.error).toBeUndefined();
    expect(doubleTap.group.status).toBe("PAYING");

    // Aman pays -> automatically locks
    const locked = recordPayment(
      doubleTap.group,
      aman.id,
      "PhonePe",
      restaurantsById,
    );
    expect(locked.group.status).toBe("LOCKED");

    // Place orders
    const ordered = markOrdersPlaced(locked.group, [
      {
        id: "ord-1",
        restaurantId: "burger-point",
        restaurantName: "Burger Point",
        restaurantEmoji: "🍔",
        swiggyOrderId: "SWG-1",
        providerMode: "mock",
        items: [],
        subtotalPaise: 14900,
        etaMinutes: 20,
        step: "Preparing",
        updatedAt: 2000,
      },
      {
        id: "ord-2",
        restaurantId: "biryani-house",
        restaurantName: "Biryani House",
        restaurantEmoji: "🍛",
        swiggyOrderId: "SWG-2",
        providerMode: "mock",
        items: [],
        subtotalPaise: 19900,
        etaMinutes: 25,
        step: "Preparing",
        updatedAt: 2000,
      },
    ]);
    expect(ordered.group.status).toBe("ORDERED");

    // Advance order 1 through all steps to Arrived
    let curr = ordered.group;
    curr = advanceDeliveryStep(curr, "ord-1").group; // Picked up
    curr = advanceDeliveryStep(curr, "ord-1").group; // On the way
    const arrived1 = advanceDeliveryStep(curr, "ord-1"); // Arrived
    expect(arrived1.notifications.some((n) => n.type === "arrival")).toBe(true);
    expect(arrived1.group.status).toBe("DELIVERING");

    // Advance order 2 to Arrived -> group becomes DONE
    curr = arrived1.group;
    curr = advanceDeliveryStep(curr, "ord-2", "Arrived").group;
    expect(curr.status).toBe("DONE");
  });

  it("removes pending members during PAYING, computes refund adjustment, and flags below-min restaurants", () => {
    let g = createOpenGroup();
    g = joinGroup(g, aman).group;
    g = joinGroup(g, sneha).group;

    // Rahul & Aman share Burger Point (149 + 99 = 248 >= 149). Sneha orders from Biryani House.
    //Wait: if Rahul orders Fries (99) and Aman orders Burger (149), removing Aman leaves Burger Point at 99 < 149!
    g = updateCartItemQty(g, organizer.id, burgerPlace, friesItem, 1).group;
    g = updateCartItemQty(g, aman.id, burgerPlace, burgerItem, 1).group;
    g = updateCartItemQty(g, sneha.id, biryaniPlace, biryaniItem, 1).group;

    g = closeCart(g, organizer.id, restaurantsById).group;
    g = startPaying(g, restaurantsById).group;

    // Rahul and Sneha pay; Aman is pending
    g = recordPayment(g, organizer.id, "Google Pay", restaurantsById).group;
    g = recordPayment(g, sneha.id, "Paytm", restaurantsById).group;

    const cutoff = removePendingMembersAndContinue(
      g,
      organizer.id,
      restaurantsById,
    );
    expect(cutoff.error).toBeUndefined();
    expect(cutoff.flaggedRestaurants).toBeDefined();
    expect(cutoff.flaggedRestaurants!.length).toBe(1);
    expect(cutoff.flaggedRestaurants![0]).toContain("Burger Point");
    // Rahul's discount dropped (from 3 members -> 2) and fee changed, so adjustmentNote exists
    const rahulAfter = cutoff.group.members.find((m) => m.userId === organizer.id);
    expect(rahulAfter?.adjustmentNote).toBeDefined();
  });

  it("computes refund adjustment when paid member share drops after removing unpaid member", () => {
    // 4 members so removing 1 unpaid member keeps 3 members (10% discount remains),
    // and unpaid member was NOT sharing a fee? Wait: if unpaid member wasn't in Rahul's restaurant,
    // actually if unpaid member had items at Rahul's restaurant? No, removing someone from Rahul's restaurant raises Rahul's fee share.
    // Let's test equal fee split? In equal fee split with 2 restaurants, removing a member at r2 removes r2's entire fee!
    let g = createOpenGroup();
    const priya: User = {
      id: "u-priya",
      name: "Priya",
      phone: "9876543213",
      avatarColor: "#8A4FD6",
    };
    g = joinGroup(g, aman).group;
    g = joinGroup(g, sneha).group;
    g = joinGroup(g, priya).group;

    g = { ...g, splitMode: "equal" };
    g = updateCartItemQty(g, organizer.id, burgerPlace, burgerItem, 1).group;
    g = updateCartItemQty(g, aman.id, burgerPlace, burgerItem, 1).group;
    g = updateCartItemQty(g, sneha.id, burgerPlace, burgerItem, 1).group;
    // Priya alone ordered from Biryani House (adds Rs. 35 fee to the equal pool!)
    g = updateCartItemQty(g, priya.id, biryaniPlace, biryaniItem, 1).group;

    g = closeCart(g, organizer.id, restaurantsById).group;
    g = startPaying(g, restaurantsById).group;
    g = recordPayment(g, organizer.id, "Google Pay", restaurantsById).group;
    g = recordPayment(g, aman.id, "PhonePe", restaurantsById).group;
    g = recordPayment(g, sneha.id, "Paytm", restaurantsById).group;

    // Remove pending Priya -> Biryani House fee disappears, equal fee drops from 7000/4=1750 to 3500/3=1167!
    const cutoff = removePendingMembersAndContinue(
      g,
      organizer.id,
      restaurantsById,
    );
    expect(cutoff.group.status).toBe("LOCKED");
    const rahulAfter = cutoff.group.members.find((m) => m.userId === organizer.id);
    expect(rahulAfter?.adjustmentNote).toContain("Refund");
    expect(rahulAfter?.adjustmentNote).toContain("(simulated)");
  });

  it("expires open group past deadline and blocks late joiners", () => {
    const g = createOpenGroup(1000);
    const expired = expireGroupIfPastDeadline(g, g.deadlineAt + 1000).group;
    expect(expired.status).toBe("EXPIRED");

    const lateJoin = joinGroup(expired, aman);
    expect(lateJoin.error).toContain("expired");

    const cancelled = cancelGroup(createOpenGroup(), organizer.id).group;
    expect(cancelled.status).toBe("CANCELLED");
    const joinClosed = joinGroup(cancelled, aman);
    expect(joinClosed.error).toContain("closed");
  });
});
