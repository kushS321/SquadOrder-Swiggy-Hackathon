"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { groupStatusMeta, StatusTag } from "@/components/ui/StatusTag";
import { getCanonicalGroupPath } from "@/components/domain/GroupRouteGuard";
import { PhoneShell } from "@/components/domain/PhoneShell";

export default function OrdersPage() {
  const router = useRouter();
  const hydrated = useSquadStore((s) => s.hydrated);
  const user = useSquadStore((s) => s.user);
  const groups = useSquadStore((s) => s.groups);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login?next=/orders");
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <PhoneShell showBottomNav headerTitle="My orders">
        <div className="px-[22px] py-6">
          <CardSkeleton />
        </div>
      </PhoneShell>
    );
  }

  const allGroups = Object.values(groups).sort(
    (a, b) => b.createdAt - a.createdAt,
  );

  return (
    <PhoneShell showBottomNav headerTitle="Group orders" backHref="/home">
      <div className="px-[22px] py-6 space-y-4">
        <h1 className="text-[22px] font-extrabold text-[#1F1F1F]">
          All group orders
        </h1>

        {allGroups.length === 0 ? (
          <EmptyState
            emoji="📦"
            title="No orders yet"
            description="Create or join a group order to see active and past deliveries here."
            action={
              <Button onClick={() => router.push("/create")}>
                Create group order
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {allGroups.map((g) => {
              const meta = groupStatusMeta(g.status);
              const count = g.items.reduce((s, i) => s + i.qty, 0);
              return (
                <Link
                  key={g.code}
                  href={getCanonicalGroupPath(g, user.id)}
                  className="flex items-center justify-between gap-3 rounded-[20px] border border-[#EADFD3] bg-white p-4 hover:border-[#FC8019]/50 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-[15px] font-extrabold text-[#1F1F1F]">
                        {g.name}
                      </h2>
                      <StatusTag label={meta.label} tone={meta.tone} />
                    </div>
                    <p className="text-[12px] text-[#6B6B6B]">
                      Code: <strong>{g.code}</strong> • {g.dropPoint}
                    </p>
                    <p className="text-[12px] text-[#6B6B6B]">
                      {g.members.length} friends • {count}{" "}
                      {count === 1 ? "item" : "items"}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-[#6B6B6B]" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PhoneShell>
  );
}
