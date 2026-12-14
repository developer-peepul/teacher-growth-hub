// FILE: frontend/app/learn/page.tsx

"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const courses = [
  {
    id: 1,
    title: "Activity-Based Learning",
    hindi: "गतिविधि आधारित शिक्षण",
    category: "Teaching Methods",
    hindiCategory: "शिक्षण विधियाँ",
    description: "Make classroom learning interactive through meaningful activities.",
    hindiDescription: "रचनात्मक गतिविधियों से कक्षा शिक्षण को रोचक बनाएँ।",
    duration: "2 hours",
    level: "Beginner",
    tag: "Recommended",
  },
  {
    id: 2,
    title: "Inclusive Classroom Practices",
    hindi: "समावेशी कक्षा शिक्षण",
    category: "Inclusive Education",
    hindiCategory: "समावेशी शिक्षा",
    description: "Create supportive classrooms for students with different learning needs.",
    hindiDescription: "हर विद्यार्थी के लिए सहयोगी कक्षा बनाएँ।",
    duration: "3 hours",
    level: "Intermediate",
    tag: "Popular",
  },
  {
    id: 3,
    title: "Creative Teaching Methods",
    hindi: "रचनात्मक शिक्षण विधियाँ",
    category: "Teaching Methods",
    hindiCategory: "शिक्षण विधियाँ",
    description: "Discover creative ways to explain difficult concepts.",
    hindiDescription: "कठिन अवधारणाओं को सरलता से समझाने के तरीके जानें।",
    duration: "2 hours",
    level: "Beginner",
    tag: "Recommended",
  },
  {
    id: 4,
    title: "Managing Large Classrooms",
    hindi: "बड़ी कक्षाओं का प्रबंधन",
    category: "Classroom Strategies",
    hindiCategory: "कक्षा रणनीतियाँ",
    description: "Practical ways to manage classrooms and engage students.",
    hindiDescription: "कक्षा प्रबंधन और विद्यार्थियों की भागीदारी बढ़ाएँ।",
    duration: "2 hours",
    level: "Intermediate",
    tag: "Popular",
  },
  {
    id: 5,
    title: "Digital Tools for Teaching",
    hindi: "शिक्षण के लिए डिजिटल उपकरण",
    category: "Digital Teaching",
    hindiCategory: "डिजिटल शिक्षण",
    description: "Explore useful digital tools for everyday teaching.",
    hindiDescription: "रोज़मर्रा के शिक्षण के लिए उपयोगी डिजिटल उपकरण जानें।",
    duration: "2 hours",
    level: "Beginner",
    tag: "New",
  },
  {
    id: 6,
    title: "Reflective Teaching Practices",
    hindi: "चिंतनशील शिक्षण अभ्यास",
    category: "Professional Development",
    hindiCategory: "व्यावसायिक विकास",
    description: "Reflect on classroom experiences and improve your teaching.",
    hindiDescription: "कक्षा के अनुभवों से सीखें और अपने शिक्षण में सुधार करें।",
    duration: "1.5 hours",
    level: "Beginner",
    tag: "Recommended",
  },
];
const categories = [
  "All",
  "Teaching Methods",
  "Classroom Strategies",
  "Inclusive Education",
  "Digital Teaching",
  "Professional Development",
];
export default function LearnPage() {
  const router = useRouter();
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const hi = language === "hi";
  const filteredCourses = courses.filter((course) => {
    const matchesCategory =
      category === "All" || course.category === category;

    const matchesSearch =
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.description.toLowerCase().includes(search.toLowerCase()) ||
      course.hindi.includes(search) ||
      course.hindiDescription.includes(search);

    return matchesCategory && matchesSearch;
  });

  const courseRows = [
    {
      title: hi ? "आपके लिए चुने गए" : "Recommended for You",
      courses: filteredCourses.filter((c) => c.tag === "Recommended"),
    },
    {
      title: hi ? "लोकप्रिय पाठ्यक्रम" : "Popular Learning",
      courses: filteredCourses.filter((c) => c.tag === "Popular"),
    },
    {
      title: hi ? "नए पाठ्यक्रम" : "Explore Something New",
      courses: filteredCourses.filter((c) => c.tag === "New"),
    },
  ];

  function CourseCard({ course }: { course: (typeof courses)[number] }) {
    return (
      <article
        key={course.id}
        onClick={() => router.push(`/course/${course.id}`)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            router.push(`/course/${course.id}`);
          }
        }}
        role="link"
        tabIndex={0}
        className="min-w-[235px] max-w-[235px] sm:min-w-[260px] sm:max-w-[260px] bg-white border border-[#CCCACC] rounded-xl overflow-hidden cursor-pointer hover:shadow-md transition focus:outline-none focus:ring-2 focus:ring-[#213885]"
      >
        <div className="h-32 bg-[#ECDFD2] flex items-center justify-center text-5xl">
          📖
        </div>

        <div className="p-5">
          <span className="text-xs font-semibold text-black bg-[#ECDFD2] border border-[#CCCACC] px-2 py-1 rounded">
            {hi ? course.hindiCategory : course.category}
          </span>

          <h3 className="font-semibold text-black mt-3 min-h-12">
            {hi ? course.hindi : course.title}
          </h3>

          <p className="text-xs text-black leading-5 mt-2 min-h-10">
            {hi ? course.hindiDescription : course.description}
          </p>

          <p className="text-xs text-black mt-3">
            {course.level} · {course.duration} · {course.tag}
          </p>

          <span className="block text-xs font-semibold text-[#213885] mt-3">
            {hi ? "पाठ्यक्रम देखें" : "Explore Course"} →
          </span>
        </div>
      </article>
    );
  }

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={() => setLanguage(hi ? "en" : "hi")}
      title={hi ? "व्यावसायिक शिक्षा" : "Professional Learning"}
      activePath="/learn"
    >
      <PageBanner
        eyebrow={hi ? "सीखें और आगे बढ़ें" : "LEARN AND GROW"}
        title={hi ? "अपनी शिक्षण यात्रा को आगे बढ़ाएँ" : "Grow Your Teaching Skills"}
        text={
          hi
            ? "अपनी रुचियों और कक्षा की आवश्यकताओं के अनुसार उपयोगी पाठ्यक्रम, शिक्षण रणनीतियाँ और नए विचार खोजें।"
            : "Discover useful courses, teaching strategies and new ideas based on your interests and classroom needs."
        }
      />

      {/* LEARNING CATEGORIES - PRESERVED */}

      <section className="mt-9 mb-9">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-black">
            {hi ? "सीखने के विषय" : "Explore Learning Areas"}
          </h2>
          <p className="text-sm text-black mt-1">
            {hi
              ? "अपनी ज़रूरत के अनुसार विषय चुनें।"
              : "Explore different areas of professional learning."}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {
            [
              {
                en: "Teaching Methods",
                hi: "शिक्षण विधियाँ",
                desc: "Discover new ways to make lessons effective.",
                hindiDesc: "पाठों को प्रभावी बनाने के नए तरीके जानें।",
              },
              {
                en: "Classroom Strategies",
                hi: "कक्षा रणनीतियाँ",
                desc: "Manage classrooms and improve participation.",
                hindiDesc: "कक्षा प्रबंधन और विद्यार्थियों की भागीदारी बढ़ाएँ।",
              },
              {
                en: "Inclusive Education",
                hi: "समावेशी शिक्षा",
                desc: "Support students with different learning needs.",
                hindiDesc: "विभिन्न सीखने की आवश्यकताओं वाले विद्यार्थियों की सहायता करें।",
              },
              {
                en: "Digital Teaching",
                hi: "डिजिटल शिक्षण",
                desc: "Explore useful technology for your classroom.",
                hindiDesc: "अपनी कक्षा के लिए उपयोगी तकनीक जानें।",
              },
              {
                en: "Professional Development",
                hi: "व्यावसायिक विकास",
                desc: "Build your skills and develop as an educator.",
                hindiDesc: "अपने कौशल विकसित करें और एक शिक्षक के रूप में आगे बढ़ें।",
              },
              {
                en: "Assessment and Evaluation",
                hi: "मूल्यांकन",
                desc: "Understand student learning and assess progress.",
                hindiDesc: "विद्यार्थियों की सीखने की प्रगति का मूल्यांकन करें।",
              },
            ].map((item) => (
              <button
                key={item.en}
                onClick={() =>
                  setCategory(
                    item.en === "Assessment and Evaluation"
                      ? "All"
                      : item.en
                  )
                }
                className="text-left bg-white border border-[#CCCACC] rounded-xl p-5 hover:border-[#213885] hover:shadow-sm transition"
              >
                <div className="w-10 h-1 rounded-full mb-4 bg-[#5F3475]" />
                <h3 className="font-semibold text-black mb-2">
                  {hi ? item.hi : item.en}
                </h3>
                <p className="text-xs text-black leading-relaxed">
                  {hi ? item.hindiDesc : item.desc}
                </p>
              </button>
            ))
          }
        </div>
      </section>

      {/* SEARCH AND FILTER - PRESERVED */}

      <section className="mb-8">
        <h2 className="text-xl font-bold text-black mb-4">
          {hi ? "पाठ्यक्रम खोजें" : "Find Your Course"}
        </h2>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={hi ? "पाठ्यक्रम या विषय खोजें..." : "Search courses or topics..."}
          className="w-full bg-white border border-[#CCCACC] rounded-xl px-4 py-3 text-sm text-black outline-none focus:border-[#213885]"
        />

        <div className="flex flex-wrap gap-2 mt-4">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`px-4 py-2 rounded-lg text-sm border transition ${
                category === item
                  ? "bg-[#213885] border-[#213885] text-white"
                  : "bg-white border-[#CCCACC] text-black hover:border-[#213885]"
              }`}
            >
              {item === "All"
                ? hi ? "सभी" : "All"
                : hi
                  ? ({
                    "Teaching Methods": "शिक्षण विधियाँ",
                    "Classroom Strategies": "कक्षा रणनीतियाँ",
                    "Inclusive Education": "समावेशी शिक्षा",
                    "Digital Teaching": "डिजिटल शिक्षण",
                    "Professional Development": "व्यावसायिक विकास",
                  }[item] || item)
                  : item}
            </button>
          ))}
        </div>
      </section>

      {/* NETFLIX-STYLE HORIZONTAL COURSE ROWS */}

      <section className="mb-10">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h2 className="text-xl font-bold text-black">
              {hi ? "आपके लिए उपलब्ध पाठ्यक्रम" : "Explore Courses"}
            </h2>
            <p className="text-sm text-black mt-1">
              {hi
                ? "अपनी पसंद के अनुसार कुछ नया सीखें।"
                : "Discover something useful for your classroom."}
            </p>
          </div>
          <span className="text-xs text-black">
            {filteredCourses.length} {hi ? "पाठ्यक्रम" : "courses"}
          </span>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="bg-white border border-[#CCCACC] rounded-xl p-8 text-center">
            {hi ? "कोई पाठ्यक्रम नहीं मिला।" : "No courses found."}
          </div>
        ) : (
          <div className="space-y-8">
            {courseRows.map((row) =>
              row.courses.length > 0 && (
                <div key={row.title}>
                  <h3 className="text-lg font-semibold text-black mb-4">
                    {row.title}
                  </h3>

                  <div className="flex gap-5 overflow-x-auto pb-4">
                    {row.courses.map((course) => (
                      <CourseCard
                        key={course.id}
                        course={course}
                      />
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* LEARNING JOURNEY - PRESERVED */}

      <section className="mt-9 bg-white border border-[#CCCACC] rounded-xl p-6">
        <h2 className="text-lg font-bold text-black mb-2">
          {hi ? "सीखने से कक्षा तक" : "From Learning to Classroom"}
        </h2>

        <p className="text-sm text-black mb-5">
          {hi
            ? "सीखें, अभ्यास करें, कक्षा में लागू करें और अपने अनुभवों पर विचार करें।"
            : "Learn new ideas, practise them, apply them in your classroom and reflect on your experience."}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {
            (hi
              ? ["सीखें", "अभ्यास करें", "लागू करें", "विचार करें", "आगे बढ़ें"]
              : ["Learn", "Practise", "Apply", "Reflect", "Grow"]
            ).map((step, index, arr) => (
              <div key={step} className="flex items-center gap-2">
                <span className="rounded-lg px-3 py-2 text-black border border-[#CCCACC] bg-[#ECDFD2]">
                  {step}
                </span>
                {index !== arr.length - 1 && (
                  <span className="text-black">→</span>
                )}
              </div>
            ))
          }
        </div>
      </section>
    </DashboardShell>
  );
}

/* ---------- Dashboard layout: sidebar, header and footer ---------- */

const navItems = [
  { icon: "🏠", en: "Home", hi: "होम", path: "/" },
  { icon: "📚", en: "Learn", hi: "सीखें", path: "/learn" },
  { icon: "🤖", en: "AI Teaching Assistant", hi: "AI शिक्षण सहायक", path: null },
  { icon: "🎬", en: "Teacher Shorts", hi: "शिक्षक शॉर्ट्स", path: null },
  { icon: "👥", en: "Teacher Community", hi: "शिक्षक समुदाय", path: null },
  { icon: "💡", en: "Innovation Lab", hi: "इनोवेशन लैब", path: null },
  { icon: "🌱", en: "My Growth", hi: "मेरी प्रगति", path: "/my-growth" },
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
                <p className="font-bold text-lg text-black">Teacher Growth</p>
                <p className="text-xs text-black">
                  {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
                </p>
              </div>
            </div>
          </div>

          <div className="px-4 py-5 flex-1 overflow-y-auto">
            <p className="text-xs uppercase tracking-wider text-black font-semibold px-3 mb-3">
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
                    className={`w-full text-left flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-black transition-colors ${
                      isActive
                        ? "bg-[#ECDFD2] border-l-4 border-[#213885] font-semibold"
                        : item.path
                          ? "hover:bg-[#ECDFD2]"
                          : "cursor-default"
                    }`}
                  >
                    <span className="text-lg grayscale brightness-0">{item.icon}</span>
                    <span>{hi ? item.hi : item.en}</span>
                  </button>
                );
              })}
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
          <header className="bg-white border-b border-[#CCCACC] sticky top-0 z-10">
            <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">
              <div>
                <p className="text-xs text-black lg:hidden">TEACHER GROWTH HUB</p>
                <h2 className="font-semibold text-lg text-black">{title}</h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleLanguage}
                  className="border border-[#213885] rounded-lg px-3 py-2 text-sm bg-[#ECDFD2] text-black hover:bg-[#CCCACC]"
                >
                  {hi ? "English" : "हिन्दी"}
                </button>

                {name && (
                  <>
                    <div className="hidden sm:flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-[#ECDFD2] border border-[#213885] text-black flex items-center justify-center font-bold">
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium max-w-36 truncate text-black">
                        {name}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-sm text-black hover:bg-[#ECDFD2] rounded-lg px-3 py-2"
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
                    className={`shrink-0 rounded-lg px-3 py-2 text-sm text-black border border-[#CCCACC] ${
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

            <footer className="text-center text-xs text-black mt-9 pb-5">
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
    <section className="rounded-2xl p-7 md:p-10 bg-gradient-to-r from-[#213885] via-[#5F3475] to-[#893172] border border-[#5F3475] shadow-lg relative overflow-hidden text-white">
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

      <div className="absolute right-5 bottom-0 text-8xl opacity-20 hidden sm:block">
        🌱
      </div>

      <div className="absolute right-0 top-0 w-40 h-40 rounded-full bg-[#893172] opacity-10 -translate-y-1/2 translate-x-1/3" />
    </section>
  );
}