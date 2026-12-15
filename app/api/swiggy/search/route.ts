import { NextRequest, NextResponse } from "next/server";
import { getSwiggyProvider } from "@/lib/swiggy/getSwiggyProvider";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const query = params.get("query") ?? undefined;
    const vegOnly = params.get("vegOnly") === "true";
    const underRs150 = params.get("underRs150") === "true";
    const openLate = params.get("openLate") === "true";

    const provider = getSwiggyProvider();
    const result = await provider.searchRestaurants({
      query,
      filters: { vegOnly, underRs150, openLate },
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error: "Could not search restaurants right now.",
        detail: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
