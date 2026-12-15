import { z } from "zod";
import { rupeesToPaise } from "./money";
import type { AvatarColor, EventConfig, GroupOrder } from "./types";

const InvitePayloadSchema = z.object({
  c: z.string().min(2),
  n: z.string().min(1),
  d: z.string().min(1),
  dl: z.number(),
  cr: z.number(),
  oid: z.string().min(1),
  on: z.string().min(1),
  oc: z.enum(["#FC8019", "#2F6FDE", "#1E9E5A", "#8A4FD6"]),
  ln: z.boolean().optional(),
  ev: z
    .object({
      enabled: z.boolean(),
      eventName: z.string(),
      headcount: z.number(),
      perHeadBudgetPaise: z.number(),
    })
    .optional(),
});

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): string {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeInvitePayload(group: GroupOrder): string {
  const organizer = group.members.find((m) => m.userId === group.organizerId);
  const payload = {
    c: group.code,
    n: group.name,
    d: group.dropPoint,
    dl: group.deadlineAt,
    cr: group.createdAt,
    oid: group.organizerId,
    on: organizer?.name ?? "Organizer",
    oc: (organizer?.avatarColor ?? "#FC8019") as AvatarColor,
    ln: group.lateNightMode,
    ev: group.eventConfig,
  };
  return toBase64Url(JSON.stringify(payload));
}

export function decodeInvitePayload(encoded: string): GroupOrder | null {
  try {
    const json = fromBase64Url(encoded);
    const parsed = InvitePayloadSchema.safeParse(JSON.parse(json));
    if (!parsed.success) return null;
    const p = parsed.data;
    const eventConfig: EventConfig = p.ev ?? {
      enabled: false,
      eventName: "",
      headcount: 10,
      perHeadBudgetPaise: rupeesToPaise(200),
    };

    // Keep invited group open even if a clock skew or earlier share link occurs unless far past
    const now = Date.now();
    const effectiveDeadline =
      p.dl > now ? p.dl : now + 20 * 60_000;

    return {
      code: p.c.toUpperCase(),
      name: p.n,
      organizerId: p.oid,
      dropPoint: p.d,
      deadlineAt: effectiveDeadline,
      createdAt: p.cr,
      status: "OPEN",
      lateNightMode: Boolean(p.ln),
      eventConfig,
      splitMode: "byItems",
      members: [
        {
          userId: p.oid,
          name: p.on,
          avatarColor: p.oc,
          role: "organizer",
          joinedAt: p.cr,
          status: "joined",
          paymentStatus: "none",
        },
      ],
      items: [],
      orders: [],
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(group: GroupOrder, origin = ""): string {
  const token = encodeInvitePayload(group);
  const path = `/join/${group.code}?g=${encodeURIComponent(token)}`;
  return origin ? `${origin}${path}` : path;
}
