"use client";

import { Home, Receipt, User as UserIcon, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/squads", label: "Squads", icon: Users },
  { href: "/orders", label: "Orders", icon: Receipt },
  { href: "/profile", label: "Profile", icon: UserIcon },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="no-print sticky bottom-0 z-30 mt-auto border-t border-[#EADFD3] bg-white/95 backdrop-blur-md px-3 py-1.5"
    >
      <ul className="grid grid-cols-4 gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[12px] text-[11px] font-semibold transition-colors ${
                  active
                    ? "text-[#FC8019] bg-[#FFF1E4]/70"
                    : "text-[#6B6B6B] hover:text-[#1F1F1F]"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
