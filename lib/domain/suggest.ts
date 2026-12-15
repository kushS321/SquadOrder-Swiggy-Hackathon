import { formatRs } from "./money";
import { getRestaurantProximityTag } from "./nearby";
import type { Restaurant } from "./types";

export interface SuggestInput {
  restaurants: Restaurant[];
  cartRestaurants: Restaurant[];
  memberCount: number;
  vegRatio: number; // 0 = all non-veg, 0.5 = mixed, 1 = pure veg
  groupBudgetPaise?: number;
  lateNightMode: boolean;
}

export interface SuggestedRestaurant {
  restaurant: Restaurant;
  score: number;
  reasons: string[];
}

/**
 * Simple rule-based group restaurant recommender.
 * Never enforces a per-person budget limit; uses optional group budget purely to rank options.
 */
export function suggestRestaurants({
  restaurants,
  cartRestaurants,
  memberCount,
  vegRatio,
  groupBudgetPaise,
  lateNightMode,
}: SuggestInput): SuggestedRestaurant[] {
  const eligible = lateNightMode
    ? restaurants.filter((r) => r.opensLate)
    : restaurants;

  const targetPerPerson =
    groupBudgetPaise && groupBudgetPaise > 0
      ? groupBudgetPaise / Math.max(1, memberCount)
      : undefined;

  const ranked = eligible.map((restaurant) => {
    let score = restaurant.rating * 15;
    const reasons: string[] = [];

    // 1. Veg/non-veg mix suitability
    const vegCount = restaurant.menu.filter((m) => m.veg).length;
    const nonVegCount = restaurant.menu.length - vegCount;
    if (vegRatio >= 0.8 && restaurant.isVeg) {
      score += 25;
      reasons.push("100% veg friendly");
    } else if (vegRatio > 0.2 && vegRatio < 0.8 && vegCount >= 2 && nonVegCount >= 2) {
      score += 22;
      reasons.push("Great veg + non-veg mix");
    } else if (vegRatio <= 0.2 && nonVegCount >= 3) {
      score += 18;
      reasons.push("Strong non-veg picks");
    }

    // 2. Proximity to existing group picks
    const proximity = getRestaurantProximityTag(restaurant, cartRestaurants);
    if (proximity?.kind === "nearby") {
      score += 30;
      reasons.push(`Within ${proximity.distanceMeters} m of cart picks`);
    } else if (proximity?.kind === "far") {
      score -= 18;
    }

    // 3. Average price vs group budget target
    const avgPrice =
      restaurant.menu.length > 0
        ? Math.round(
            restaurant.menu.reduce((sum, item) => sum + item.pricePaise, 0) /
              restaurant.menu.length,
          )
        : 15000;
    if (targetPerPerson) {
      if (avgPrice <= targetPerPerson) {
        score += 20;
        reasons.push(`Avg ${formatRs(avgPrice)} fits group budget`);
      } else if (avgPrice <= targetPerPerson * 1.25) {
        score += 5;
      } else {
        score -= 10;
      }
    } else if (avgPrice <= 15000) {
      score += 10;
      reasons.push(`Pocket-friendly (avg ${formatRs(avgPrice)})`);
    }

    // 4. Late-night bonus & fast ETA
    if (restaurant.opensLate) {
      score += lateNightMode ? 20 : 6;
      if (lateNightMode) reasons.push(`Open till ${restaurant.closingTime}`);
    }
    if (restaurant.etaMinutes <= 25) {
      score += 10;
      reasons.push(`Fast ${restaurant.etaMinutes} min ETA`);
    }

    if (reasons.length === 0) {
      reasons.push(`Rated ${restaurant.rating.toFixed(1)}★ nearby`);
    }

    return {
      restaurant,
      score: Math.round(score),
      reasons: reasons.slice(0, 3),
    };
  });

  ranked.sort((a, b) => b.score - a.score);
  return ranked;
}
