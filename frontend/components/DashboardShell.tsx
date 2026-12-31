"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "../lib/supabase";
import AIChatWidgetLoader from "./AIChatWidgetLoader";
import Icon from "./Icon";
import SettingsMenu from "./SettingsMenu";

const navItems = [
  { icon: "home" as const, en: "Home", hi: "होम", path: "/" },
  { icon: "book" as const, en: "Learn", hi: "सीखें", path: "/learn" },
  { icon: "worksheet" as const, en: "Homework", hi: "गृहकार्य", path: "/homework" },
  {
    icon: "sparkles" as const,
    en: "AI Teaching Assistant",
    hi: "AI शिक्षण सहायक",
    path: "/ai-assistant",
  },
  {
    icon: "video" as const,
    en: "Teacher Shorts",
    hi: "शिक्षक शॉर्ट्स",
    path: "/teacher-shorts",
  },
  {
  icon: "users" as const,
  en: "Teacher Community",
  hi: "शिक्षक समुदाय",
  path: "/teacher-community",
},
  { icon: "bulb" as const, en: "Innovation Lab", hi: "इनोवेशन लैब", path: "/innovation-lab" },
  {
    icon: "growth" as const,
    en: "My Growth",
    hi: "मेरी प्रगति",
    path: "/my-growth",
  },
];

type ShellProps = {
  language: "en" | "hi";
  // The floating AI chat widget; pages with their own chat turn it off.
  showChatWidget?: boolean;
  title: string;
  activePath: string;
  // Return false to stay on the page, for example when there is unsaved work.
  onBeforeLeave?: () => boolean;
  children: ReactNode;
};

export default function DashboardShell({
  language,
  showChatWidget = true,
  title,
  activePath,
  onBeforeLeave,
  children,
}: ShellProps) {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const hi = language === "hi";
  const mobileNav = useRef<HTMLElement>(null);

  // Keep the current page's tab in view in the sideways-scrolling mobile menu.
  useEffect(() => {
    const nav = mobileNav.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !tab) return;

    const offset = tab.getBoundingClientRect().left - nav.getBoundingClientRect().left;
    nav.scrollLeft += offset - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [activePath, language]);

  useEffect(() => {
    let active = true;

    async function loadName() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;

      const user = data.session.user;

      const { data: profile } = await supabase
        .from("teacher_profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (active) {
        setName(profile?.full_name || user.email || "Teacher");
      }
    }

    loadName();

    return () => {
      active = false;
    };
  }, []);

  function navigate(path: string) {
    if (path !== activePath && onBeforeLeave && !onBeforeLeave()) return;
    router.push(path);
  }

  async function handleLogout() {
    if (onBeforeLeave && !onBeforeLeave()) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/login");
  }

  return (
    <main className="font-sans min-h-screen bg-[#F4FAFB] text-[#081849]">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}

        <aside className="hidden lg:flex w-64 bg-white border-r border-[#D3E6EA] flex-col fixed inset-y-0 left-0 z-20">
          <div className="px-6 py-5 border-b border-[#D3E6EA]">
            <Image
              src="/peepul-logo.png"
              alt="Peepul"
              width={418}
              height={122}
              priority
              className="h-10 w-auto"
            />
            <p className="font-bold text-base text-[#081849] mt-3">
              {hi ? "ज्ञानवृक्ष" : "Gyaan Vriksh"}
            </p>
            <p className="text-xs text-[#51607F]">
              {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
            </p>
          </div>

          <div className="px-3 py-5 flex-1 overflow-y-auto">
            <p className="text-xs uppercase tracking-wider text-[#081849] font-semibold px-3 mb-3">
              {hi ? "मुख्य मेनू" : "MAIN MENU"}
            </p>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = item.path === activePath;
                
                return (
                  <button
  key={item.en}
  type="button"
  disabled={!item.path}
  onClick={() => item.path && navigate(item.path)}
  onMouseEnter={() => item.path && router.prefetch(item.path)}
  onFocus={() => item.path && router.prefetch(item.path)}
  className={`w-full text-left flex items-center gap-2 px-2.5 py-3 rounded-xl text-[13px] text-[#081849] transition-colors ${
    isActive
      ? "bg-[#CFF1F5] border-l-4 border-[#262671] font-semibold"
      : item.path
        ? "hover:bg-[#CFF1F5]"
        : "cursor-default"
  }`}
>
                    <Icon
                      name={item.icon}
                      className="w-5 h-5 shrink-0 text-[#0A7FA6]"
                    />
                    <span className="flex-1">{hi ? item.hi : item.en}</span>
                    {!item.path && (
                      <span className="text-[10px] font-semibold rounded-full bg-[#EAF4F6] text-[#0A7FA6] px-1.5 py-0.5">
                        {hi ? "जल्द" : "Soon"}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {name && (
            <div className="p-4 border-t border-[#D3E6EA]">
              <div className="flex items-center gap-3 rounded-xl border border-[#D3E6EA] bg-[#F4FAFB] p-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#262671] to-[#25A4B5] text-white flex items-center justify-center font-bold">
                  {name.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p
                    className="text-sm font-semibold truncate text-[#081849]"
                    title={name}
                  >
                    {name}
                  </p>
                  <p className="text-xs text-[#51607F]">
                    {hi ? "शिक्षक खाता" : "Teacher account"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title={hi ? "लॉगआउट" : "Logout"}
                  aria-label={hi ? "लॉगआउट" : "Logout"}
                  className="shrink-0 rounded-lg p-2 text-[#0A7FA6] hover:bg-[#CFF1F5] transition-colors"
                >
                  <Icon name="logout" />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* MAIN CONTENT */}

        <div className="flex-1 lg:ml-64 min-w-0">
          <header className="bg-white border-b border-[#D3E6EA] sticky top-0 z-10">
            <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">
              <div>
                <Image
                  src="/peepul-logo.png"
                  alt="Peepul"
                  width={418}
                  height={122}
                  priority
                  className="h-7 w-auto lg:hidden"
                />
                <h2 className="font-semibold text-lg text-[#081849]">
                  {title}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <SettingsMenu onNavigate={navigate} />

                {/* Mobile Logout */}
                {name && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="lg:hidden text-sm text-[#081849] hover:bg-[#CFF1F5] rounded-lg px-3 py-2"
                  >
                    {hi ? "लॉगआउट" : "Logout"}
                  </button>
                )}
              </div>
            </div>

            {/* Mobile navigation */}
            <nav ref={mobileNav} className="lg:hidden flex gap-2 overflow-x-auto px-5 pb-3">
              {navItems
                .filter((item) => item.path)
                .map((item) => (
                  <button
  key={item.en}
  type="button"
  aria-current={item.path === activePath ? "page" : undefined}
  onClick={() => navigate(item.path!)}
  onMouseEnter={() => router.prefetch(item.path!)}
  onFocus={() => router.prefetch(item.path!)}
  className={`shrink-0 rounded-lg px-3 py-2 text-sm text-[#081849] border border-[#D3E6EA] ${
    item.path === activePath
      ? "bg-[#CFF1F5] font-semibold"
      : "bg-white"
  }`}
>
                    {hi ? item.hi : item.en}
                  </button>
                ))}
            </nav>
          </header>

          <div className="p-5 md:p-8 pb-24 max-w-7xl mx-auto">
            {children}

            <footer className="text-center text-xs text-[#081849] mt-9 pb-5">
              © Gyaan Vriksh | Learn. Apply. Explore. Grow.
            </footer>
          </div>
        </div>
        {showChatWidget && (
  <AIChatWidgetLoader language={language} />
)}
      </div>
    </main>
  );
}