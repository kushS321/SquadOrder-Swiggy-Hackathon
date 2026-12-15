import { NextRequest, NextResponse } from "next/server";
import { getSwiggyProvider } from "@/lib/swiggy/getSwiggyProvider";

export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("orderId");
  if (!orderId) {
    return NextResponse.json(
      { error: "Missing orderId query parameter." },
      { status: 400 },
    );
  }

  try {
    const provider = getSwiggyProvider();
    const status = await provider.getOrderStatus(orderId);
    return NextResponse.json(status);
  } catch {
    return NextResponse.json(
      { error: "Failed to load order status." },
      { status: 500 },
    );
  }
}
