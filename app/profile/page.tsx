"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AVATAR_COLORS, type AvatarColor } from "@/lib/domain/types";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { PhoneShell } from "@/components/domain/PhoneShell";

export default function ProfilePage() {
  const user = useSquadStore((s) => s.user);
  return <ProfileContent key={user?.id ?? "guest"} />;
}

function ProfileContent() {
  const router = useRouter();
  const hydrated = useSquadStore((s) => s.hydrated);
  const user = useSquadStore((s) => s.user);
  const repoMode = useSquadStore((s) => s.repoMode);
  const updateProfile = useSquadStore((s) => s.updateProfile);
  const logout = useSquadStore((s) => s.logout);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [nameDraft, setNameDraft] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <PhoneShell showBottomNav headerTitle="Profile">
        <div className="px-[22px] py-6">
          <CardSkeleton />
        </div>
      </PhoneShell>
    );
  }

  const nameInput = nameDraft ?? user.name;

  return (
    <PhoneShell showBottomNav headerTitle="Profile" backHref="/home">
      <div className="px-[22px] py-6 space-y-6">
        <div className="flex items-center gap-4 rounded-[20px] border border-[#EADFD3] bg-[#FFF1E4]/55 p-4">
          <Avatar name={user.name} color={user.avatarColor} size="lg" />
          <div>
            <h1 className="text-[20px] font-extrabold text-[#1F1F1F]">
              {user.name}
            </h1>
            <p className="text-[13px] text-[#6B6B6B]">
              {/^\d{10}$/.test(user.phone) ? `+91 ${user.phone}` : user.phone}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#E26A06]">
              Storage: {repoMode === "supabase" ? "Supabase Realtime" : "Local multi-tab sync"}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <TextField
            label="Display name"
            value={nameInput}
            onChange={(e) => setNameDraft(e.target.value)}
          />
          <Button
            variant="subtle"
            onClick={() => {
              const trimmed = nameInput.trim();
              if (trimmed.length < 2) {
                pushToast("Enter at least 2 characters", "error");
                return;
              }
              updateProfile({ name: trimmed });
              pushToast("Profile name updated", "success");
            }}
          >
            Save name
          </Button>
        </div>

        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-[#1F1F1F]">
            Avatar color
          </p>
          <div className="flex items-center gap-3">
            {AVATAR_COLORS.map((color: AvatarColor) => {
              const selected = user.avatarColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    updateProfile({ avatarColor: color });
                    pushToast("Avatar color updated", "success");
                  }}
                  aria-label={`Select color ${color}`}
                  style={{ backgroundColor: color }}
                  className={`h-11 w-11 rounded-full transition-transform cursor-pointer ${
                    selected
                      ? "ring-4 ring-[#1F1F1F]/25 scale-110"
                      : "opacity-80 hover:opacity-100"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="pt-2">
          <Button
            variant="ghost"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
          >
            <span className="inline-flex items-center gap-2 text-[#D6361F]">
              <LogOut className="h-4 w-4" />
              Log out
            </span>
          </Button>
        </div>
      </div>
    </PhoneShell>
  );
}
