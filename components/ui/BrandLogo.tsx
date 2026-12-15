export function BrandLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-[10px] text-[17px]"
      : size === "lg"
        ? "h-12 w-12 rounded-[14px] text-[24px]"
        : "h-10 w-10 rounded-[12px] text-[20px]";

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center bg-[#FC8019] font-extrabold text-white shadow-[0_4px_12px_rgba(252,128,25,0.28)] select-none ${dims}`}
      aria-label="SquadOrder logo"
    >
      S
    </div>
  );
}
