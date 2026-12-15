import { describe, expect, it } from "vitest";
import {
  buildShareUrl,
  decodeInvitePayload,
  encodeInvitePayload,
} from "@/lib/domain/inviteLink";
import { createDemoGroupHostelA } from "@/lib/seed/data";

describe("cross-device invite link encoding", () => {
  it("encodes and decodes a group invite payload including Unicode names", () => {
    const group = {
      ...createDemoGroupHostelA(),
      code: "YHPW8A",
      name: "Hostel A 🍕 Late Night",
      dropPoint: "Hostel A gate",
    };

    const token = encodeInvitePayload(group);
    const decoded = decodeInvitePayload(token);

    expect(decoded).not.toBeNull();
    expect(decoded!.code).toBe("YHPW8A");
    expect(decoded!.name).toBe("Hostel A 🍕 Late Night");
    expect(decoded!.dropPoint).toBe("Hostel A gate");
    expect(decoded!.status).toBe("OPEN");
    expect(decoded!.members[0].name).toBe("Rahul");
  });

  it("builds share URL containing ?g= payload and rejects tampered payloads", () => {
    const group = createDemoGroupHostelA();
    const url = buildShareUrl(group, "https://example.vercel.app");
    expect(url).toContain(`/join/${group.code}?g=`);
    expect(decodeInvitePayload("not-valid-base64")).toBeNull();
  });
});
