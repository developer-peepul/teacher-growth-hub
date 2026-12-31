"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { setLanguage, setTheme, useTheme } from "../lib/preferences";

// The admin area has its own header and menu, separate from the teacher site.
const tabs = [
  { path: "/admin", en: "Teacher progress", hi: "शिक्षक प्रगति" },
  { path: "/admin/homework", en: "Homework analysis", hi: "गृहकार्य विश्लेषण" },
  { path: "/admin/modules", en: "Modules & homework upload", hi: "मॉड्यूल और गृहकार्य अपलोड" },
];

export default function AdminShell({
  language,
  activePath,
  children,
}: {
  language: "en" | "hi";
  activePath: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const theme = useTheme();
  const hi = language === "hi";
  const button = "rounded-lg border border-[#D3E6EA] bg-white px-3 py-2 text-sm hover:bg-[#CFF1F5]";

  return (
    <main className="font-sans min-h-screen bg-[#F4FAFB] text-[#081849]">
      <header className="bg-white border-b border-[#D3E6EA]">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image src="/peepul-logo.png" alt="Peepul" width={418} height={122} className="h-9 w-auto" />
            <p className="font-bold">{hi ? "ज्ञानवृक्ष एडमिन" : "Gyaan Vriksh Admin"}</p>
          </div>
          <div className="flex gap-2">
            <button className={button} onClick={() => setLanguage(hi ? "en" : "hi")}>
              {hi ? "English" : "हिंदी"}
            </button>
            <button className={button} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? (hi ? "लाइट" : "Light") : hi ? "डार्क" : "Dark"}
            </button>
            <button
              className={button}
              onClick={async () => {
                await supabase.auth.signOut();
                router.replace("/admin/login");
              }}
            >
              {hi ? "लॉगआउट" : "Logout"}
            </button>
          </div>
        </div>
        <nav className="max-w-6xl mx-auto px-5 flex gap-2 overflow-x-auto">
          {tabs.map((tab) => (
            <Link
              key={tab.path}
              href={tab.path}
              aria-current={tab.path === activePath ? "page" : undefined}
              className={`shrink-0 px-4 py-3 text-sm border-b-2 ${
                tab.path === activePath ? "border-[#262671] font-semibold" : "border-transparent text-[#51607F]"
              }`}
            >
              {hi ? tab.hi : tab.en}
            </Link>
          ))}
        </nav>
      </header>
      <div className="max-w-6xl mx-auto p-5 md:p-8">{children}</div>
    </main>
  );
}
