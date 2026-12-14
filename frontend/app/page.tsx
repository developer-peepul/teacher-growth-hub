"use client";

import { useEffect, useState } from "react";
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

  const palette = {
    blue: "#213885",
    beige: "#ECDFD2",
    purple: "#5F3475",
    navy: "#081849",
    grey: "#CCCACC",
    berry: "#893172",
  };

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

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/login");
  }

  const navItems = [
    { icon: "🏠", en: "Home", hi: "होम" },
    { icon: "📚", en: "Learn", hi: "सीखें" },
    { icon: "🤖", en: "AI Teaching Assistant", hi: "AI शिक्षण सहायक" },
    { icon: "🎬", en: "Teacher Shorts", hi: "शिक्षक शॉर्ट्स" },
    { icon: "👥", en: "Teacher Community", hi: "शिक्षक समुदाय" },
    { icon: "💡", en: "Innovation Lab", hi: "इनोवेशन लैब" },
    { icon: "🌱", en: "My Growth", hi: "मेरी प्रगति" },
  ];

  const quickActions = [
    {
      icon: "📝",
      title: hi ? "पाठ योजना बनाएँ" : "Create Lesson Plan",
      description: hi
        ? "अपनी कक्षा के लिए पाठ योजना तैयार करें।"
        : "Prepare a lesson plan for your classroom.",
      color: "#ECDFD2",
    },
    {
      icon: "📄",
      title: hi ? "वर्कशीट बनाएँ" : "Create Worksheet",
      description: hi
        ? "विद्यार्थियों के अभ्यास के लिए वर्कशीट बनाएँ।"
        : "Generate practice worksheets for students.",
      color: "#CCCACC",
    },
    {
      icon: "💬",
      title: hi ? "AI से पूछें" : "Ask AI Assistant",
      description: hi
        ? "शिक्षण से जुड़ी समस्याओं पर सहायता पाएँ।"
        : "Get help with your teaching challenges.",
      color: "#ECDFD2",
    },
    {
      icon: "🎯",
      title: hi ? "नई गतिविधियाँ खोजें" : "Explore Activities",
      description: hi
        ? "कक्षा के लिए रचनात्मक गतिविधियाँ खोजें।"
        : "Discover creative classroom activities.",
      color: "#CCCACC",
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
      <main className="min-h-screen flex items-center justify-center bg-[#F7F5FA] text-black">
        {hi ? "डैशबोर्ड लोड हो रहा है..." : "Loading your dashboard..."}
      </main>
    );
  }

  return (
    <main className="teacher-dashboard min-h-screen bg-[#F7F5FA] text-black">

      <div className="flex min-h-screen">

        {/* SIDEBAR */}

        <aside className="hidden lg:flex w-64 bg-white border-r border-[#CCCACC] flex-col fixed inset-y-0 left-0 z-20">

          <div className="px-6 py-6 border-b border-[#CCCACC]">
            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-[#ECDFD2] border border-[#213885] text-black flex items-center justify-center text-xl font-bold">
                TG
              </div>

              <div>
                <h1 className="font-bold text-lg text-black">
                  Teacher Growth
                </h1>

                <p className="text-xs text-black">
                  {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
                </p>
              </div>

            </div>
          </div>

          <div className="px-4 py-5 flex-1">

            <p className="text-xs uppercase tracking-wider text-black font-semibold px-3 mb-3">
              {hi ? "मुख्य मेनू" : "MAIN MENU"}
            </p>

            <nav className="space-y-1">

              {navItems.map((item, index) => (
                <div
                  key={item.en}
                  className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-colors ${
                    index === 0
                      ? "bg-[#ECDFD2] border-l-4 border-[#213885] font-semibold text-black"
                      : "text-black hover:bg-[#ECDFD2]"
                  }`}
                >
                  <span className="text-lg grayscale brightness-0">{item.icon}</span>
                  <span>{hi ? item.hi : item.en}</span>
                </div>
              ))}

            </nav>
          </div>

          <div className="p-4 border-t border-[#CCCACC]">

            <div className="bg-[#ECDFD2] border border-[#CCCACC] rounded-xl p-4">

              <p className="text-sm font-semibold text-black">
                {hi ? "सीखते रहें!" : "Keep Growing!"}
              </p>

              <p className="text-xs text-black mt-1">
                {hi
                  ? "हर दिन एक नया शिक्षण विचार खोजें।"
                  : "Discover one new teaching idea every day."}
              </p>

            </div>

          </div>

        </aside>

        {/* MAIN CONTENT */}

        <div className="flex-1 lg:ml-64 min-w-0">

          {/* HEADER */}

          <header className="bg-white border-b border-[#CCCACC] sticky top-0 z-10">

            <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">

              <div>
                <p className="text-xs text-black lg:hidden">
                  TEACHER GROWTH HUB
                </p>

                <h2 className="font-semibold text-lg text-black">
                  {hi ? "आपका डैशबोर्ड" : "My Dashboard"}
                </h2>
              </div>

              <div className="flex items-center gap-3">

                <button
                  onClick={() => setLanguage(hi ? "en" : "hi")}
                  className="border border-[#213885] rounded-lg px-3 py-2 text-sm bg-[#ECDFD2] text-black hover:bg-[#CCCACC]"
                >
                  {hi ? "English" : "हिन्दी"}
                </button>

                <div className="hidden sm:flex items-center gap-2">

                  <div className="w-9 h-9 rounded-full bg-[#ECDFD2] border border-[#213885] text-black flex items-center justify-center font-bold">
                    {(teacher?.full_name || "T").charAt(0).toUpperCase()}
                  </div>

                  <span className="text-sm font-medium max-w-36 truncate text-black">
                    {teacher?.full_name || "Teacher"}
                  </span>

                </div>

                <button
                  onClick={handleLogout}
                  className="text-sm text-black hover:bg-[#ECDFD2] rounded-lg px-3 py-2"
                >
                  {hi ? "लॉगआउट" : "Logout"}
                </button>

              </div>

            </div>

          </header>

          <div className="p-5 md:p-8 max-w-7xl mx-auto">

            {/* WELCOME BANNER */}

            <section className="rounded-2xl p-7 md:p-10 bg-gradient-to-r from-[#213885] via-[#5F3475] to-[#893172] border border-[#5F3475] shadow-lg relative overflow-hidden text-white">

              <div className="relative z-10 max-w-2xl">

                <p className="text-white/80 text-sm font-semibold mb-3">
                  {hi ? "वापसी पर स्वागत है!" : "WELCOME BACK!"}
                </p>

                <h1 className="text-3xl md:text-4xl font-bold mb-3 text-white">
                  {teacher?.full_name || (hi ? "शिक्षक" : "Teacher")}
                </h1>

                <p className="text-white/90 text-sm md:text-base leading-relaxed">
                  {hi
                    ? "सीखें, प्रयोग करें, नए विचार बनाएँ और अपने शिक्षण में आगे बढ़ें। आपकी विकास यात्रा यहीं से शुरू होती है।"
                    : "Learn, experiment, create new ideas and grow as a teacher. Your journey towards better teaching starts here."}
                </p>

              </div>

              <div className="absolute right-5 bottom-0 text-8xl opacity-20 hidden sm:block">
                🌱
              </div>

              <div className="absolute right-0 top-0 w-40 h-40 rounded-full bg-[#893172] opacity-10 -translate-y-1/2 translate-x-1/3" />

            </section>

            {/* PROFILE COMPLETION */}

            {!teacher?.profile_completed && (

              <section className="mt-6 bg-[#F3EDF5] border border-[#893172] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">

                <div>
                  <h3 className="font-semibold text-[#5F3475]">
                    {hi ? "अपनी प्रोफ़ाइल पूरी करें" : "Complete your teacher profile"}
                  </h3>

                  <p className="text-sm text-black mt-1">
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

                <h2 className="text-xl font-bold text-black">
                  {hi ? "आप क्या करना चाहते हैं?" : "What would you like to do today?"}
                </h2>

                <p className="text-sm text-black mt-1">
                  {hi
                    ? "अपने शिक्षण के लिए उपयोगी टूल खोजें।"
                    : "Quick access to tools that support your teaching."}
                </p>

              </div>

              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">

                {quickActions.map((action) => (

                  <div
                    key={action.title}
                    className="bg-white border border-[#CCCACC] rounded-xl p-5 hover:shadow-md transition"
                  >

                    <div
                      className="w-12 h-12 rounded-xl border border-[#5F3475] flex items-center justify-center text-2xl mb-4"
                      style={{ backgroundColor: action.color }}
                    >
                      {action.icon}
                    </div>

                    <h3 className="font-semibold text-sm mb-2 text-black">
                      {action.title}
                    </h3>

                    <p className="text-xs text-black leading-relaxed">
                      {action.description}
                    </p>

                  </div>

                ))}

              </div>

            </section>

            {/* LEARNING STATISTICS */}

            <section className="mt-9">

              <h2 className="text-xl font-bold mb-5 text-black">
                {hi ? "आपकी सीखने की प्रगति" : "Your Learning Progress"}
              </h2>

              <div className="grid sm:grid-cols-3 gap-4">

                <div className="bg-white border border-[#CCCACC] rounded-xl p-5">
                  <p className="text-sm text-black">
                    {hi ? "पूरे किए गए कोर्स" : "Courses Completed"}
                  </p>

                  <p className="text-3xl font-bold mt-3 text-black">0</p>

                  <p className="text-xs text-black mt-2">
                    {hi ? "आपकी यात्रा जल्द शुरू होगी" : "Your journey starts here"}
                  </p>
                </div>

                <div className="bg-white border border-[#CCCACC] rounded-xl p-5">
                  <p className="text-sm text-black">
                    {hi ? "सीखने के घंटे" : "Learning Hours"}
                  </p>

                  <p className="text-3xl font-bold mt-3 text-black">0</p>

                  <p className="text-xs text-black mt-2">
                    {hi ? "सीखने में बिताया गया समय" : "Time spent learning"}
                  </p>
                </div>

                <div className="bg-white border border-[#CCCACC] rounded-xl p-5">
                  <p className="text-sm text-black">
                    {hi ? "सीखने के लक्ष्य" : "Learning Goals"}
                  </p>

                  <p className="text-3xl font-bold mt-3 text-black">0</p>

                  <p className="text-xs text-black mt-2">
                    {hi ? "अपने लक्ष्य तय करें" : "Set your learning goals"}
                  </p>
                </div>

              </div>

            </section>

            {/* RECOMMENDED LEARNING */}

            <section className="mt-9">

              <div className="mb-5">

                <h2 className="text-xl font-bold text-black">
                  {hi ? "आपके लिए सुझाया गया" : "Recommended for You"}
                </h2>

                <p className="text-sm text-black mt-1">
                  {hi
                    ? "अपने शिक्षण कौशल को बेहतर बनाने के लिए खोजें।"
                    : "Explore learning opportunities to improve your teaching."}
                </p>

              </div>

              <div className="grid md:grid-cols-3 gap-5">

                {/* CARD 1 */}

                <div className="bg-white rounded-xl border border-[#CCCACC] overflow-hidden">

                  <div className="h-32 bg-[#ECDFD2] flex items-center justify-center text-5xl">
                    📖
                  </div>

                  <div className="p-5">

                    <span className="text-xs font-semibold text-black bg-[#ECDFD2] border border-[#CCCACC] px-2 py-1 rounded">
                      {hi ? "शिक्षणशास्त्र" : "PEDAGOGY"}
                    </span>

                    <h3 className="font-semibold mt-3 text-black">
                      {hi ? "प्रभावी शिक्षण विधियाँ" : "Effective Teaching Methods"}
                    </h3>

                    <p className="text-xs text-black mt-2">
                      {hi
                        ? "बेहतर कक्षा शिक्षण के तरीके जानें।"
                        : "Discover practical ways to improve classroom teaching."}
                    </p>

                    <div className="mt-4 bg-[#CCCACC] h-1.5 rounded-full">
                      <div className="bg-[#213885] h-1.5 rounded-full w-0" />
                    </div>

                    <p className="text-xs text-black mt-2">
                      {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
                    </p>

                  </div>
                </div>

                {/* CARD 2 */}

                <div className="bg-white rounded-xl border border-[#CCCACC] overflow-hidden">

                  <div className="h-32 bg-[#ECDFD2] flex items-center justify-center text-5xl">
                    🎨
                  </div>

                  <div className="p-5">

                    <span className="text-xs font-semibold text-black bg-[#ECDFD2] border border-[#CCCACC] px-2 py-1 rounded">
                      {hi ? "गतिविधि आधारित" : "ACTIVITY BASED"}
                    </span>

                    <h3 className="font-semibold mt-3 text-black">
                      {hi ? "गतिविधि आधारित शिक्षण" : "Activity-Based Learning"}
                    </h3>

                    <p className="text-xs text-black mt-2">
                      {hi
                        ? "गतिविधियों से बच्चों को सिखाने के तरीके।"
                        : "Help students learn through meaningful activities."}
                    </p>

                    <div className="mt-4 bg-[#CCCACC] h-1.5 rounded-full">
                      <div className="bg-[#5F3475] h-1.5 rounded-full w-0" />
                    </div>

                    <p className="text-xs text-black mt-2">
                      {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
                    </p>

                  </div>
                </div>

                {/* CARD 3 */}

                <div className="bg-white rounded-xl border border-[#CCCACC] overflow-hidden">

                  <div className="h-32 bg-[#ECDFD2] flex items-center justify-center text-5xl">
                    💻
                  </div>

                  <div className="p-5">

                    <span className="text-xs font-semibold text-black bg-[#ECDFD2] border border-[#CCCACC] px-2 py-1 rounded">
                      {hi ? "डिजिटल शिक्षण" : "DIGITAL LEARNING"}
                    </span>

                    <h3 className="font-semibold mt-3 text-black">
                      {hi ? "शिक्षण में डिजिटल उपकरण" : "Digital Tools for Teaching"}
                    </h3>

                    <p className="text-xs text-black mt-2">
                      {hi
                        ? "डिजिटल साधनों का प्रभावी उपयोग सीखें।"
                        : "Explore useful digital tools for your classroom."}
                    </p>

                    <div className="mt-4 bg-[#CCCACC] h-1.5 rounded-full">
                      <div className="bg-[#893172] h-1.5 rounded-full w-0" />
                    </div>

                    <p className="text-xs text-black mt-2">
                      {hi ? "अभी शुरू नहीं किया" : "Not started yet"}
                    </p>

                  </div>
                </div>

              </div>

            </section>

            {/* LEARNING JOURNEY */}

            <section className="mt-9 mb-8 bg-white border border-[#CCCACC] rounded-xl p-6">

              <h2 className="text-lg font-bold mb-2 text-black">
                {hi ? "आपकी शिक्षण विकास यात्रा" : "Your Teaching Growth Journey"}
              </h2>

              <p className="text-sm text-black mb-5">
                {hi
                  ? "सीखें, कक्षा में लागू करें, नए विचार खोजें और आगे बढ़ें।"
                  : "Learn new ideas, apply them in your classroom, experiment and grow."}
              </p>

              <div className="flex flex-wrap items-center gap-2 text-sm font-medium">

                {journeySteps.map((step, index) => (

                  <div key={step.en} className="flex items-center gap-2">

                    <span
                      className="rounded-lg px-3 py-2 text-black border border-[#CCCACC]"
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
                      <span className="text-black">→</span>
                    )}

                  </div>

                ))}

              </div>

            </section>

            {/* FOOTER */}

            <footer className="text-center text-xs text-black pb-5">
              © Teacher Growth Hub | Learn. Apply. Explore. Grow.
            </footer>

          </div>

        </div>

      </div>

    </main>
  );
}
