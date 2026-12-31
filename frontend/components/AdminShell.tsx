"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { setLanguage, setTheme, useTheme } from "../lib/preferences";
import { secondaryButton } from "../lib/adminUi";
import Icon, { type IconName } from "./Icon";

// The admin area has its own header and menu, separate from the teacher site.
const tabs: { path: string; en: string; hi: string; icon: IconName }[] = [
  { path: "/admin", en: "Teacher progress", hi: "शिक्षक प्रगति", icon: "growth" },
  { path: "/admin/homework", en: "Homework analysis", hi: "गृहकार्य विश्लेषण", icon: "worksheet" },
  { path: "/admin/modules", en: "Modules & uploads", hi: "मॉड्यूल और अपलोड", icon: "folder-plus" },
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

  return (
    <main className="font-sans min-h-screen bg-[#F4FAFB] text-[#081849] lg:pl-64">
      <aside className="bg-white border-b border-[#D3E6EA] lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-b-0 lg:border-r lg:flex lg:flex-col">
        <div className="px-5 py-4 lg:py-6 lg:border-b border-[#D3E6EA]">
          <Image src="/peepul-logo.png" alt="Peepul" width={418} height={122} priority className="h-9 w-auto" />
          <p className="mt-2 text-sm font-bold">{hi ? "ज्ञानवृक्ष" : "Gyaan Vriksh"}</p>
          <p className="text-xs text-[#51607F]">{hi ? "एडमिन कंसोल" : "Admin console"}</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:py-4">
          {tabs.map((tab) => (
            <Link
              key={tab.path}
              href={tab.path}
              aria-current={tab.path === activePath ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                tab.path === activePath
                  ? "bg-[#EDEDF8] text-[#262671] font-semibold"
                  : "text-[#51607F] hover:bg-[#F0F8FA]"
              }`}
            >
              <Icon name={tab.icon} />
              {hi ? tab.hi : tab.en}
            </Link>
          ))}
        </nav>
      </aside>

      <header className="flex flex-wrap justify-end gap-2 bg-white border-b border-[#D3E6EA] px-5 py-3 lg:sticky lg:top-0 lg:z-10">
        <button className={secondaryButton} onClick={() => setLanguage(hi ? "en" : "hi")}>
          {hi ? "English" : "हिंदी"}
        </button>
        <button className={secondaryButton} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? (hi ? "लाइट" : "Light") : hi ? "डार्क" : "Dark"}
        </button>
        <button
          className={secondaryButton}
          onClick={async () => {
            await supabase.auth.signOut();
            router.replace("/admin/login");
          }}
        >
          <Icon name="logout" className="w-4 h-4" />
          {hi ? "लॉगआउट" : "Logout"}
        </button>
      </header>
      <div className="max-w-6xl mx-auto p-5 md:p-8">{children}</div>
    </main>
  );
}
