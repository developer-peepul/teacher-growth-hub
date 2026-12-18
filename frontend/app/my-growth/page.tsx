// FILE: frontend/app/my-growth/page.tsx

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { courses as catalogCourses } from "../../lib/courses";

import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";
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

// Same catalog as the Learn page; ids are strings here because they are
// stored as text in Supabase.
const courses: Course[] = catalogCourses.map((course) => ({
  id: String(course.id),
  title: course.title,
  hindi: course.hindi,
  lessons: course.lessons,
}));

export default function MyGrowthPage() {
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
  }, [router, hi]);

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
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F4FAFB] text-[#081849]">
        {hi ? "आपकी प्रगति लोड हो रही है..." : "Loading your growth..."}
      </main>
    );
  }

  if (error) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F4FAFB] p-5">
        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8 text-center max-w-md">
          <h1 className="text-xl font-bold mb-3">
            {hi ? "मेरी प्रगति" : "My Growth"}
          </h1>
          <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2 bg-[#262671] border border-[#262671] text-white hover:bg-[#181850] rounded-lg"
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

        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#51607F] mb-2">
            {hi ? "कुल प्रगति" : "Overall Progress"}
          </p>
          <h2 className="text-3xl font-bold">
            {overallProgress}%
          </h2>
          <p className="text-xs text-[#51607F] mt-2">
            {hi ? "सभी कोर्स में" : "Across all courses"}
          </p>
        </div>

        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#51607F] mb-2">
            {hi ? "शुरू किए गए कोर्स" : "Courses Started"}
          </p>
          <h2 className="text-3xl font-bold">
            {coursesStarted}
          </h2>
          <p className="text-xs text-[#51607F] mt-2">
            {hi ? `${courses.length} में से` : `Out of ${courses.length} courses`}
          </p>
        </div>

        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#51607F] mb-2">
            {hi ? "पूरे किए गए कोर्स" : "Courses Completed"}
          </p>
          <h2 className="text-3xl font-bold">
            {coursesCompleted}
          </h2>
          <p className="text-xs text-[#51607F] mt-2">
            {hi ? "सफलतापूर्वक पूरे किए" : "Successfully completed"}
          </p>
        </div>

        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
          <p className="text-sm text-[#51607F] mb-2">
            {hi ? "सहेजे गए चिंतन" : "Saved Reflections"}
          </p>
          <h2 className="text-3xl font-bold">
            {reflections.length}
          </h2>
          <p className="text-xs text-[#51607F] mt-2">
            {hi ? "दर्ज किए गए कक्षा अनुभव" : "Classroom experiences recorded"}
          </p>
        </div>

      </section>

      {/* OVERALL PROGRESS */}

      <section className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-6 mt-4">

        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <h2 className="font-bold text-lg">
            {hi ? "आपकी कुल सीखने की प्रगति" : "Your Overall Learning Progress"}
          </h2>

          <span className="font-semibold text-sm">
            {completedLessons} / {totalLessons} {hi ? "पाठ" : "lessons"}
          </span>
        </div>

        <div className="w-full bg-[#DCEBEE] rounded-full h-3">
          <div
            className="bg-[#262671] h-3 rounded-full transition-all"
            style={{ width: `${overallProgress}%` }}
          />
        </div>

        <p className="text-xs text-[#51607F] mt-3">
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
            <p className="text-sm text-[#51607F] mt-1">
              {hi ? "अपने सभी कोर्स की प्रगति देखें।" : "Track your progress across all courses."}
            </p>
          </div>

          <button
            onClick={() => router.push("/learn")}
            className="text-sm font-semibold text-[#262671] shrink-0"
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
                className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5"
              >

                <div className="flex justify-between gap-3 mb-3">
                  <h3 className="font-bold">
                    {hi ? course.hindi : course.title}
                  </h3>

                  <span className="text-sm font-semibold text-[#262671]">
                    {percentage}%
                  </span>
                </div>

                <div className="w-full bg-[#DCEBEE] rounded-full h-2 mb-3">
                  <div
                    className="bg-[#0A7FA6] h-2 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="flex justify-between items-center text-xs text-[#51607F] gap-2">
                  <span>
                    {completed} {hi ? "में से" : "of"} {course.lessons} {hi ? "पाठ पूरे" : "lessons completed"}
                  </span>

                  <button
                    onClick={() => router.push(`/course/${course.id}`)}
                    className="text-[#262671] font-semibold"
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

        <p className="text-sm text-[#51607F] mb-5">
          {hi
            ? "अपने कक्षा अनुभवों और विचारों को यहाँ देखें।"
            : "Revisit the classroom experiences and ideas you have recorded."}
        </p>

        {reflections.length === 0 ? (

          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-7">
            <p className="font-semibold mb-2">
              {hi ? "आपका चिंतन स्थान तैयार है।" : "Your reflection space is ready."}
            </p>

            <p className="text-sm text-[#51607F] mb-4">
              {hi
                ? "पाठ पूरा करते समय अपने कक्षा अनुभव सहेजें। वे यहाँ दिखाई देंगे।"
                : "Save your classroom experiences while completing lessons. They will appear here."}
            </p>

            <button
              onClick={() => router.push("/learn")}
              className="px-5 py-2 bg-[#262671] border border-[#262671] text-white hover:bg-[#181850] rounded-lg text-sm"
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
                  className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5"
                >

                  <div className="flex flex-wrap justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-bold">
                        {course
                          ? hi ? course.hindi : course.title
                          : `${hi ? "कोर्स" : "Course"} ${item.course_id}`}
                      </h3>

                      <p className="text-xs text-[#51607F] mt-1">
                        {hi ? "पाठ" : "Lesson"} {item.lesson_index + 1}
                      </p>
                    </div>

                    <span className="text-xs text-[#51607F]">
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
                    className="text-sm font-semibold text-[#262671] mt-4"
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
