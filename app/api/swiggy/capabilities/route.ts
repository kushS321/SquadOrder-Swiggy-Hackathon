import { NextResponse } from "next/server";
import { getSwiggyProvider } from "@/lib/swiggy/getSwiggyProvider";

export async function GET() {
  try {
    const provider = getSwiggyProvider();
    const capabilities = await provider.getCapabilities();
    return NextResponse.json(capabilities);
  } catch {
    return NextResponse.json(
      {
        configuredMode: "mock",
        mcpReachable: false,
        discoveredTools: [],
        capabilities: {
          searchRestaurants: "mock",
          getMenu: "mock",
          createOrder: "mock",
          getOrderStatus: "mock",
        },
        note: "Failed to inspect Swiggy provider; defaulting to mock.",
      },
      { status: 200 },
    );
  }
}
