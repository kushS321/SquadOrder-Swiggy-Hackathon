"use client";

import {
  Calendar,
  Check,
  Copy,
  MapPin,
  Moon,
  Share2,
  ShoppingBag,
  UserPlus,
  Utensils,
} from "lucide-react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { buildShareUrl } from "@/lib/domain/inviteLink";
import { formatRs } from "@/lib/domain/money";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { StatusTag } from "@/components/ui/StatusTag";
import { TimerPill } from "@/components/ui/TimerPill";
import { GroupRouteGuard } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

function LobbyInner() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();

  const user = useSquadStore((s) => s.user);
  const closeGroupCart = useSquadStore((s) => s.closeGroupCart);
  const checkExpiry = useSquadStore((s) => s.checkExpiry);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [closeError, setCloseError] = useState("");

  return (
    <GroupRouteGuard code={code} page="lobby">
      {(group) => {
        const isOrganizer = user?.id === group.organizerId;
        const totalItems = group.items.reduce((sum, it) => sum + it.qty, 0);
        const totalSubtotal = group.items.reduce(
          (sum, it) => sum + it.pricePaise * it.qty,
          0,
        );
        const shareUrl =
          typeof window !== "undefined"
            ? buildShareUrl(group, window.location.origin)
            : buildShareUrl(group);

        if (group.status === "EXPIRED" || group.status === "CANCELLED") {
          return (
            <PhoneShell headerTitle={group.name} backHref="/home">
              <div className="px-[22px] py-10 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D6361F]/10 text-[30px]">
                  ⏳
                </div>
                <h1 className="text-[22px] font-extrabold text-[#1F1F1F]">
                  {group.status === "EXPIRED"
                    ? "This group order expired"
                    : "This group order was cancelled"}
                </h1>
                <p className="text-[14px] text-[#6B6B6B]">
                  No charges were made. Start a fresh group order to eat with
                  your squad.
                </p>
                <Button onClick={() => router.push("/create")}>
                  Start a new group order
                </Button>
              </div>
            </PhoneShell>
          );
        }

        return (
          <PhoneShell
            headerTitle={group.name}
            backHref="/home"
            headerRight={
              <TimerPill
                deadlineAt={group.deadlineAt}
                onExpire={() => void checkExpiry(group.code)}
              />
            }
          >
            <div className="px-[22px] py-5 space-y-5 pb-28">
              {/* Group summary card */}
              <div className="rounded-[20px] border border-[#EADFD3] bg-[#FFF1E4]/65 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#E26A06]">
                      Code: {group.code}
                    </p>
                    <h1 className="text-[22px] font-extrabold text-[#1F1F1F]">
                      {group.name}
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInviteOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] bg-white border border-[#EADFD3] px-3 text-[12px] font-extrabold text-[#1F1F1F] hover:border-[#FC8019] cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-[#FC8019]" />
                    Invite
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#1F1F1F]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 border border-[#EADFD3]">
                    <MapPin className="h-3.5 w-3.5 text-[#FC8019]" />
                    {group.dropPoint}
                  </span>
                  {group.lateNightMode ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#2F6FDE]/10 px-3 py-1 text-[#2F6FDE]">
                      <Moon className="h-3.5 w-3.5" />
                      Late-night
                    </span>
                  ) : null}
                  {group.eventConfig.enabled ? (
                    <Link
                      href={`/g/${group.code}/event`}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FC8019]/15 px-3 py-1 text-[#E26A06] hover:underline"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Event summary
                    </Link>
                  ) : null}
                </div>
              </div>

              {/* Members list */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-extrabold text-[#1F1F1F]">
                    Squad ({group.members.length})
                  </h2>
                  <span className="text-[12px] font-semibold text-[#1E9E5A]">
                    {group.members.length >= 3
                      ? "10% group discount unlocked!"
                      : `Add ${3 - group.members.length} more for 10% off`}
                  </span>
                </div>

                <div className="space-y-2">
                  {group.members.map((m) => {
                    const memberItems = group.items.filter(
                      (i) => i.memberId === m.userId && i.qty > 0,
                    );
                    const count = memberItems.reduce((s, i) => s + i.qty, 0);
                    const statusLabel =
                      count > 0
                        ? `Added ${count} ${count === 1 ? "item" : "items"}`
                        : m.status === "choosing"
                          ? "Choosing food"
                          : "Joined";
                    const tone =
                      count > 0
                        ? "green"
                        : m.status === "choosing"
                          ? "orange"
                          : "muted";

                    return (
                      <div
                        key={m.userId}
                        className="flex items-center justify-between gap-3 rounded-[16px] border border-[#EADFD3] bg-white px-3.5 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            name={m.name}
                            color={m.avatarColor}
                            size="sm"
                            popIn
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-extrabold text-[#1F1F1F]">
                              {m.name}
                              {m.userId === user?.id ? " (You)" : ""}
                            </p>
                            <p className="text-[11px] text-[#6B6B6B]">
                              {m.role === "organizer" ? "Organizer" : "Member"}
                            </p>
                          </div>
                        </div>
                        <StatusTag label={statusLabel} tone={tone} />
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Quick actions */}
              <div className="space-y-2.5">
                <Button
                  size="big"
                  onClick={() => router.push(`/g/${group.code}/browse`)}
                >
                  <span className="inline-flex items-center gap-2">
                    <Utensils className="h-5 w-5" />
                    Browse restaurants
                  </span>
                </Button>

                {totalItems > 0 ? (
                  <Button
                    variant="ghost"
                    onClick={() => router.push(`/g/${group.code}/cart`)}
                  >
                    <span className="inline-flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4 text-[#FC8019]" />
                      View shared cart ({totalItems} items •{" "}
                      {formatRs(totalSubtotal)})
                    </span>
                  </Button>
                ) : null}

                {closeError ? (
                  <div
                    role="alert"
                    className="rounded-[14px] border border-[#D6361F]/30 bg-[#D6361F]/8 p-3.5 text-[13px] font-semibold text-[#D6361F]"
                  >
                    {closeError}
                  </div>
                ) : null}

                {isOrganizer ? (
                  <Button
                    variant="subtle"
                    disabled={totalItems === 0}
                    onClick={async () => {
                      const res = await closeGroupCart(group.code);
                      if (!res.ok) {
                        setCloseError(res.error ?? "Could not close cart");
                        return;
                      }
                      setCloseError("");
                      router.push(`/g/${group.code}/split`);
                    }}
                  >
                    Close cart & compute split
                  </Button>
                ) : (
                  <p className="text-center text-[12px] text-[#6B6B6B]">
                    Waiting for the organizer to close the cart when everyone
                    has added food.
                  </p>
                )}
              </div>
            </div>

            <BottomSheet
              open={inviteOpen}
              onClose={() => setInviteOpen(false)}
              title="Invite friends"
            >
              <div className="space-y-4 text-center">
                <div className="mx-auto inline-flex rounded-[20px] border border-[#EADFD3] bg-white p-4">
                  <QRCodeSVG value={shareUrl} size={156} fgColor="#1F1F1F" />
                </div>
                <p className="text-[13px] font-semibold text-[#6B6B6B]">
                  Group code:{" "}
                  <strong className="text-[#FC8019]">{group.code}</strong>
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(shareUrl);
                      setCopied(true);
                      pushToast("Invite link copied!", "success");
                      setTimeout(() => setCopied(false), 1600);
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {copied ? (
                        <Check className="h-4 w-4 text-[#1E9E5A]" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      {copied ? "Copied" : "Copy link"}
                    </span>
                  </Button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Join my SquadOrder "${group.name}" (drop: ${group.dropPoint}): ${shareUrl}`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-[52px] items-center justify-center gap-1.5 rounded-[14px] bg-[#1E9E5A] px-4 text-[14px] font-semibold text-white"
                  >
                    <Share2 className="h-4 w-4" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </BottomSheet>
          </PhoneShell>
        );
      }}
    </GroupRouteGuard>
  );
}

export default function GroupLobbyPage() {
  return (
    <Suspense fallback={null}>
      <LobbyInner />
    </Suspense>
  );
}
