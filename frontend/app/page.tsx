"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

import DashboardShell from "../components/DashboardShell";
import PageBanner from "../components/PageBanner";
import Icon from "../components/Icon";
type TeacherProfile = {
  full_name: string | null;
  profile_completed: boolean;
};

export default function Home() {
  const router = useRouter();

  const [language, setLanguage] = useState<"en" | "hi">("en");

  // Read the saved language after the page loads, and re-check whenever the
  // page is shown again, so a change made on the dashboard always applies.
  useEffect(() => {
    const sync = () =>
      setLanguage(localStorage.getItem("language") === "hi" ? "hi" : "en");

    sync();
    window.addEventListener("pageshow", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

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
      tool: "lesson",
      icon: "lesson" as const,
      title: hi ? "पाठ योजना बनाएँ" : "Create Lesson Plan",
      description: hi
        ? "अपनी कक्षा के लिए पाठ योजना तैयार करें।"
        : "Prepare a lesson plan for your classroom.",
    },
    {
      tool: "worksheet",
      icon: "worksheet" as const,
      title: hi ? "वर्कशीट बनाएँ" : "Create Worksheet",
      description: hi
        ? "विद्यार्थियों के अभ्यास के लिए वर्कशीट बनाएँ।"
        : "Generate practice worksheets for students.",
    },
    {
      tool: "challenge",
      icon: "chat" as const,
      title: hi ? "AI से पूछें" : "Ask AI Assistant",
      description: hi
        ? "शिक्षण से जुड़ी समस्याओं पर सहायता पाएँ।"
        : "Get help with your teaching challenges.",
    },
    {
      tool: "activities",
      icon: "target" as const,
      title: hi ? "नई गतिविधियाँ खोजें" : "Explore Activities",
      description: hi
        ? "कक्षा के लिए रचनात्मक गतिविधियाँ खोजें।"
        : "Discover creative classroom activities.",
    },
  ];

  if (loading) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F4FAFB] text-[#081849]">
        {hi ? "डैशबोर्ड लोड हो रहा है..." : "Loading your dashboard..."}
      </main>
    );
  }

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={() => {
        const next = hi ? "en" : "hi";
        localStorage.setItem("language", next);
        setLanguage(next);
      }}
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
        <section className="mt-6 bg-[#EAF4F6] border border-[#262671] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-[#0A7FA6]">
              {hi ? "अपनी प्रोफ़ाइल पूरी करें" : "Complete your teacher profile"}
            </h3>

            <p className="text-sm text-[#51607F] mt-1">
              {hi
                ? "अपनी कक्षाओं, विषयों और रुचियों के बारे में बताएँ ताकि हम आपके लिए सीखने का अनुभव व्यक्तिगत बना सकें।"
                : "Tell us about your classes, subjects and interests so we can personalise your learning experience."}
            </p>
          </div>

          <button
            onClick={() => router.push("/profile-setup")}
            className="bg-[#262671] border border-[#262671] text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-[#181850] shrink-0"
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

          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "अपने शिक्षण के लिए उपयोगी टूल खोजें।"
              : "Quick access to tools that support your teaching."}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {quickActions.map((action) => (
            <button
              key={action.title}
              type="button"
              onClick={() => router.push(`/ai-assistant?tool=${action.tool}`)}
              className="group flex flex-col items-start justify-start text-left bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 hover:border-[#0A7FA6] hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#0A7FA6]"
            >
              <div className="w-11 h-11 rounded-xl bg-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center mb-4">
                <Icon name={action.icon} />
              </div>

              <h3 className="font-semibold text-sm mb-2 text-[#081849]">
                {action.title}
              </h3>

              <p className="text-xs text-[#51607F] leading-relaxed">
                {action.description}
              </p>

              <span className="block text-xs font-semibold text-[#262671] mt-auto pt-4 group-hover:text-[#0A7FA6]">
                {hi ? "खोलें" : "Open"} →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* LEARNING STATISTICS */}

      <section className="mt-9">
        <h2 className="text-xl font-bold mb-5 text-[#081849]">
          {hi ? "आपकी सीखने की प्रगति" : "Your Learning Progress"}
        </h2>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#51607F]">
              {hi ? "पूरे किए गए कोर्स" : "Courses Completed"}
            </p>
            <p className="text-3xl font-bold mt-3 text-[#081849]">0</p>
            <p className="text-xs text-[#51607F] mt-2">
              {hi ? "आपकी यात्रा जल्द शुरू होगी" : "Your journey starts here"}
            </p>
          </div>

          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#51607F]">
              {hi ? "सीखने के घंटे" : "Learning Hours"}
            </p>
            <p className="text-3xl font-bold mt-3 text-[#081849]">0</p>
            <p className="text-xs text-[#51607F] mt-2">
              {hi ? "सीखने में बिताया गया समय" : "Time spent learning"}
            </p>
          </div>

          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#51607F]">
              {hi ? "सीखने के लक्ष्य" : "Learning Goals"}
            </p>
            <p className="text-3xl font-bold mt-3 text-[#081849]">0</p>
            <p className="text-xs text-[#51607F] mt-2">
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

          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "अपने शिक्षण कौशल को बेहतर बनाने के लिए खोजें।"
              : "Explore learning opportunities to improve your teaching."}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {/* CARD 1 */}

          <div className="bg-white rounded-xl border border-[#D3E6EA] overflow-hidden">
            <div className="h-28 bg-gradient-to-br from-[#CFF1F5] to-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
              <Icon name="book" className="w-10 h-10" />
            </div>

            <div className="p-5">
              <h3 className="font-semibold text-[#081849]">
                {hi ? "प्रभावी शिक्षण विधियाँ" : "Effective Teaching Methods"}
              </h3>

              <p className="text-xs text-[#51607F] mt-2">
                {hi
                  ? "बेहतर कक्षा शिक्षण के तरीके जानें।"
                  : "Discover practical ways to improve classroom teaching."}
              </p>

              <div className="mt-4 bg-[#DCEBEE] h-1.5 rounded-full">
                <div className="bg-[#262671] h-1.5 rounded-full w-0" />
              </div>

              <p className="text-xs text-[#51607F] mt-2">
                {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
              </p>
            </div>
          </div>

          {/* CARD 2 */}

          <div className="bg-white rounded-xl border border-[#D3E6EA] overflow-hidden">
            <div className="h-28 bg-gradient-to-br from-[#CFF1F5] to-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
              <Icon name="sparkles" className="w-10 h-10" />
            </div>

            <div className="p-5">
              <h3 className="font-semibold text-[#081849]">
                {hi ? "गतिविधि आधारित शिक्षण" : "Activity-Based Learning"}
              </h3>

              <p className="text-xs text-[#51607F] mt-2">
                {hi
                  ? "गतिविधियों से बच्चों को सिखाने के तरीके।"
                  : "Help students learn through meaningful activities."}
              </p>

              <div className="mt-4 bg-[#DCEBEE] h-1.5 rounded-full">
                <div className="bg-[#0A7FA6] h-1.5 rounded-full w-0" />
              </div>

              <p className="text-xs text-[#51607F] mt-2">
                {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
              </p>
            </div>
          </div>

          {/* CARD 3 */}

          <div className="bg-white rounded-xl border border-[#D3E6EA] overflow-hidden">
            <div className="h-28 bg-gradient-to-br from-[#CFF1F5] to-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
              <Icon name="monitor" className="w-10 h-10" />
            </div>

            <div className="p-5">
              <h3 className="font-semibold text-[#081849]">
                {hi ? "शिक्षण में डिजिटल उपकरण" : "Digital Tools for Teaching"}
              </h3>

              <p className="text-xs text-[#51607F] mt-2">
                {hi
                  ? "डिजिटल साधनों का प्रभावी उपयोग सीखें।"
                  : "Explore useful digital tools for your classroom."}
              </p>

              <div className="mt-4 bg-[#DCEBEE] h-1.5 rounded-full">
                <div className="bg-[#262671] h-1.5 rounded-full w-0" />
              </div>

              <p className="text-xs text-[#51607F] mt-2">
                {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
              </p>
            </div>
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
