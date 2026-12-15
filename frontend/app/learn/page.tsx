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

  useEffect(() => {
    if (localStorage.getItem("language") === "hi") setLanguage("hi");
  }, []);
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
        className="min-w-[235px] max-w-[235px] sm:min-w-[260px] sm:max-w-[260px] bg-white border border-[#E4DFE8] rounded-xl overflow-hidden cursor-pointer hover:shadow-md transition focus:outline-none focus:ring-2 focus:ring-[#213885]"
      >
        <div className="h-28 bg-gradient-to-br from-[#ECDFD2] to-[#F3EDF5] text-[#5F3475] flex items-center justify-center">
          <Icon name="book" className="w-10 h-10" />
        </div>

        <div className="p-5">
          <span className="text-xs font-semibold text-[#081849] bg-[#ECDFD2] border border-[#E4DFE8] px-2 py-1 rounded">
            {hi ? course.hindiCategory : course.category}
          </span>

          <h3 className="font-semibold text-[#081849] mt-3 min-h-12">
            {hi ? course.hindi : course.title}
          </h3>

          <p className="text-xs text-[#5B5876] leading-5 mt-2 min-h-10">
            {hi ? course.hindiDescription : course.description}
          </p>

          <p className="text-xs text-[#5B5876] mt-3">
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

      {/* VIDEOS: all uploads from the Foundation Training channel */}

      <section className="mt-9">
        <div className="flex flex-wrap justify-between items-end gap-3 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#081849]">
              {hi ? "वीडियो पाठ" : "Video Lessons"}
            </h2>
            <p className="text-sm text-[#5B5876] mt-1">
              {hi
                ? "प्लेयर की प्लेलिस्ट से कोई भी वीडियो चुनें।"
                : "Pick any video from the playlist in the player."}
            </p>
          </div>

          <a
            href="https://www.youtube.com/@FoundationTraining-JigyasaAI"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-[#213885]"
          >
            {hi ? "YouTube पर चैनल देखें" : "View channel on YouTube"} →
          </a>
        </div>

        <div className="max-w-3xl bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-3">
          <iframe
            src="https://www.youtube.com/embed/videoseries?list=UUTzOLK5-WFysjx0Mu8X_W8g"
            title="Foundation Training videos"
            className="w-full aspect-video rounded-lg"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </section>

      {/* LEARNING CATEGORIES - PRESERVED */}

      <section className="mt-9 mb-9">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#081849]">
            {hi ? "सीखने के विषय" : "Explore Learning Areas"}
          </h2>
          <p className="text-sm text-[#5B5876] mt-1">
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
                className="text-left bg-white border border-[#E4DFE8] rounded-xl p-5 hover:border-[#213885] hover:shadow-sm transition"
              >
                <div className="w-10 h-1 rounded-full mb-4 bg-[#5F3475]" />
                <h3 className="font-semibold text-[#081849] mb-2">
                  {hi ? item.hi : item.en}
                </h3>
                <p className="text-xs text-[#5B5876] leading-relaxed">
                  {hi ? item.hindiDesc : item.desc}
                </p>
              </button>
            ))
          }
        </div>
      </section>

      {/* SEARCH AND FILTER - PRESERVED */}

      <section className="mb-8">
        <h2 className="text-xl font-bold text-[#081849] mb-4">
          {hi ? "पाठ्यक्रम खोजें" : "Find Your Course"}
        </h2>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={hi ? "पाठ्यक्रम या विषय खोजें..." : "Search courses or topics..."}
          className="w-full bg-white border border-[#E4DFE8] rounded-xl shadow-sm px-4 py-3 text-sm text-[#081849] outline-none focus:border-[#213885]"
        />

        <div className="flex flex-wrap gap-2 mt-4">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`px-4 py-2 rounded-lg text-sm border transition ${
                category === item
                  ? "bg-[#213885] border-[#213885] text-white"
                  : "bg-white border-[#E4DFE8] text-[#081849] hover:border-[#213885]"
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
            <h2 className="text-xl font-bold text-[#081849]">
              {hi ? "आपके लिए उपलब्ध पाठ्यक्रम" : "Explore Courses"}
            </h2>
            <p className="text-sm text-[#5B5876] mt-1">
              {hi
                ? "अपनी पसंद के अनुसार कुछ नया सीखें।"
                : "Discover something useful for your classroom."}
            </p>
          </div>
          <span className="text-xs text-[#5B5876]">
            {filteredCourses.length} {hi ? "पाठ्यक्रम" : "courses"}
          </span>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-8 text-center">
            {hi ? "कोई पाठ्यक्रम नहीं मिला।" : "No courses found."}
          </div>
        ) : (
          <div className="space-y-8">
            {courseRows.map((row) =>
              row.courses.length > 0 && (
                <div key={row.title}>
                  <h3 className="text-lg font-semibold text-[#081849] mb-4">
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
                {/* TG */}
                <img src="/logo.png" alt="Logo" className="w-8 h-8" />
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

          {name && (
            <div className="p-4 border-t border-[#E4DFE8]">
              <div className="flex items-center gap-3 rounded-xl border border-[#E4DFE8] bg-[#F7F5FA] p-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center font-bold">
                  {name.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate text-[#081849]" title={name}>
                    {name}
                  </p>
                  <p className="text-xs text-[#5B5876]">
                    {hi ? "शिक्षक खाता" : "Teacher account"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title={hi ? "लॉगआउट" : "Logout"}
                  aria-label={hi ? "लॉगआउट" : "Logout"}
                  className="shrink-0 rounded-lg p-2 text-[#5F3475] hover:bg-[#ECDFD2] transition-colors"
                >
                  <Icon name="logout" />
                </button>
              </div>
            </div>
          )}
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
                <div className="hidden md:flex items-center gap-3 rounded-xl bg-[#ECDFD2]/60 border border-[#ECDFD2] px-3 py-2">
                  <Icon name="sparkles" className="w-5 h-5 shrink-0 text-[#893172]" />
                  <div>
                    <p className="text-xs font-semibold text-[#081849]">
                      {hi ? "सीखते रहें!" : "Keep Growing!"}
                    </p>
                    <p className="text-xs text-[#5B5876]">
                      {hi
                        ? "हर दिन एक नया शिक्षण विचार खोजें।"
                        : "Discover one new teaching idea every day."}
                    </p>
                  </div>
                </div>

                {activePath === "/" && (
                  <button
                    type="button"
                    onClick={onToggleLanguage}
                    className="border border-[#D5CDE0] rounded-lg px-3 py-2 text-sm bg-[#ECDFD2] text-[#081849] hover:bg-[#E4D3C4]"
                  >
                    {hi ? "English" : "हिन्दी"}
                  </button>
                )}

                {/* On phones the side menu is hidden, so Logout stays here */}
                {name && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="lg:hidden text-sm text-[#081849] hover:bg-[#ECDFD2] rounded-lg px-3 py-2"
                  >
                    {hi ? "लॉगआउट" : "Logout"}
                  </button>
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
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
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