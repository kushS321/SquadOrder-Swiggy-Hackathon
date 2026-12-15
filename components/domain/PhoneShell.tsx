"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { BottomNav } from "@/components/ui/BottomNav";
import { BrandLogo } from "@/components/ui/BrandLogo";

interface PhoneShellProps {
  children: ReactNode;
  showBottomNav?: boolean;
  showTopBar?: boolean;
  headerTitle?: string;
  headerRight?: ReactNode;
  backHref?: string;
}

export function PhoneShell({
  children,
  showBottomNav = false,
  showTopBar = true,
  headerTitle,
  headerRight,
  backHref,
}: PhoneShellProps) {
  const unreadCount = useSquadStore(
    (s) => s.notifications.filter((n) => !n.read).length,
  );
  const user = useSquadStore((s) => s.user);

  return (
    <div className="min-h-screen w-full bg-[#FFF1E4] sm:py-6 flex justify-center">
      <div className="print-container relative flex min-h-screen sm:min-h-[844px] w-full max-w-[430px] flex-col bg-white sm:rounded-[28px] sm:border sm:border-[#EADFD3] sm:shadow-[0_18px_50px_rgba(31,31,31,0.08)] overflow-x-clip">
        {showTopBar ? (
          <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#EADFD3]/80 bg-white/95 backdrop-blur-md px-[22px] py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {backHref ? (
                <Link
                  href={backHref}
                  aria-label="Go back"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#EADFD3] bg-white text-[18px] font-bold text-[#1F1F1F] hover:bg-[#FFF1E4]"
                >
                  ←
                </Link>
              ) : (
                <Link href={user ? "/home" : "/login"} className="flex items-center gap-2">
                  <BrandLogo size="sm" />
                </Link>
              )}
              <div className="min-w-0">
                <p className="truncate text-[15px] font-extrabold text-[#1F1F1F]">
                  {headerTitle ?? "SquadOrder"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerRight}
              {user ? (
                <Link
                  href="/notifications"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#EADFD3] bg-white text-[#1F1F1F] hover:bg-[#FFF1E4]"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 ? (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FC8019] px-1 text-[10px] font-extrabold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
              ) : null}
            </div>
          </header>
        ) : null}

        <main className="flex-1 flex flex-col">{children}</main>

        <footer className="no-print px-[22px] py-3 text-center text-[11px] text-[#6B6B6B] border-t border-[#EADFD3]/50 bg-[#FFFDFB]">
          Prototype built for Swiggy Food for Thought 2.0
        </footer>

        {showBottomNav ? <BottomNav /> : null}
      </div>
    </div>
  );
}
