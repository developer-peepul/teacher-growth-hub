
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

const AIChatWidget = dynamic(
  () => import("./AIChatWidget"),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function AIChatWidgetLoader({
  language,
}: {
  language: "en" | "hi";
}) {
  const [isLoaded, setIsLoaded] = useState(false);

  const hi = language === "hi";

  if (isLoaded) {
    return (
      <AIChatWidget
        language={language}
        openTrigger={1}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsLoaded(true)}
      aria-label={hi ? "AI सहायक खोलें" : "Open AI Assistant"}
      className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-[#262671] to-[#0A7FA6] text-white shadow-xl flex items-center justify-center hover:scale-105 transition-transform"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-7 h-7"
        aria-hidden="true"
      >
        <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" />
      </svg>
    </button>
  );
}
