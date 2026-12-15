import { NextRequest, NextResponse } from "next/server";
import { getSwiggyProvider } from "@/lib/swiggy/getSwiggyProvider";

export async function GET(request: NextRequest) {
  const restaurantId = request.nextUrl.searchParams.get("restaurantId");
  if (!restaurantId) {
    return NextResponse.json(
      { error: "Missing restaurantId query parameter." },
      { status: 400 },
    );
  }

  try {
    const provider = getSwiggyProvider();
    const result = await provider.getMenu(restaurantId);
    if (!result.restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found." },
        { status: 404 },
      );
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch restaurant menu." },
      { status: 500 },
    );
  }
}
