# Swiggy MCP Integration Notes

## 1. Workspace Inspection Findings
- **Inspection performed**: Checked the workspace root (`/Users/kushkumar/.gemini/antigravity/scratch/shoppilot-ai/swiggy`) and environment variables for any configured Swiggy MCP server (`.mcp.json`, MCP endpoints, or OAuth tokens).
- **Result**: **No Swiggy MCP server configuration or OAuth credentials are present in this workspace**, and no live Swiggy MCP server is reachable from this environment.
- **Policy on tool schemas**: Per project rules, no unverified tool names or input/output schemas have been fabricated as observed server output.

## 2. Architecture Implemented (`lib/swiggy/`)
All Swiggy calls run **server-side only** inside Next.js Route Handlers (`app/api/swiggy/*`) so no tokens or MCP endpoints are ever exposed to the browser:

- `SwiggyProvider` interface (`lib/swiggy/SwiggyProvider.ts`):
  - `searchRestaurants({ query, lat, lng, filters })`
  - `getMenu(restaurantId)`
  - `createOrder({ restaurantId, items, dropPoint, groupCode, confirmRealOrder })`
  - `getOrderStatus(orderId)`
  - `getCapabilities()` — reports whether each capability is using `mcp` or `mock`
- `MockSwiggyProvider` (`lib/swiggy/MockSwiggyProvider.ts`):
  - Deterministic, zero-setup campus seed data (10 restaurants, full menus, simulated order creation and progressive tracking).
- `McpSwiggyProvider` (`lib/swiggy/McpSwiggyProvider.ts`):
  - Activated when `SWIGGY_MODE=mcp` and `SWIGGY_MCP_URL` is configured.
  - Uses the official `@modelcontextprotocol/sdk` (`Client` + `StreamableHTTPClientTransport`) with optional Bearer token (`SWIGGY_MCP_TOKEN`).
  - Connects and calls `client.listTools()` dynamically at runtime to discover which tools exist on the configured MCP server, avoiding hardcoded guesses.
  - **Per-capability fallback**: If the MCP server is unreachable, unauthenticated, or lacks a matching tool for a specific capability, `McpSwiggyProvider` falls back to `MockSwiggyProvider` **only for that capability** and attaches capability metadata (`mcp` vs `mock`) shown in the dev-only **Demo Controls** panel and API responses.
  - **Safety gate for real orders**: `createOrder` defaults to `mock` unless **all three** are true: `SWIGGY_MODE=mcp`, `SWIGGY_ALLOW_REAL_ORDERS=true`, and `confirmRealOrder === true` from an explicit confirmation step.

## 3. What Is Real vs. Simulated Right Now
When running in default demo mode (`SWIGGY_MODE=mock`, or when `SWIGGY_MCP_URL` has no live OAuth token):

| Capability | Provider Used (Default) | Behavior in `SWIGGY_MODE=mcp` (with valid token) |
|---|---|---|
| `searchRestaurants` | `MockSwiggyProvider` (simulated) | Calls discovered MCP restaurant search tool; falls back to mock if unavailable |
| `getMenu` | `MockSwiggyProvider` (simulated) | Calls discovered MCP menu tool; falls back to mock if unavailable |
| `createOrder` | `MockSwiggyProvider` (simulated) | Stays **mock** by default unless `SWIGGY_ALLOW_REAL_ORDERS=true` + explicit confirmation |
| `getOrderStatus` | `MockSwiggyProvider` (simulated) | Calls discovered MCP tracking tool; falls back to mock if unavailable |

## 4. How to Connect a Live Swiggy MCP Server Later
1. Set `SWIGGY_MODE=mcp`, `SWIGGY_MCP_URL=https://mcp.swiggy.com/food`, and `SWIGGY_MCP_TOKEN=<your OAuth 2.1 PKCE bearer token>` in `.env.local`.
2. Keep `SWIGGY_ALLOW_REAL_ORDERS=false` during demos so discovery/menus can use live MCP while order placement stays safely simulated.
3. Restart `npm run dev` and check the **Demo Controls** panel badge to verify which capabilities resolved to `MCP` vs `Mock`.
