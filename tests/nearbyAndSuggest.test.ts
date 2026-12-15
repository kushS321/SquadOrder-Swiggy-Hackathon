import { describe, expect, it } from "vitest";
import { getRestaurantProximityTag, haversineMeters } from "@/lib/domain/nearby";
import { suggestRestaurants } from "@/lib/domain/suggest";
import type { Restaurant } from "@/lib/domain/types";

const baseRestaurant: Restaurant = {
  id: "r1",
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
  menu: [
    {
      id: "m1",
      restaurantId: "r1",
      name: "Veg Burger",
      pricePaise: 12900,
      veg: true,
      category: "Burgers",
      emoji: "🍔",
    },
    {
      id: "m2",
      restaurantId: "r1",
      name: "Chicken Burger",
      pricePaise: 14900,
      veg: false,
      category: "Burgers",
      emoji: "🍔",
    },
  ],
};

describe("nearby & suggest", () => {
  it("tags restaurants within 500m as nearby and > 1.5km as far", () => {
    const near: Restaurant = {
      ...baseRestaurant,
      id: "r2",
      name: "Roll Corner",
      lat: 25.6105, // ~133m north
      lng: 85.1380,
    };
    const far: Restaurant = {
      ...baseRestaurant,
      id: "r3",
      name: "Far Pizza",
      lat: 25.6275, // ~2 km north
      lng: 85.1376,
    };

    expect(haversineMeters(baseRestaurant.lat, baseRestaurant.lng, near.lat, near.lng)).toBeLessThan(500);
    expect(haversineMeters(baseRestaurant.lat, baseRestaurant.lng, far.lat, far.lng)).toBeGreaterThan(1500);

    expect(getRestaurantProximityTag(near, [baseRestaurant])?.kind).toBe("nearby");
    expect(getRestaurantProximityTag(far, [baseRestaurant])?.kind).toBe("far");
  });

  it("filters out closed restaurants in lateNightMode and prioritizes nearby cluster", () => {
    const dayOnly: Restaurant = {
      ...baseRestaurant,
      id: "day",
      name: "Day Bowl",
      opensLate: false,
      closingTime: "10:00 PM",
    };
    const lateNear: Restaurant = {
      ...baseRestaurant,
      id: "late-near",
      name: "Late Roll",
      lat: 25.6102,
      lng: 85.1378,
      opensLate: true,
    };
    const lateFar: Restaurant = {
      ...baseRestaurant,
      id: "late-far",
      name: "Late Far",
      lat: 25.6300,
      lng: 85.1376,
      opensLate: true,
    };

    const ranked = suggestRestaurants({
      restaurants: [dayOnly, lateFar, lateNear],
      cartRestaurants: [baseRestaurant],
      memberCount: 4,
      vegRatio: 0.5,
      groupBudgetPaise: 60000,
      lateNightMode: true,
    });

    expect(ranked.map((r) => r.restaurant.id)).toEqual(["late-near", "late-far"]);
  });
});
