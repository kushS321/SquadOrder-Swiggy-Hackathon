import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSwiggyProvider } from "@/lib/swiggy/getSwiggyProvider";
import { MockSwiggyProvider } from "@/lib/swiggy/MockSwiggyProvider";

const OrderBodySchema = z.object({
  restaurantId: z.string().min(1),
  dropPoint: z.string().min(1),
  groupCode: z.string().min(1),
  confirmRealOrder: z.boolean().optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        name: z.string().min(1),
        qty: z.number().int().min(1),
        pricePaise: z.number().int().min(0),
      }),
    )
    .min(1),
});

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = OrderBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid order request payload.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const provider = getSwiggyProvider();
  try {
    const placed = await provider.createOrder(parsed.data);
    return NextResponse.json(placed);
  } catch {
    // Graceful fallback to mock with a clear notice
    const mock = new MockSwiggyProvider();
    const fallback = await mock.createOrder(parsed.data);
    return NextResponse.json({
      ...fallback,
      notice: "Swiggy provider call failed; placed simulated fallback order.",
    });
  }
}
