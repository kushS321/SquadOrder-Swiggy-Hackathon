"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { EmptyState } from "@/components/ui/EmptyState";
import { PhoneShell } from "@/components/domain/PhoneShell";

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

export default function NotificationsPage() {
  const notifications = useSquadStore((s) => s.notifications);
  const markAllRead = useSquadStore((s) => s.markAllRead);

  useEffect(() => {
    void markAllRead();
  }, [markAllRead]);

  return (
    <PhoneShell
      headerTitle="Notifications"
      backHref="/home"
      headerRight={
        <button
          type="button"
          onClick={() => markAllRead()}
          aria-label="Mark all read"
          className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#EADFD3] bg-white text-[#1E9E5A] hover:bg-[#FFF1E4] cursor-pointer"
        >
          <CheckCheck className="h-4 w-4" />
        </button>
      }
    >
      <div className="px-[22px] py-6 space-y-3">
        {notifications.length === 0 ? (
          <EmptyState
            emoji="🔔"
            title="All caught up"
            description="Group reminders, payment alerts, and gate arrival pings appear here."
          />
        ) : (
          notifications.map((n) => (
            <Link
              key={n.id}
              href={`/g/${n.groupCode}`}
              className="flex items-start gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-4 hover:border-[#FC8019]/50 transition-colors"
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ${
                  n.type === "arrival"
                    ? "bg-[#1E9E5A]/15 text-[#1E9E5A]"
                    : n.type === "payment" || n.type === "reminder"
                      ? "bg-[#FFF1E4] text-[#E26A06]"
                      : "bg-[#2F6FDE]/12 text-[#2F6FDE]"
                }`}
              >
                <Bell className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-extrabold text-[#1F1F1F]">
                    {n.title}
                  </h3>
                  <span className="shrink-0 text-[11px] font-semibold text-[#6B6B6B]">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-[#6B6B6B]">{n.body}</p>
              </div>
            </Link>
          ))
        )}
      </div>
    </PhoneShell>
  );
}
