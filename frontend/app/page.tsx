// FILE: frontend/app/page.tsx

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

type TeacherProfile = {
  full_name: string | null;
  profile_completed: boolean;
};

export default function Home() {
  const router = useRouter();

  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const hi = language === "hi";

  useEffect(() => {
    let active = true;

    async function checkUser() {
      const { data, error } = await supabase.auth.getSession();

      if (error || !data.session) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("teacher_profiles")
        .select("full_name, profile_completed")
        .eq("id", data.session.user.id)
        .single();

      if (!active) return;

      if (profileError) {
        console.error("Profile loading error:", profileError.message);
      }

      setTeacher(
        profile || {
          full_name: data.session.user.email || "Teacher",
          profile_completed: false,
        }
      );

      setLoading(false);
    }

    checkUser();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT" || !session) {
          router.replace("/login");
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  const quickActions = [
    {
      icon: "lesson" as const,
      title: hi ? "पाठ योजना बनाएँ" : "Create Lesson Plan",
      description: hi
        ? "अपनी कक्षा के लिए पाठ योजना तैयार करें।"
        : "Prepare a lesson plan for your classroom.",
    },
    {
      icon: "worksheet" as const,
      title: hi ? "वर्कशीट बनाएँ" : "Create Worksheet",
      description: hi
        ? "विद्यार्थियों के अभ्यास के लिए वर्कशीट बनाएँ।"
        : "Generate practice worksheets for students.",
    },
    {
      icon: "chat" as const,
      title: hi ? "AI से पूछें" : "Ask AI Assistant",
      description: hi
        ? "शिक्षण से जुड़ी समस्याओं पर सहायता पाएँ।"
        : "Get help with your teaching challenges.",
    },
    {
      icon: "target" as const,
      title: hi ? "नई गतिविधियाँ खोजें" : "Explore Activities",
      description: hi
        ? "कक्षा के लिए रचनात्मक गतिविधियाँ खोजें।"
        : "Discover creative classroom activities.",
    },
  ];

  const journeySteps = [
    { en: "Learn", hi: "सीखें" },
    { en: "Apply", hi: "लागू करें" },
    { en: "Explore", hi: "खोजें" },
    { en: "Create", hi: "बनाएँ" },
    { en: "Reflect", hi: "चिंतन करें" },
    { en: "Grow", hi: "आगे बढ़ें" },
  ];

  if (loading) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F7F5FA] text-[#081849]">
        {hi ? "डैशबोर्ड लोड हो रहा है..." : "Loading your dashboard..."}
      </main>
    );
  }

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={() => setLanguage(hi ? "en" : "hi")}
      title={hi ? "आपका डैशबोर्ड" : "My Dashboard"}
      activePath="/"
    >
      {/* WELCOME BANNER */}

      <PageBanner
        eyebrow={hi ? "वापसी पर स्वागत है!" : "WELCOME BACK!"}
        title={teacher?.full_name || (hi ? "शिक्षक" : "Teacher")}
        text={
          hi
            ? "सीखें, प्रयोग करें, नए विचार बनाएँ और अपने शिक्षण में आगे बढ़ें। आपकी विकास यात्रा यहीं से शुरू होती है।"
            : "Learn, experiment, create new ideas and grow as a teacher. Your journey towards better teaching starts here."
        }
      />

      {/* PROFILE COMPLETION */}

      {!teacher?.profile_completed && (

        <section className="mt-6 bg-[#F3EDF5] border border-[#893172] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">

          <div>
            <h3 className="font-semibold text-[#5F3475]">
              {hi ? "अपनी प्रोफ़ाइल पूरी करें" : "Complete your teacher profile"}
            </h3>

            <p className="text-sm text-[#5B5876] mt-1">
              {hi
                ? "अपनी कक्षाओं, विषयों और रुचियों के बारे में बताएँ ताकि हम आपके लिए सीखने का अनुभव व्यक्तिगत बना सकें।"
                : "Tell us about your classes, subjects and interests so we can personalise your learning experience."}
            </p>
          </div>

          <button
            onClick={() => router.push("/profile-setup")}
            className="bg-[#893172] border border-[#893172] text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-[#5F3475] shrink-0"
          >
            {hi ? "प्रोफ़ाइल पूरी करें" : "Complete Profile"}
          </button>

        </section>

      )}

      {/* QUICK ACTIONS */}

      <section className="mt-9">

        <div className="mb-5">

          <h2 className="text-xl font-bold text-[#081849]">
            {hi ? "आप क्या करना चाहते हैं?" : "What would you like to do today?"}
          </h2>

          <p className="text-sm text-[#5B5876] mt-1">
            {hi
              ? "अपने शिक्षण के लिए उपयोगी टूल खोजें।"
              : "Quick access to tools that support your teaching."}
          </p>

        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">

          {quickActions.map((action) => (

            <div
              key={action.title}
              className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5"
            >

              <div className="flex justify-between items-start mb-4">
              <div className="w-11 h-11 rounded-xl bg-[#F3EDF5] text-[#5F3475] flex items-center justify-center">
                <Icon name={action.icon} />
              </div>
              <span className="text-[10px] font-semibold rounded-full bg-[#F3EDF5] text-[#5F3475] px-2 py-0.5">
                {hi ? "जल्द" : "Coming soon"}
              </span>
            </div>

              <h3 className="font-semibold text-sm mb-2 text-[#081849]">
                {action.title}
              </h3>

              <p className="text-xs text-[#5B5876] leading-relaxed">
                {action.description}
              </p>

            </div>

          ))}

        </div>

      </section>

      {/* LEARNING STATISTICS */}

      <section className="mt-9">

        <h2 className="text-xl font-bold mb-5 text-[#081849]">
          {hi ? "आपकी सीखने की प्रगति" : "Your Learning Progress"}
        </h2>

        <div className="grid sm:grid-cols-3 gap-4">

          <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#5B5876]">
              {hi ? "पूरे किए गए कोर्स" : "Courses Completed"}
            </p>

            <p className="text-3xl font-bold mt-3 text-[#081849]">0</p>

            <p className="text-xs text-[#5B5876] mt-2">
              {hi ? "आपकी यात्रा जल्द शुरू होगी" : "Your journey starts here"}
            </p>
          </div>

          <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#5B5876]">
              {hi ? "सीखने के घंटे" : "Learning Hours"}
            </p>

            <p className="text-3xl font-bold mt-3 text-[#081849]">0</p>

            <p className="text-xs text-[#5B5876] mt-2">
              {hi ? "सीखने में बिताया गया समय" : "Time spent learning"}
            </p>
          </div>

          <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#5B5876]">
              {hi ? "सीखने के लक्ष्य" : "Learning Goals"}
            </p>

            <p className="text-3xl font-bold mt-3 text-[#081849]">0</p>

            <p className="text-xs text-[#5B5876] mt-2">
              {hi ? "अपने लक्ष्य तय करें" : "Set your learning goals"}
            </p>
          </div>

        </div>

      </section>

      {/* RECOMMENDED LEARNING */}

      <section className="mt-9">

        <div className="mb-5">

          <h2 className="text-xl font-bold text-[#081849]">
            {hi ? "आपके लिए सुझाया गया" : "Recommended for You"}
          </h2>

          <p className="text-sm text-[#5B5876] mt-1">
            {hi
              ? "अपने शिक्षण कौशल को बेहतर बनाने के लिए खोजें।"
              : "Explore learning opportunities to improve your teaching."}
          </p>

        </div>

        <div className="grid md:grid-cols-3 gap-5">

          {/* CARD 1 */}

          <div className="bg-white rounded-xl border border-[#E4DFE8] overflow-hidden">

            <div className="h-28 bg-gradient-to-br from-[#ECDFD2] to-[#F3EDF5] text-[#5F3475] flex items-center justify-center">
              <Icon name="book" className="w-10 h-10" />
            </div>

            <div className="p-5">

              <span className="text-xs font-semibold text-[#081849] bg-[#ECDFD2] border border-[#E4DFE8] px-2 py-1 rounded">
                {hi ? "शिक्षणशास्त्र" : "PEDAGOGY"}
              </span>

              <h3 className="font-semibold mt-3 text-[#081849]">
                {hi ? "प्रभावी शिक्षण विधियाँ" : "Effective Teaching Methods"}
              </h3>

              <p className="text-xs text-[#5B5876] mt-2">
                {hi
                  ? "बेहतर कक्षा शिक्षण के तरीके जानें।"
                  : "Discover practical ways to improve classroom teaching."}
              </p>

              <div className="mt-4 bg-[#E9E5ED] h-1.5 rounded-full">
                <div className="bg-[#213885] h-1.5 rounded-full w-0" />
              </div>

              <p className="text-xs text-[#5B5876] mt-2">
                {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
              </p>

            </div>
          </div>

          {/* CARD 2 */}

          <div className="bg-white rounded-xl border border-[#E4DFE8] overflow-hidden">

            <div className="h-28 bg-gradient-to-br from-[#ECDFD2] to-[#F3EDF5] text-[#5F3475] flex items-center justify-center">
              <Icon name="sparkles" className="w-10 h-10" />
            </div>

            <div className="p-5">

              <span className="text-xs font-semibold text-[#081849] bg-[#ECDFD2] border border-[#E4DFE8] px-2 py-1 rounded">
                {hi ? "गतिविधि आधारित" : "ACTIVITY BASED"}
              </span>

              <h3 className="font-semibold mt-3 text-[#081849]">
                {hi ? "गतिविधि आधारित शिक्षण" : "Activity-Based Learning"}
              </h3>

              <p className="text-xs text-[#5B5876] mt-2">
                {hi
                  ? "गतिविधियों से बच्चों को सिखाने के तरीके।"
                  : "Help students learn through meaningful activities."}
              </p>

              <div className="mt-4 bg-[#E9E5ED] h-1.5 rounded-full">
                <div className="bg-[#5F3475] h-1.5 rounded-full w-0" />
              </div>

              <p className="text-xs text-[#5B5876] mt-2">
                {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
              </p>

            </div>
          </div>

          {/* CARD 3 */}

          <div className="bg-white rounded-xl border border-[#E4DFE8] overflow-hidden">

            <div className="h-28 bg-gradient-to-br from-[#ECDFD2] to-[#F3EDF5] text-[#5F3475] flex items-center justify-center">
              <Icon name="monitor" className="w-10 h-10" />
            </div>

            <div className="p-5">

              <span className="text-xs font-semibold text-[#081849] bg-[#ECDFD2] border border-[#E4DFE8] px-2 py-1 rounded">
                {hi ? "डिजिटल शिक्षण" : "DIGITAL LEARNING"}
              </span>

              <h3 className="font-semibold mt-3 text-[#081849]">
                {hi ? "शिक्षण में डिजिटल उपकरण" : "Digital Tools for Teaching"}
              </h3>

              <p className="text-xs text-[#5B5876] mt-2">
                {hi
                  ? "डिजिटल साधनों का प्रभावी उपयोग सीखें।"
                  : "Explore useful digital tools for your classroom."}
              </p>

              <div className="mt-4 bg-[#E9E5ED] h-1.5 rounded-full">
                <div className="bg-[#893172] h-1.5 rounded-full w-0" />
              </div>

              <p className="text-xs text-[#5B5876] mt-2">
                {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
              </p>

            </div>
          </div>

        </div>

      </section>

      {/* LEARNING JOURNEY */}

      <section className="mt-9 bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-6">

        <h2 className="text-lg font-bold mb-2 text-[#081849]">
          {hi ? "आपकी शिक्षण विकास यात्रा" : "Your Teaching Growth Journey"}
        </h2>

        <p className="text-sm text-[#5B5876] mb-5">
          {hi
            ? "सीखें, कक्षा में लागू करें, नए विचार खोजें और आगे बढ़ें।"
            : "Learn new ideas, apply them in your classroom, experiment and grow."}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">

          {journeySteps.map((step, index) => (

            <div key={step.en} className="flex items-center gap-2">

              <span
                className="rounded-lg px-3 py-2 text-[#081849] border border-[#E4DFE8]"
                style={{
                  backgroundColor:
                    index % 3 === 0
                      ? "#ECDFD2"
                      : index % 3 === 1
                        ? "#CCCACC"
                        : "#ECDFD2",
                }}
              >
                {hi ? step.hi : step.en}
              </span>

              {index !== 5 && (
                <span className="text-[#081849]">→</span>
              )}

            </div>

          ))}

        </div>

      </section>
    </DashboardShell>
  );
}

/* ---------- Dashboard layout: sidebar, header and footer ---------- */

const navItems = [
  { icon: "home" as const, en: "Home", hi: "होम", path: "/" },
  { icon: "book" as const, en: "Learn", hi: "सीखें", path: "/learn" },
  { icon: "sparkles" as const, en: "AI Teaching Assistant", hi: "AI शिक्षण सहायक", path: null },
  { icon: "video" as const, en: "Teacher Shorts", hi: "शिक्षक शॉर्ट्स", path: null },
  { icon: "users" as const, en: "Teacher Community", hi: "शिक्षक समुदाय", path: null },
  { icon: "bulb" as const, en: "Innovation Lab", hi: "इनोवेशन लैब", path: null },
  { icon: "growth" as const, en: "My Growth", hi: "मेरी प्रगति", path: "/my-growth" },
];

type ShellProps = {
  language: "en" | "hi";
  onToggleLanguage: () => void;
  title: string;
  activePath: string;
  children: ReactNode;
};

function DashboardShell({
  language,
  onToggleLanguage,
  title,
  activePath,
  children,
}: ShellProps) {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const hi = language === "hi";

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

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/login");
  }

  return (
    <main className="font-sans min-h-screen bg-[#F7F5FA] text-[#081849]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}

        <aside className="hidden lg:flex w-64 bg-white border-r border-[#E4DFE8] flex-col fixed inset-y-0 left-0 z-20">
          <div className="px-6 py-6 border-b border-[#E4DFE8]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center text-base font-bold">
                TG
              </div>

              <div>
                <p className="font-bold text-lg text-[#081849]">Teacher Growth</p>
                <p className="text-xs text-[#5B5876]">
                  {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
                </p>
              </div>
            </div>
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
                    onClick={() => item.path && router.push(item.path)}
                    className={`w-full text-left flex items-center gap-2 px-2.5 py-3 rounded-xl text-[13px] text-[#081849] transition-colors ${
                      isActive
                        ? "bg-[#ECDFD2] border-l-4 border-[#213885] font-semibold"
                        : item.path
                          ? "hover:bg-[#ECDFD2]"
                          : "cursor-default"
                    }`}
                  >
                    <Icon name={item.icon} className="w-5 h-5 shrink-0 text-[#5F3475]" />
                    <span className="flex-1">{hi ? item.hi : item.en}</span>
                    {!item.path && (
                      <span className="text-[10px] font-semibold rounded-full bg-[#F3EDF5] text-[#5F3475] px-1.5 py-0.5">
                        {hi ? "जल्द" : "Soon"}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t border-[#E4DFE8]">
            <div className="bg-[#ECDFD2] border border-[#E4DFE8] rounded-xl p-4">
              <p className="text-sm font-semibold text-[#081849]">
                {hi ? "सीखते रहें!" : "Keep Growing!"}
              </p>
              <p className="text-xs text-[#5B5876] mt-1">
                {hi
                  ? "हर दिन एक नया शिक्षण विचार खोजें।"
                  : "Discover one new teaching idea every day."}
              </p>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}

        <div className="flex-1 lg:ml-64 min-w-0">
          <header className="bg-white border-b border-[#E4DFE8] sticky top-0 z-10">
            <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">
              <div>
                <p className="text-xs text-[#5B5876] lg:hidden">TEACHER GROWTH HUB</p>
                <h2 className="font-semibold text-lg text-[#081849]">{title}</h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleLanguage}
                  className="border border-[#D5CDE0] rounded-lg px-3 py-2 text-sm bg-[#ECDFD2] text-[#081849] hover:bg-[#E4D3C4]"
                >
                  {hi ? "English" : "हिन्दी"}
                </button>

                {name && (
                  <>
                    <div className="hidden sm:flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-[#ECDFD2] border border-[#D5CDE0] text-[#081849] flex items-center justify-center font-bold">
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium max-w-36 truncate text-[#081849]">
                        {name}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-sm text-[#081849] hover:bg-[#ECDFD2] rounded-lg px-3 py-2"
                    >
                      {hi ? "लॉगआउट" : "Logout"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Menu for phones and tablets, where the sidebar is hidden */}
            <nav className="lg:hidden flex gap-2 overflow-x-auto px-5 pb-3">
              {navItems
                .filter((item) => item.path)
                .map((item) => (
                  <button
                    key={item.en}
                    type="button"
                    onClick={() => router.push(item.path!)}
                    className={`shrink-0 rounded-lg px-3 py-2 text-sm text-[#081849] border border-[#E4DFE8] ${
                      item.path === activePath ? "bg-[#ECDFD2] font-semibold" : "bg-white"
                    }`}
                  >
                    {hi ? item.hi : item.en}
                  </button>
                ))}
            </nav>
          </header>

          <div className="p-5 md:p-8 max-w-7xl mx-auto">
            {children}

            <footer className="text-center text-xs text-[#081849] mt-9 pb-5">
              © Teacher Growth Hub | Learn. Apply. Explore. Grow.
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ---------- Page banner ---------- */

type BannerProps = {
  eyebrow: string;
  title: string;
  text: string;
  meta?: string[];
};

function PageBanner({ eyebrow, title, text, meta }: BannerProps) {
  return (
    <section className="rounded-2xl p-7 md:p-10 bg-gradient-to-r from-[#213885] via-[#5F3475] to-[#893172] shadow-sm relative overflow-hidden text-white">
      <div className="relative z-10 max-w-2xl">
        <p className="text-white/80 text-sm font-semibold mb-3">{eyebrow}</p>

        <h1 className="text-3xl md:text-4xl font-bold mb-3 text-white">{title}</h1>

        <p className="text-white/90 text-sm md:text-base leading-relaxed">{text}</p>

        {meta && (
          <div className="flex flex-wrap gap-6 mt-5 text-white text-sm">
            {meta.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        )}
      </div>

      <div className="absolute -right-10 -top-16 w-64 h-64 rounded-full border border-white/15 hidden sm:block" />
      <div className="absolute right-16 -bottom-24 w-56 h-56 rounded-full bg-white/5 hidden sm:block" />
    </section>
  );
}

/* ---------- Icons ---------- */

const iconPaths = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  book: "M4 5a2 2 0 012-2h13v15H6a2 2 0 00-2 2V5zm0 15a2 2 0 002 2h13v-4",
  sparkles: "M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6zM19 16v5M16.5 18.5h5",
  video: "M4 6h11v12H4zM15 10l6-3v10l-6-3",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 14a7 7 0 014 7",
  bulb: "M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V16h8v-1.3A7 7 0 0012 2z",
  growth: "M3 17l6-6 4 4 8-8M15 7h6v6",
  lesson: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  worksheet: "M9 4H6v17h12V4h-3M9 3h6v3H9zM9 12l2 2 4-4",
  chat: "M4 5h16v11H9l-5 4z",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z",
  monitor: "M3 4h18v12H3zM8 20h8M12 16v4",
  play: "M8 5l11 7-11 7z",
};

function Icon({ name, className = "w-5 h-5" }: { name: keyof typeof iconPaths; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}