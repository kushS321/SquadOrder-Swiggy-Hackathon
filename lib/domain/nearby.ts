import type { Restaurant } from "./types";

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle distance between two coordinates in meters.
 */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_M * c);
}

export interface ProximityTag {
  kind: "nearby" | "far" | "moderate";
  label: string;
  distanceMeters: number;
}

/**
 * Tags a restaurant relative to other restaurants already in the group cart:
 * - <= 500 m from at least one other restaurant in cart: "Nearby, arrives together"
 * - > 1500 m (1.5 km) from all other restaurants in cart: "May arrive later than the rest"
 * - 501 m .. 1500 m: moderate distance notice
 */
export function getRestaurantProximityTag(
  restaurant: Restaurant,
  cartRestaurants: Restaurant[],
): ProximityTag | null {
  const others = cartRestaurants.filter((r) => r.id !== restaurant.id);
  if (others.length === 0) return null;

  const distances = others.map((other) =>
    haversineMeters(restaurant.lat, restaurant.lng, other.lat, other.lng),
  );
  const minDist = Math.min(...distances);

  if (minDist <= 500) {
    return {
      kind: "nearby",
      label: "Nearby, arrives together",
      distanceMeters: minDist,
    };
  }
  if (minDist > 1500) {
    return {
      kind: "far",
      label: "May arrive later than the rest",
      distanceMeters: minDist,
    };
  }
  return {
    kind: "moderate",
    label: `${minDist} m from group picks`,
    distanceMeters: minDist,
  };
}
