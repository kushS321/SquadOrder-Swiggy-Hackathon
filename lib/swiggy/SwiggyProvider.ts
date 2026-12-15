import type { DeliveryStep, MenuItem, Restaurant } from "@/lib/domain/types";

export interface SearchRestaurantsParams {
  query?: string;
  lat?: number;
  lng?: number;
  filters?: {
    vegOnly?: boolean;
    underRs150?: boolean;
    openLate?: boolean;
  };
}

export interface CreateSwiggyOrderParams {
  restaurantId: string;
  items: Array<{ menuItemId: string; name: string; qty: number; pricePaise: number }>;
  dropPoint: string;
  groupCode: string;
  confirmRealOrder?: boolean;
}

export interface CreateSwiggyOrderResult {
  swiggyOrderId: string;
  restaurantId: string;
  etaMinutes: number;
  step: DeliveryStep;
  providerMode: "mock" | "mcp";
  notice?: string;
}

export interface OrderStatusResult {
  swiggyOrderId: string;
  step: DeliveryStep;
  etaMinutes: number;
  providerMode: "mock" | "mcp";
}

export interface SwiggyCapabilities {
  configuredMode: "mock" | "mcp";
  mcpReachable: boolean;
  discoveredTools: string[];
  capabilities: {
    searchRestaurants: "mock" | "mcp";
    getMenu: "mock" | "mcp";
    createOrder: "mock" | "mcp";
    getOrderStatus: "mock" | "mcp";
  };
  note: string;
}

export interface SwiggyProvider {
  searchRestaurants(params: SearchRestaurantsParams): Promise<{
    restaurants: Restaurant[];
    providerMode: "mock" | "mcp";
    notice?: string;
  }>;
  getMenu(restaurantId: string): Promise<{
    restaurant: Restaurant | null;
    menu: MenuItem[];
    providerMode: "mock" | "mcp";
    notice?: string;
  }>;
  createOrder(params: CreateSwiggyOrderParams): Promise<CreateSwiggyOrderResult>;
  getOrderStatus(orderId: string): Promise<OrderStatusResult>;
  getCapabilities(): Promise<SwiggyCapabilities>;
}
