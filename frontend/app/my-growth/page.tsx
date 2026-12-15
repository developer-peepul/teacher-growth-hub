// FILE: frontend/app/my-growth/page.tsx

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type TeacherProfile = {
  full_name: string | null;
};

type Course = {
  id: string;
  title: string;
  hindi: string;
  lessons: number;
};

type ProgressRecord = {
  course_id: string;
  completed_lessons: string[] | null;
};

type ReflectionRecord = {
  course_id: string;
  lesson_index: number;
  reflection: string;
  updated_at: string;
};

const courses: Course[] = [
  { id: "1", title: "Activity-Based Learning", hindi: "गतिविधि आधारित शिक्षण", lessons: 4 },
  { id: "2", title: "Inclusive Classroom Practices", hindi: "समावेशी कक्षा अभ्यास", lessons: 3 },
  { id: "3", title: "Creative Teaching Methods", hindi: "रचनात्मक शिक्षण विधियाँ", lessons: 3 },
  { id: "4", title: "Managing Large Classrooms", hindi: "बड़ी कक्षाओं का प्रबंधन", lessons: 3 },
  { id: "5", title: "Digital Tools for Teaching", hindi: "शिक्षण के लिए डिजिटल उपकरण", lessons: 3 },
  { id: "6", title: "Reflective Teaching Practices", hindi: "चिंतनशील शिक्षण अभ्यास", lessons: 3 },
];

