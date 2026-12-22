"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import {
  setLanguage,
  setTheme,
  useLanguage,
  useTheme,
} from "../lib/preferences";

// The settings button at the top right of every page.
export default function SettingsMenu({
  onNavigate,
}: {
  onNavigate: (path: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const language = useLanguage();
  const theme = useTheme();
  const hi = language === "hi";
  const label = hi ? "सेटिंग्स" : "Settings";

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    // Also closes the menu if Next.js hides the page while it is open.
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      setOpen(false);
    };
  }, [open]);

  const choice = (selected: boolean) =>
    `flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${
      selected
        ? "bg-[#262671] border-[#262671] text-white"
        : "bg-white border-[#B9DCE3] text-[#51607F] hover:bg-[#F0F7F9]"
    }`;

  const link =
    "w-full text-left rounded-lg px-2 py-2 text-sm text-[#081849] hover:bg-[#CFF1F5]";

  function go(path: string) {
    setOpen(false);
    onNavigate(path);
  }

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 border border-[#B9DCE3] rounded-lg px-3 py-2 text-sm bg-[#CFF1F5] text-[#081849] hover:bg-[#A8E6EE]"
      >
        <Icon name="settings" className="w-4 h-4" />
        {label}
      </button>

      {open && (
        <div
          role="group"
          aria-label={label}
          className="absolute right-0 top-full mt-2 w-64 space-y-4 rounded-xl border border-[#D3E6EA] bg-white p-4 shadow-xl z-30"
        >
          <div>
            <p className="text-xs font-semibold text-[#51607F] mb-2">
              {hi ? "भाषा" : "Language"}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={!hi}
                onClick={() => setLanguage("en")}
                className={choice(!hi)}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={hi}
                onClick={() => setLanguage("hi")}
                className={choice(hi)}
              >
                हिन्दी
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#51607F] mb-2">
              {hi ? "थीम" : "Theme"}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={theme === "light"}
                onClick={() => setTheme("light")}
                className={choice(theme === "light")}
              >
                {hi ? "लाइट" : "Light"}
              </button>
              <button
                type="button"
                aria-pressed={theme === "dark"}
                onClick={() => setTheme("dark")}
                className={choice(theme === "dark")}
              >
                {hi ? "डार्क" : "Dark"}
              </button>
            </div>
          </div>

          <div className="border-t border-[#D3E6EA] pt-2">
            <button
              type="button"
              onClick={() => go("/profile-setup?edit=1")}
              className={link}
            >
              {hi ? "प्रोफ़ाइल संपादित करें" : "Edit profile"}
            </button>
            <button type="button" onClick={() => go("/settings")} className={link}>
              {hi ? "पासवर्ड बदलें" : "Change password"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
