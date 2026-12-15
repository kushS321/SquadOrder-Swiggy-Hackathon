"use client";

import { Calendar, Check, Copy, Moon, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { buildShareUrl } from "@/lib/domain/inviteLink";
import { CreateGroupSchema } from "@/lib/domain/types";
import { useSquadStore } from "@/lib/store/useSquadStore";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PhoneShell } from "@/components/domain/PhoneShell";

const DEADLINE_OPTIONS = [10, 20, 30];

export default function CreateGroupPage() {
  const router = useRouter();
  const hydrated = useSquadStore((s) => s.hydrated);
  const user = useSquadStore((s) => s.user);
  const groups = useSquadStore((s) => s.groups);
  const customDropPoints = useSquadStore((s) => s.customDropPoints);
  const createGroup = useSquadStore((s) => s.createGroup);
  const addDropPoint = useSquadStore((s) => s.addDropPoint);
  const pushToast = useSquadStore((s) => s.pushToast);

  const [name, setName] = useState("Hostel A midnight cravings");
  const [dropPoint, setDropPoint] = useState("Hostel A gate");
  const [addingNewDrop, setAddingNewDrop] = useState(false);
  const [newDropText, setNewDropText] = useState("");

  const [deadlineMinutes, setDeadlineMinutes] = useState(20);
  const [customDeadline, setCustomDeadline] = useState(false);
  const [customMinInput, setCustomMinInput] = useState("45");

  const [lateNightMode, setLateNightMode] = useState(false);
  const [eventMode, setEventMode] = useState(false);
  const [headcount, setHeadcount] = useState("15");
  const [perHeadBudgetRs, setPerHeadBudgetRs] = useState("200");

  const [formError, setFormError] = useState("");
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace("/login?next=/create");
    }
  }, [hydrated, user, router]);

  const handleCreate = async () => {
    const resolvedDeadline = customDeadline
      ? Number.parseInt(customMinInput, 10) || 20
      : deadlineMinutes;

    const parsed = CreateGroupSchema.safeParse({
      name,
      dropPoint,
      deadlineMinutes: resolvedDeadline,
      lateNightMode,
      eventMode,
      headcount: eventMode ? Number.parseInt(headcount, 10) || 12 : undefined,
      perHeadBudgetRs: eventMode
        ? Number.parseInt(perHeadBudgetRs, 10) || 200
        : undefined,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check group details.");
      return;
    }
    setFormError("");
    const code = await createGroup(parsed.data);
    if (code) {
      setCreatedCode(code);
    }
  };

  const createdGroup = createdCode ? groups[createdCode] : undefined;
  const shareUrl =
    createdGroup && typeof window !== "undefined"
      ? buildShareUrl(createdGroup, window.location.origin)
      : createdGroup
        ? buildShareUrl(createdGroup)
        : createdCode
          ? `/join/${createdCode}`
          : "";

  const whatsappUrl = createdCode
    ? `https://wa.me/?text=${encodeURIComponent(
        `Join my SquadOrder "${name}"! Pick from any restaurant, pay only your share, delivered to ${dropPoint}: ${shareUrl}`,
      )}`
    : "#";

  return (
    <PhoneShell headerTitle="Create group order" backHref="/home">
      <div className="px-[22px] py-6 space-y-6">
        <TextField
          label="Group name"
          placeholder="e.g. Hostel A late-night snacks"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        {/* Drop Point selector + Add new */}
        <div className="space-y-2">
          <label
            htmlFor="drop-point-select"
            className="block text-[13px] font-semibold text-[#1F1F1F]"
          >
            One drop point for everyone
          </label>
          <select
            id="drop-point-select"
            value={addingNewDrop ? "__new__" : dropPoint}
            onChange={(e) => {
              if (e.target.value === "__new__") {
                setAddingNewDrop(true);
              } else {
                setAddingNewDrop(false);
                setDropPoint(e.target.value);
              }
            }}
            className="w-full min-h-[48px] rounded-[14px] border border-[#EADFD3] bg-white px-4 text-[16px] font-medium text-[#1F1F1F] focus:border-[#FC8019] outline-none"
          >
            {customDropPoints.map((dp) => (
              <option key={dp} value={dp}>
                {dp}
              </option>
            ))}
            <option value="__new__">+ Add new drop point...</option>
          </select>

          {addingNewDrop ? (
            <div className="flex gap-2 pt-1">
              <TextField
                placeholder="e.g. Architecture Block gate"
                value={newDropText}
                onChange={(e) => setNewDropText(e.target.value)}
              />
              <Button
                fullWidth={false}
                variant="subtle"
                onClick={async () => {
                  const trimmed = newDropText.trim();
                  if (!trimmed) return;
                  await addDropPoint(trimmed);
                  setDropPoint(trimmed);
                  setAddingNewDrop(false);
                  setNewDropText("");
                }}
              >
                Save
              </Button>
            </div>
          ) : null}
        </div>

        {/* Deadline chips */}
        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-[#1F1F1F]">
            Order closes in
          </p>
          <div className="grid grid-cols-4 gap-2">
            {DEADLINE_OPTIONS.map((mins) => {
              const active = !customDeadline && deadlineMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    setCustomDeadline(false);
                    setDeadlineMinutes(mins);
                  }}
                  className={`min-h-[44px] rounded-[12px] border text-[13px] font-extrabold cursor-pointer ${
                    active
                      ? "border-[#FC8019] bg-[#FC8019] text-white"
                      : "border-[#EADFD3] bg-white text-[#1F1F1F] hover:bg-[#FFF1E4]"
                  }`}
                >
                  {mins} min
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCustomDeadline(true)}
              className={`min-h-[44px] rounded-[12px] border text-[13px] font-extrabold cursor-pointer ${
                customDeadline
                  ? "border-[#FC8019] bg-[#FC8019] text-white"
                  : "border-[#EADFD3] bg-white text-[#1F1F1F] hover:bg-[#FFF1E4]"
              }`}
            >
              Custom
            </button>
          </div>
          {customDeadline ? (
            <TextField
              type="number"
              min={2}
              max={180}
              label="Custom minutes (2–180)"
              value={customMinInput}
              onChange={(e) => setCustomMinInput(e.target.value)}
            />
          ) : null}
        </div>

        {/* Modes */}
        <div className="space-y-3">
          <button
            type="button"
            role="switch"
            aria-checked={lateNightMode}
            onClick={() => setLateNightMode((v) => !v)}
            className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#2F6FDE]/10 text-[#2F6FDE]">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[14px] font-extrabold text-[#1F1F1F]">
                  Late-night mode
                </p>
                <p className="text-[12px] text-[#6B6B6B]">
                  Show only restaurants open after 11 PM
                </p>
              </div>
            </div>
            <span
              className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                lateNightMode ? "bg-[#FC8019]" : "bg-[#EADFD3]"
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  lateNightMode ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={eventMode}
            onClick={() => setEventMode((v) => !v)}
            className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-[#EADFD3] bg-white p-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#FFF1E4] text-[#E26A06]">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[14px] font-extrabold text-[#1F1F1F]">
                  Event mode (club bulk order)
                </p>
                <p className="text-[12px] text-[#6B6B6B]">
                  Add headcount & printable combined invoice
                </p>
              </div>
            </div>
            <span
              className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                eventMode ? "bg-[#FC8019]" : "bg-[#EADFD3]"
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  eventMode ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </span>
          </button>

          {eventMode ? (
            <div className="grid grid-cols-2 gap-3 rounded-[18px] border border-[#EADFD3] bg-[#FFF1E4]/50 p-4">
              <TextField
                type="number"
                label="Headcount"
                value={headcount}
                onChange={(e) => setHeadcount(e.target.value)}
              />
              <TextField
                type="number"
                label="Target / head (Rs.)"
                value={perHeadBudgetRs}
                onChange={(e) => setPerHeadBudgetRs(e.target.value)}
                helperText="Summary only"
              />
            </div>
          ) : null}
        </div>

        {formError ? (
          <p role="alert" className="text-[13px] font-semibold text-[#D6361F]">
            {formError}
          </p>
        ) : null}

        <Button size="big" onClick={handleCreate}>
          Create and get link
        </Button>
      </div>

      {/* Share link + QR Bottom Sheet */}
      <BottomSheet
        open={Boolean(createdCode)}
        onClose={() => {
          const target = createdCode;
          setCreatedCode(null);
          if (target) router.push(`/g/${target}`);
        }}
        title="Invite your squad"
      >
        {createdCode ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto inline-flex rounded-[20px] border border-[#EADFD3] bg-white p-4 shadow-sm">
              <QRCodeSVG value={shareUrl} size={156} fgColor="#1F1F1F" />
            </div>

            <div>
              <p className="text-[12px] font-semibold text-[#6B6B6B]">
                Group code
              </p>
              <p className="text-[24px] font-extrabold tracking-wider text-[#FC8019]">
                {createdCode}
              </p>
              <p className="mt-1 break-all rounded-[12px] bg-[#FFF1E4] px-3 py-2 text-[12px] font-semibold text-[#1F1F1F]">
                {shareUrl}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="ghost"
                onClick={async () => {
                  await navigator.clipboard?.writeText(shareUrl);
                  setCopied(true);
                  pushToast("Invite link copied!", "success");
                  setTimeout(() => setCopied(false), 1800);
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
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[52px] items-center justify-center gap-1.5 rounded-[14px] bg-[#1E9E5A] px-4 text-[14px] font-semibold text-white hover:bg-[#19874c]"
              >
                <Share2 className="h-4 w-4" />
                <span>WhatsApp</span>
              </a>
            </div>

            <Button
              size="big"
              onClick={() => {
                const target = createdCode;
                setCreatedCode(null);
                router.push(`/g/${target}`);
              }}
            >
              Enter group room
            </Button>
          </div>
        ) : null}
      </BottomSheet>
    </PhoneShell>
  );
}