export default function MyGrowthPage() {
  const router = useRouter();

  const [language, setLanguage] = useState<"en" | "hi">("en");

  useEffect(() => {
    if (localStorage.getItem("language") === "hi") setLanguage("hi");
  }, []);
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [progressRecords, setProgressRecords] = useState<ProgressRecord[]>([]);
  const [reflections, setReflections] = useState<ReflectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const hi = language === "hi";

  useEffect(() => {
    let active = true;

    async function loadGrowthData() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const userId = authData.user.id;

      const [profileResult, progressResult, reflectionResult] =
        await Promise.all([
          supabase
            .from("teacher_profiles")
            .select("full_name")
            .eq("id", userId)
            .maybeSingle(),

          supabase
            .from("course_progress")
            .select("course_id, completed_lessons")
            .eq("teacher_id", userId),

          supabase
            .from("lesson_reflections")
            .select("course_id, lesson_index, reflection, updated_at")
            .eq("teacher_id", userId)
            .order("updated_at", { ascending: false }),
        ]);

      if (!active) return;

      if (
        profileResult.error ||
        progressResult.error ||
        reflectionResult.error
      ) {
        setError(
          hi
            ? "आपकी प्रगति लोड नहीं हो सकी। कृपया पेज रिफ्रेश करें।"
            : "Could not load your growth data. Please refresh the page."
        );
        setLoading(false);
        return;
      }

      setTeacher(profileResult.data);
      setProgressRecords(progressResult.data ?? []);

      setReflections(
        (reflectionResult.data ?? []).filter(
          (item: ReflectionRecord) => item.reflection.trim() !== ""
        )
      );

      setLoading(false);
    }

    loadGrowthData();

    return () => {
      active = false;
    };
  }, [router]);

  const totalLessons = courses.reduce(
    (total, course) => total + course.lessons,
    0
  );

  const getCompleted = (courseId: string) => {
    const record = progressRecords.find(
      (item) => item.course_id === courseId
    );

    return (record?.completed_lessons ?? []).filter(
      (lesson) =>
        Number.isInteger(Number(lesson)) &&
        Number(lesson) >= 0
    ).length;
  };

  const completedLessons = progressRecords.reduce((total, record) => {
    const course = courses.find((item) => item.id === record.course_id);

    if (!course) return total;

    const validLessons = new Set(
      (record.completed_lessons ?? [])
        .map(Number)
        .filter(
          (lesson) =>
            Number.isInteger(lesson) &&
            lesson >= 0 &&
            lesson < course.lessons
        )
    );

    return total + validLessons.size;
  }, 0);

  const overallProgress = Math.round(
    (completedLessons / totalLessons) * 100
  );

  const coursesStarted = courses.filter(
    (course) =>
      getCompleted(course.id) > 0 ||
      reflections.some((item) => item.course_id === course.id)
  ).length;

  const coursesCompleted = courses.filter(
    (course) => getCompleted(course.id) >= course.lessons
  ).length;

  if (loading) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F7F5FA] text-[#081849]">
        {hi ? "आपकी प्रगति लोड हो रही है..." : "Loading your growth..."}
      </main>
    );
  }

  if (error) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F7F5FA] p-5">
        <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-8 text-center max-w-md">
          <h1 className="text-xl font-bold mb-3">
            {hi ? "मेरी प्रगति" : "My Growth"}
          </h1>
          <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2 bg-[#893172] border border-[#893172] text-white hover:bg-[#5F3475] rounded-lg"
          >
            {hi ? "फिर से प्रयास करें" : "Try Again"}
          </button>
        </div>
      </main>
    );
  }

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={() => setLanguage(hi ? "en" : "hi")}
      title={hi ? "मेरी प्रगति" : "My Growth"}
      activePath="/my-growth"
    >
      <PageBanner
        eyebrow={hi ? "आपकी व्यावसायिक यात्रा" : "YOUR PROFESSIONAL JOURNEY"}
        title={hi ? "मेरी प्रगति" : "My Growth"}
        text={
          teacher?.full_name
            ? hi
              ? `वापसी पर स्वागत है, ${teacher.full_name}। अपनी सीखने की प्रगति और कक्षा के अनुभवों को देखें।`
              : `Welcome back, ${teacher.full_name}. Track your learning and classroom experiences.`
            : hi
              ? "यहाँ अपनी सीखने की प्रगति और कक्षा के अनुभवों को देखें।"
              : "Track your learning and classroom experiences in one place."
        }
      />

      {/* STATISTICS */}

      <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-9">

        <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#5B5876] mb-2">
            {hi ? "कुल प्रगति" : "Overall Progress"}
          </p>
          <h2 className="text-3xl font-bold">
            {overallProgress}%
          </h2>
          <p className="text-xs text-[#5B5876] mt-2">
            {hi ? "सभी कोर्स में" : "Across all courses"}
          </p>
        </div>

        <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#5B5876] mb-2">
            {hi ? "शुरू किए गए कोर्स" : "Courses Started"}
          </p>
          <h2 className="text-3xl font-bold">
            {coursesStarted}
          </h2>
          <p className="text-xs text-[#5B5876] mt-2">
            {hi ? `${courses.length} में से` : `Out of ${courses.length} courses`}
          </p>
        </div>

        <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#5B5876] mb-2">
            {hi ? "पूरे किए गए कोर्स" : "Courses Completed"}
          </p>
          <h2 className="text-3xl font-bold">
            {coursesCompleted}
          </h2>
          <p className="text-xs text-[#5B5876] mt-2">
            {hi ? "सफलतापूर्वक पूरे किए" : "Successfully completed"}
          </p>
        </div>

        <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#5B5876] mb-2">
            {hi ? "सहेजे गए चिंतन" : "Saved Reflections"}
          </p>
          <h2 className="text-3xl font-bold">
            {reflections.length}
          </h2>
          <p className="text-xs text-[#5B5876] mt-2">
            {hi ? "दर्ज किए गए कक्षा अनुभव" : "Classroom experiences recorded"}
          </p>
        </div>

      </section>

      {/* OVERALL PROGRESS */}

      <section className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-6 mt-4">

        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <h2 className="font-bold text-lg">
            {hi ? "आपकी कुल सीखने की प्रगति" : "Your Overall Learning Progress"}
          </h2>

          <span className="font-semibold text-sm">
            {completedLessons} / {totalLessons} {hi ? "पाठ" : "lessons"}
          </span>
        </div>

        <div className="w-full bg-[#E9E5ED] rounded-full h-3">
          <div
            className="bg-[#213885] h-3 rounded-full transition-all"
            style={{ width: `${overallProgress}%` }}
          />
        </div>

        <p className="text-xs text-[#5B5876] mt-3">
          {hi
            ? `${overallProgress}% सीखने की यात्रा पूरी हुई।`
            : `${overallProgress}% of your learning journey completed.`}
        </p>

      </section>

      {/* COURSE PROGRESS */}

      <section className="mt-9">

        <div className="flex justify-between items-center mb-5 gap-3">
          <div>
            <h2 className="text-xl font-bold">
              {hi ? "मेरी सीखने की यात्रा" : "My Learning Journey"}
            </h2>
            <p className="text-sm text-[#5B5876] mt-1">
              {hi ? "अपने सभी कोर्स की प्रगति देखें।" : "Track your progress across all courses."}
            </p>
          </div>

          <button
            onClick={() => router.push("/learn")}
            className="text-sm font-semibold text-[#213885] shrink-0"
          >
            {hi ? "और कोर्स देखें" : "Explore More"}
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">

          {courses.map((course) => {
            const completed = getCompleted(course.id);

            const percentage = Math.min(
              100,
              Math.round((completed / course.lessons) * 100)
            );

            return (
              <div
                key={course.id}
                className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5"
              >

                <div className="flex justify-between gap-3 mb-3">
                  <h3 className="font-bold">
                    {hi ? course.hindi : course.title}
                  </h3>

                  <span className="text-sm font-semibold text-[#213885]">
                    {percentage}%
                  </span>
                </div>

                <div className="w-full bg-[#E9E5ED] rounded-full h-2 mb-3">
                  <div
                    className="bg-[#5F3475] h-2 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="flex justify-between items-center text-xs text-[#5B5876] gap-2">
                  <span>
                    {completed} {hi ? "में से" : "of"} {course.lessons} {hi ? "पाठ पूरे" : "lessons completed"}
                  </span>

                  <button
                    onClick={() => router.push(`/course/${course.id}`)}
                    className="text-[#213885] font-semibold"
                  >
                    {percentage === 100
                      ? hi ? "दोबारा देखें" : "Review"
                      : hi ? "जारी रखें" : "Continue"}
                  </button>
                </div>

              </div>
            );
          })}

        </div>

      </section>

      {/* CLASSROOM REFLECTIONS */}

      <section className="mt-9">

        <h2 className="text-xl font-bold mb-2">
          {hi ? "मेरे कक्षा चिंतन" : "My Classroom Reflections"}
        </h2>

        <p className="text-sm text-[#5B5876] mb-5">
          {hi
            ? "अपने कक्षा अनुभवों और विचारों को यहाँ देखें।"
            : "Revisit the classroom experiences and ideas you have recorded."}
        </p>

        {reflections.length === 0 ? (

          <div className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-7">
            <p className="font-semibold mb-2">
              {hi ? "आपका चिंतन स्थान तैयार है।" : "Your reflection space is ready."}
            </p>

            <p className="text-sm text-[#5B5876] mb-4">
              {hi
                ? "पाठ पूरा करते समय अपने कक्षा अनुभव सहेजें। वे यहाँ दिखाई देंगे।"
                : "Save your classroom experiences while completing lessons. They will appear here."}
            </p>

            <button
              onClick={() => router.push("/learn")}
              className="px-5 py-2 bg-[#893172] border border-[#893172] text-white hover:bg-[#5F3475] rounded-lg text-sm"
            >
              {hi ? "सीखना शुरू करें" : "Start Learning"}
            </button>
          </div>

        ) : (

          <div className="space-y-4">

            {reflections.map((item) => {
              const course = courses.find(
                (course) => course.id === item.course_id
              );

              return (
                <div
                  key={`${item.course_id}-${item.lesson_index}`}
                  className="bg-white border border-[#E4DFE8] rounded-xl shadow-sm p-5"
                >

                  <div className="flex flex-wrap justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-bold">
                        {course
                          ? hi ? course.hindi : course.title
                          : `${hi ? "कोर्स" : "Course"} ${item.course_id}`}
                      </h3>

                      <p className="text-xs text-[#5B5876] mt-1">
                        {hi ? "पाठ" : "Lesson"} {item.lesson_index + 1}
                      </p>
                    </div>

                    <span className="text-xs text-[#5B5876]">
                      {new Date(item.updated_at).toLocaleDateString(
                        hi ? "hi-IN" : "en-IN"
                      )}
                    </span>
                  </div>

                  <p className="text-sm leading-6 whitespace-pre-wrap">
                    {item.reflection}
                  </p>

                  <button
                    onClick={() => router.push(`/course/${item.course_id}`)}
                    className="text-sm font-semibold text-[#213885] mt-4"
                  >
                    {hi ? "कोर्स खोलें" : "Open Course"}
                  </button>

                </div>
              );
            })}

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
  { icon: "sparkles" as const, en: "AI Teaching Assistant", hi: "AI शिक्षण सहायक", path: "/ai-assistant"  },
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
              {/* <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center text-base font-bold">
                TG
              </div> */}
              <div className="w-11 h-11 rounded-full bg-[#F3EDF5] flex items-center justify-center">
                <Icon name="sparkles" className="w-6 h-6 text-[#893172]" />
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