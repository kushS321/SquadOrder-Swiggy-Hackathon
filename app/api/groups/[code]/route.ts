import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import type { GroupOrder } from "@/lib/domain/types";
import { createDemoGroupHostelA } from "@/lib/seed/data";

const STORE_PATH = "/tmp/squadorder-groups.json";

declare global {
  var __squadGroups: Record<string, GroupOrder> | undefined;
}

function readGroupsMap(): Record<string, GroupOrder> {
  if (!globalThis.__squadGroups) {
    globalThis.__squadGroups = {};
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, "utf8");
        globalThis.__squadGroups = JSON.parse(raw) as Record<string, GroupOrder>;
      }
    } catch {
      // ignore fs errors in read-only runtimes
    }
    if (!globalThis.__squadGroups.HOSTEL) {
      const demo = createDemoGroupHostelA();
      globalThis.__squadGroups[demo.code] = demo;
    }
  }
  return globalThis.__squadGroups;
}

function persistGroupsMap(map: Record<string, GroupOrder>) {
  globalThis.__squadGroups = map;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(map), "utf8");
  } catch {
    // ignore fs errors
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const upper = code.trim().toUpperCase();
  const map = readGroupsMap();
  const group = map[upper] ?? null;

  if (!group) {
    return NextResponse.json({ group: null }, { status: 404 });
  }
  return NextResponse.json({ group });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const upper = code.trim().toUpperCase();

  let body: { group?: GroupOrder };
  try {
    body = (await request.json()) as { group?: GroupOrder };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const incoming = body.group;
  if (!incoming || incoming.code.toUpperCase() !== upper) {
    return NextResponse.json({ error: "Group payload mismatch." }, { status: 400 });
  }

  const map = readGroupsMap();
  const existing = map[upper];

  // If incoming is a fresh bootstrap from ?g= while existing already has items/members, keep richer state
  if (
    existing &&
    existing.status !== "OPEN" &&
    incoming.status === "OPEN" &&
    incoming.items.length === 0
  ) {
    return NextResponse.json({ group: existing });
  }

  map[upper] = incoming;
  persistGroupsMap(map);
  return NextResponse.json({ group: incoming });
}
