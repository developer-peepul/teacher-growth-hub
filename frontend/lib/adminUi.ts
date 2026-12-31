// Shared styles, so every admin screen looks the same.
export const card = "bg-white border border-[#D3E6EA] rounded-xl shadow-sm";
export const input =
  "w-full h-11 px-3 rounded-lg border border-[#D3E6EA] bg-white text-sm font-normal focus:outline-none focus:border-[#0A7FA6] focus:ring-2 focus:ring-[#25A4B5]/30";
export const primaryButton =
  "h-10 px-5 rounded-lg bg-[#262671] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed";
export const secondaryButton =
  "inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#D3E6EA] bg-white text-sm font-medium hover:border-[#0A7FA6] disabled:opacity-50";
export const dangerButton =
  "shrink-0 h-8 px-3 rounded-lg text-red-600 text-sm font-semibold hover:bg-red-50 disabled:opacity-50";
export const label = "flex flex-col gap-1.5 text-xs font-semibold text-[#51607F]";

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase() || "?";
