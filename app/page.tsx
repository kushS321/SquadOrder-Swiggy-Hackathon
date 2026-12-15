"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { PhoneShell } from "@/components/domain/PhoneShell";
import { CardSkeleton } from "@/components/ui/Skeleton";

export default function IndexPage() {
  const router = useRouter();
  const hydrated = useSquadStore((s) => s.hydrated);
  const user = useSquadStore((s) => s.user);

  useEffect(() => {
    if (!hydrated) return;
    router.replace(user ? "/home" : "/login");
  }, [hydrated, user, router]);

  return (
    <PhoneShell showTopBar={false}>
      <div className="p-[22px] space-y-4 pt-12">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </PhoneShell>
  );
}
