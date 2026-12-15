"use client";

import {
  CheckCircle2,
  FastForward,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  UserPlus,
  Wrench,
  X,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { SEED_USERS } from "@/lib/seed/data";
import { useSquadStore } from "@/lib/store/useSquadStore";

export function DemoControls() {
  // Hidden in production builds
  if (process.env.NODE_ENV === "production") {
    return null;
  }

  return <DemoControlsInner />;
}

function DemoControlsInner() {
  const [open, setOpen] = useState(false);
  const params = useParams<{ code?: string }>();
  const router = useRouter();

  const user = useSquadStore((s) => s.user);
  const groups = useSquadStore((s) => s.groups);
  const deliverySpeed = useSquadStore((s) => s.deliverySpeed);
  const capabilities = useSquadStore((s) => s.capabilities);
  const loginUser = useSquadStore((s) => s.loginUser);
  const demoAddFriends = useSquadStore((s) => s.demoAddFriends);
  const demoAddRandomItems = useSquadStore((s) => s.demoAddRandomItems);
  const demoMarkNextFriendPaid = useSquadStore((s) => s.demoMarkNextFriendPaid);
  const demoMarkAllPaid = useSquadStore((s) => s.demoMarkAllPaid);
  const demoSetSpeed = useSquadStore((s) => s.demoSetSpeed);
  const demoLoadHostelGroup = useSquadStore((s) => s.demoLoadHostelGroup);
  const demoResetAll = useSquadStore((s) => s.demoResetAll);
  const advanceDelivery = useSquadStore((s) => s.advanceDelivery);
  const pushToast = useSquadStore((s) => s.pushToast);

  const rawCode = typeof params?.code === "string" ? params.code.toUpperCase() : "";
  const activeGroup =
    (rawCode ? groups[rawCode] : undefined) ?? Object.values(groups)[0];
  const targetCode = activeGroup?.code ?? "";

  const capList = capabilities?.capabilities ?? {
    searchRestaurants: "mock",
    getMenu: "mock",
    createOrder: "mock",
    getOrderStatus: "mock",
  };

  return (
    <div className="no-print fixed bottom-3 right-3 z-[60] sm:bottom-5 sm:right-5">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Demo Controls"
          className="flex h-9 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-full border border-[#EADFD3] bg-[#1F1F1F]/90 px-3 sm:px-3.5 text-[11px] sm:text-[12px] font-extrabold text-white shadow-xl hover:bg-[#333] cursor-pointer"
        >
          <Wrench className="h-3.5 w-3.5 text-[#FC8019]" />
          <span>Demo controls</span>
        </button>
      ) : (
        <div
          role="region"
          aria-label="Demo controls panel"
          className="w-[310px] rounded-[20px] border border-[#EADFD3] bg-white p-4 shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#FC8019]" />
              <span className="text-[13px] font-extrabold text-[#1F1F1F]">
                Demo controls (dev)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Demo controls"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF1E4] text-[#1F1F1F] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeGroup ? (
            <div className="mb-3 rounded-[12px] bg-[#FFF1E4] px-3 py-2 text-[11px]">
              <p className="font-extrabold text-[#1F1F1F]">
                Group: {activeGroup.name} ({activeGroup.code})
              </p>
              <p className="text-[#6B6B6B]">
                State: <strong>{activeGroup.status}</strong> • Members:{" "}
                {activeGroup.members.length} • Items:{" "}
                {activeGroup.items.reduce((s, i) => s + i.qty, 0)}
              </p>
            </div>
          ) : null}

          <div className="space-y-2">
            {/* Switch active tab user for testing */}
            <div>
              <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-[#6B6B6B]">
                Active tab identity
              </p>
              <div className="grid grid-cols-4 gap-1">
                {SEED_USERS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      loginUser(u);
                      pushToast(`Switched tab to ${u.name}`, "info");
                    }}
                    className={`min-h-[32px] rounded-[8px] border text-[11px] font-bold cursor-pointer ${
                      user?.id === u.id
                        ? "border-[#FC8019] bg-[#FC8019] text-white"
                        : "border-[#EADFD3] bg-white text-[#1F1F1F] hover:bg-[#FFF1E4]"
                    }`}
                  >
                    {u.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 pt-1">
              <button
                type="button"
                disabled={!targetCode}
                onClick={async () => {
                  const n = await demoAddFriends(targetCode);
                  pushToast(
                    n > 0
                      ? `Added ${n} simulated friends to ${targetCode}`
                      : "All demo friends are already in the group",
                    "info",
                  );
                }}
                className="flex min-h-[38px] items-center gap-2 rounded-[10px] border border-[#EADFD3] bg-white px-3 text-[12px] font-semibold text-[#1F1F1F] hover:bg-[#FFF1E4] disabled:opacity-40 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#FC8019]" />
                <span>Add friends (Aman, Sneha, Priya)</span>
              </button>

              <button
                type="button"
                disabled={!targetCode}
                onClick={async () => {
                  const n = await demoAddRandomItems(targetCode);
                  pushToast(
                    n > 0
                      ? `Friends added items across ${n} picks`
                      : "Friends already added demo items (or group is closed)",
                    "info",
                  );
                }}
                className="flex min-h-[38px] items-center gap-2 rounded-[10px] border border-[#EADFD3] bg-white px-3 text-[12px] font-semibold text-[#1F1F1F] hover:bg-[#FFF1E4] disabled:opacity-40 cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#FC8019]" />
                <span>Make friends add items (multi-rest)</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!targetCode || activeGroup?.status !== "PAYING"}
                  onClick={async () => {
                    const ok = await demoMarkNextFriendPaid(targetCode);
                    if (ok) pushToast("Marked 1 friend paid", "success");
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1 rounded-[10px] border border-[#EADFD3] bg-white px-2 text-[11px] font-semibold text-[#1F1F1F] hover:bg-[#FFF1E4] disabled:opacity-40 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1E9E5A]" />
                  <span>1 friend pays</span>
                </button>
                <button
                  type="button"
                  disabled={!targetCode || activeGroup?.status !== "PAYING"}
                  onClick={async () => {
                    await demoMarkAllPaid(targetCode);
                    pushToast("Marked all pending friends paid", "success");
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1 rounded-[10px] border border-[#EADFD3] bg-white px-2 text-[11px] font-semibold text-[#1F1F1F] hover:bg-[#FFF1E4] disabled:opacity-40 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1E9E5A]" />
                  <span>All friends pay</span>
                </button>
              </div>

              {/* Delivery speed & jump */}
              <div className="flex items-center justify-between gap-1.5 rounded-[10px] border border-[#EADFD3] p-1.5">
                <div className="flex items-center gap-1">
                  {([1, 5, 20] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => demoSetSpeed(sp)}
                      className={`h-7 rounded-[7px] px-2 text-[11px] font-extrabold cursor-pointer ${
                        deliverySpeed === sp
                          ? "bg-[#FC8019] text-white"
                          : "bg-[#FFF1E4] text-[#E26A06]"
                      }`}
                    >
                      x{sp}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={
                    !targetCode ||
                    (activeGroup?.status !== "ORDERED" &&
                      activeGroup?.status !== "DELIVERING")
                  }
                  onClick={() => advanceDelivery(targetCode)}
                  className="flex h-7 items-center gap-1 rounded-[7px] bg-[#1F1F1F] px-2.5 text-[11px] font-bold text-white disabled:opacity-40 cursor-pointer"
                >
                  <FastForward className="h-3 w-3" />
                  <span>Next step</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) loginUser(SEED_USERS[0]);
                    const code = await demoLoadHostelGroup();
                    pushToast("Loaded Hostel A, late-night", "success");
                    router.push(`/g/${code}`);
                  }}
                  className="flex min-h-[36px] items-center justify-center gap-1 rounded-[10px] bg-[#FFF1E4] px-2 text-[11px] font-bold text-[#E26A06] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Load demo group</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await demoResetAll();
                    pushToast("Demo data reset", "info");
                  }}
                  className="flex min-h-[36px] items-center justify-center gap-1 rounded-[10px] border border-[#EADFD3] bg-white px-2 text-[11px] font-bold text-[#D6361F] hover:bg-[#D6361F]/5 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset data</span>
                </button>
              </div>
            </div>

            {/* Swiggy MCP vs Mock badge */}
            <div className="mt-2 rounded-[10px] border border-[#EADFD3] bg-[#FFFDFB] p-2.5 text-[10px]">
              <p className="font-extrabold uppercase tracking-wide text-[#6B6B6B] mb-1">
                Swiggy Provider Status
              </p>
              <div className="grid grid-cols-2 gap-1">
                {(Object.entries(capList) as Array<[string, "mock" | "mcp"]>).map(
                  ([fn, mode]) => (
                    <div key={fn} className="flex items-center justify-between gap-1">
                      <span className="truncate text-[#1F1F1F]">{fn.replace("Restaurants", "")}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-extrabold uppercase ${
                          mode === "mcp"
                            ? "bg-[#1E9E5A]/15 text-[#1E9E5A]"
                            : "bg-[#FFF1E4] text-[#E26A06]"
                        }`}
                      >
                        {mode}
                      </span>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
