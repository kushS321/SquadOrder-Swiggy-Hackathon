import { RESTAURANTS_BY_ID, SEED_RESTAURANTS } from "@/lib/seed/data";
import type { DeliveryStep } from "@/lib/domain/types";
import type {
  CreateSwiggyOrderParams,
  CreateSwiggyOrderResult,
  OrderStatusResult,
  SearchRestaurantsParams,
  SwiggyCapabilities,
  SwiggyProvider,
} from "./SwiggyProvider";

export class MockSwiggyProvider implements SwiggyProvider {
  async searchRestaurants(params: SearchRestaurantsParams) {
    const q = (params.query ?? "").trim().toLowerCase();
    const filters = params.filters ?? {};

    const results = SEED_RESTAURANTS.filter((r) => {
      if (filters.vegOnly && !r.isVeg) return false;
      if (filters.openLate && !r.opensLate) return false;
      if (filters.underRs150) {
        const hasUnder150 = r.menu.some((m) => m.pricePaise <= 15000);
        if (!hasUnder150) return false;
      }
      if (q) {
        const matchesName = r.name.toLowerCase().includes(q);
        const matchesCuisine = r.cuisineTag.toLowerCase().includes(q);
        const matchesMenu = r.menu.some((m) => m.name.toLowerCase().includes(q));
        if (!matchesName && !matchesCuisine && !matchesMenu) return false;
      }
      return true;
    });

    return {
      restaurants: results,
      providerMode: "mock" as const,
    };
  }

  async getMenu(restaurantId: string) {
    const restaurant = RESTAURANTS_BY_ID[restaurantId] ?? null;
    return {
      restaurant,
      menu: restaurant?.menu ?? [],
      providerMode: "mock" as const,
    };
  }

  async createOrder(
    params: CreateSwiggyOrderParams,
  ): Promise<CreateSwiggyOrderResult> {
    const restaurant = RESTAURANTS_BY_ID[params.restaurantId];
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    return {
      swiggyOrderId: `SWG-${params.groupCode}-${suffix}`,
      restaurantId: params.restaurantId,
      etaMinutes: restaurant?.etaMinutes ?? 25,
      step: "Preparing",
      providerMode: "mock",
    };
  }

  async getOrderStatus(orderId: string): Promise<OrderStatusResult> {
    const steps: DeliveryStep[] = ["Preparing", "Picked up", "On the way", "Arrived"];
    return {
      swiggyOrderId: orderId,
      step: steps[0],
      etaMinutes: 20,
      providerMode: "mock",
    };
  }

  async getCapabilities(): Promise<SwiggyCapabilities> {
    return {
      configuredMode: "mock",
      mcpReachable: false,
      discoveredTools: [],
      capabilities: {
        searchRestaurants: "mock",
        getMenu: "mock",
        createOrder: "mock",
        getOrderStatus: "mock",
      },
      note: "Running in zero-setup MockSwiggyProvider mode (SWIGGY_MODE=mock).",
    };
  }
}
