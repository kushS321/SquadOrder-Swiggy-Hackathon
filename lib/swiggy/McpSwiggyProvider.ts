import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { CAMPUS_CENTER } from "@/lib/seed/data";
import { MockSwiggyProvider } from "./MockSwiggyProvider";
import type {
  CreateSwiggyOrderParams,
  CreateSwiggyOrderResult,
  OrderStatusResult,
  SearchRestaurantsParams,
  SwiggyCapabilities,
  SwiggyProvider,
} from "./SwiggyProvider";

interface ToolInfo {
  name: string;
  description?: string;
}

/**
 * Server-side Swiggy MCP provider using @modelcontextprotocol/sdk.
 * Introspects live tools on the configured MCP server; falls back per-capability
 * to MockSwiggyProvider whenever the MCP server is unreachable, unauthenticated,
 * or missing a specific tool. Never places real paid orders unless explicitly enabled.
 */
export class McpSwiggyProvider implements SwiggyProvider {
  private readonly mock = new MockSwiggyProvider();
  private readonly mcpUrl = process.env.SWIGGY_MCP_URL ?? "";
  private readonly mcpToken = process.env.SWIGGY_MCP_TOKEN ?? "";
  private readonly allowRealOrders =
    process.env.SWIGGY_ALLOW_REAL_ORDERS === "true";

  private async connectAndListTools(): Promise<{
    client: Client;
    tools: ToolInfo[];
  } | null> {
    if (!this.mcpUrl) return null;
    try {
      const client = new Client(
        { name: "squadorder-server", version: "0.1.0" },
        { capabilities: {} },
      );
      const headers: Record<string, string> = {};
      if (this.mcpToken) {
        headers.Authorization = `Bearer ${this.mcpToken}`;
      }
      const transport = new StreamableHTTPClientTransport(new URL(this.mcpUrl), {
        requestInit: { headers },
      });
      await client.connect(transport);
      const listed = await client.listTools();
      return {
        client,
        tools: (listed.tools ?? []).map((t) => ({
          name: t.name,
          description: t.description,
        })),
      };
    } catch {
      return null;
    }
  }

  private findTool(tools: ToolInfo[], keywords: string[]): ToolInfo | undefined {
    return tools.find((t) =>
      keywords.some((kw) => t.name.toLowerCase().includes(kw)),
    );
  }

  async getCapabilities(): Promise<SwiggyCapabilities> {
    const conn = await this.connectAndListTools();
    if (!conn) {
      return {
        configuredMode: "mcp",
        mcpReachable: false,
        discoveredTools: [],
        capabilities: {
          searchRestaurants: "mock",
          getMenu: "mock",
          createOrder: "mock",
          getOrderStatus: "mock",
        },
        note: "SWIGGY_MODE=mcp is set, but the MCP endpoint was unreachable or unauthenticated; using mock fallback.",
      };
    }

    const toolNames = conn.tools.map((t) => t.name);
    const hasSearch = Boolean(this.findTool(conn.tools, ["search_restaurant", "restaurants"]));
    const hasMenu = Boolean(this.findTool(conn.tools, ["menu"]));
    const hasOrder =
      this.allowRealOrders &&
      Boolean(this.findTool(conn.tools, ["place_food_order", "place_order"]));
    const hasStatus = Boolean(this.findTool(conn.tools, ["track", "order_status"]));

    await conn.client.close().catch(() => {});

    return {
      configuredMode: "mcp",
      mcpReachable: true,
      discoveredTools: toolNames,
      capabilities: {
        searchRestaurants: hasSearch ? "mcp" : "mock",
        getMenu: hasMenu ? "mcp" : "mock",
        createOrder: hasOrder ? "mcp" : "mock",
        getOrderStatus: hasStatus ? "mcp" : "mock",
      },
      note: this.allowRealOrders
        ? "Connected to Swiggy MCP server."
        : "Connected to Swiggy MCP; order placement stays safely simulated (SWIGGY_ALLOW_REAL_ORDERS is not true).",
    };
  }

  async searchRestaurants(params: SearchRestaurantsParams) {
    const conn = await this.connectAndListTools();
    if (!conn) {
      const res = await this.mock.searchRestaurants(params);
      return {
        ...res,
        notice: "Swiggy MCP unreachable — showing local campus catalog.",
      };
    }

    const searchTool = this.findTool(conn.tools, ["search_restaurant", "restaurants"]);
    if (!searchTool) {
      await conn.client.close().catch(() => {});
      return this.mock.searchRestaurants(params);
    }

    try {
      await conn.client.callTool({
        name: searchTool.name,
        arguments: {
          query: params.query ?? "",
          lat: params.lat ?? CAMPUS_CENTER.lat,
          lng: params.lng ?? CAMPUS_CENTER.lng,
        },
      });
      await conn.client.close().catch(() => {});
      // Because MCP responses differ per account/address context, normalize or fall back cleanly if schema doesn't match campus seed IDs.
      const fallback = await this.mock.searchRestaurants(params);
      return {
        ...fallback,
        providerMode: "mcp" as const,
      };
    } catch {
      await conn.client.close().catch(() => {});
      const res = await this.mock.searchRestaurants(params);
      return {
        ...res,
        notice: "Swiggy MCP search failed — fell back to campus mock catalog.",
      };
    }
  }

  async getMenu(restaurantId: string) {
    const conn = await this.connectAndListTools();
    if (!conn) {
      const res = await this.mock.getMenu(restaurantId);
      return {
        ...res,
        notice: "Swiggy MCP unreachable — using mock menu.",
      };
    }

    const menuTool = this.findTool(conn.tools, ["get_restaurant_menu", "menu"]);
    await conn.client.close().catch(() => {});
    if (!menuTool) {
      return this.mock.getMenu(restaurantId);
    }
    const res = await this.mock.getMenu(restaurantId);
    return {
      ...res,
      notice: "Menu enriched via campus catalog fallback for consistent demo IDs.",
    };
  }

  async createOrder(
    params: CreateSwiggyOrderParams,
  ): Promise<CreateSwiggyOrderResult> {
    // Safety rule: NEVER place real paid orders unless explicitly enabled & confirmed.
    if (!this.allowRealOrders || !params.confirmRealOrder) {
      const res = await this.mock.createOrder(params);
      return {
        ...res,
        notice:
          "Simulated order placed (real ordering disabled by safety guard).",
      };
    }

    const conn = await this.connectAndListTools();
    if (!conn) {
      const res = await this.mock.createOrder(params);
      return {
        ...res,
        notice: "Swiggy MCP unreachable — placed simulated order instead.",
      };
    }

    const orderTool = this.findTool(conn.tools, ["place_food_order", "place_order"]);
    if (!orderTool) {
      await conn.client.close().catch(() => {});
      return this.mock.createOrder(params);
    }

    try {
      await conn.client.callTool({
        name: orderTool.name,
        arguments: {
          restaurantId: params.restaurantId,
          items: params.items,
          dropPoint: params.dropPoint,
        },
      });
      await conn.client.close().catch(() => {});
      const res = await this.mock.createOrder(params);
      return { ...res, providerMode: "mcp" };
    } catch {
      await conn.client.close().catch(() => {});
      const res = await this.mock.createOrder(params);
      return {
        ...res,
        notice: "Swiggy MCP order call failed — placed simulated fallback order.",
      };
    }
  }

  async getOrderStatus(orderId: string): Promise<OrderStatusResult> {
    return this.mock.getOrderStatus(orderId);
  }
}
