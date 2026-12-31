// FILE: frontend/app/my-growth/page.tsx

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { cleanGeneratedContent, formatMathContent } from "../../lib/markdown";
import { supabase } from "../../lib/supabase";
import { courses as catalogCourses } from "../../lib/courses";
import { useCustomModules } from "../../lib/customModules";
import LearningInsights from "../../components/LearningInsights";

import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";
import { useLanguage } from "../../lib/preferences";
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

type SavedResource = {  
  id: string;
  title: string;
  resource_type: string;
  content: string;
  created_at: string;
};
// Same catalog as the Learn page; ids are strings here because they are
// stored as text in Supabase.

export default function MyGrowthPage() {
  useCustomModules();
  const courses: Course[] = catalogCourses.map((course) => ({
    id: String(course.id),
    title: course.title,
    hindi: course.hindi,
    lessons: course.lessons,
  }));
  const router = useRouter();

  const language = useLanguage();


  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [progressRecords, setProgressRecords] = useState<ProgressRecord[]>([]);
  const [reflections, setReflections] = useState<ReflectionRecord[]>([]);
  const [savedResources, setSavedResources] = useState<SavedResource[]>([]);
  const [deletingResource, setDeletingResource] = useState<string | null>(null);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const hi = language === "hi";
  async function deleteResource(id: string) {
  const confirmed = window.confirm(
    hi
      ? "क्या आप इस सामग्री को हटाना चाहते हैं?"
      : "Are you sure you want to delete this resource?"
  );

  if (!confirmed) return;

  setDeletingResource(id);

  const { error } = await supabase
    .from("saved_resources")
    .delete()
    .eq("id", id);

  if (error) {
    alert(
      hi
        ? "सामग्री हटाई नहीं जा सकी।"
        : "Could not delete the resource."
    );
  } else {
    setSavedResources((previous) =>
      previous.filter((resource) => resource.id !== id)
    );
  }

  setDeletingResource(null);
}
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

      const [
  profileResult,
  progressResult,
  reflectionResult,
  resourcesResult,
] = await Promise.all([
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

  supabase
    .from("saved_resources")
    .select("id, title, resource_type, content, created_at")
    .eq("teacher_id", userId)
    .order("created_at", { ascending: false }),
]);
      if (!active) return;

      if (
        profileResult.error ||
        progressResult.error ||
        reflectionResult.error ||
        resourcesResult.error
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
      setSavedResources(resourcesResult.data ?? []);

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

// Show only modules that the teacher has opened or reflected on.
const activeCourses = courses.filter(
  (course) =>
    progressRecords.some(
      (record) => record.course_id === course.id
    ) ||
    reflections.some(
      (item) => item.course_id === course.id
    )
);

const totalLessons = activeCourses.reduce(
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

const completedLessons = activeCourses.reduce((total, course) => {
  const record = progressRecords.find(
    (item) => item.course_id === course.id
  );

  const validLessons = new Set(
    (record?.completed_lessons ?? [])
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

const overallProgress =
  totalLessons > 0
    ? Math.round((completedLessons / totalLessons) * 100)
    : 0;

const coursesStarted = activeCourses.length;

const coursesCompleted = activeCourses.filter(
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
            {hi ? "आपके देखे गए कोर्स में" : "Across modules you've opened"}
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
              {hi ? "आपके द्वारा देखे गए मॉड्यूल की प्रगति।" : "Track your progress across modules you've opened."}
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

          {activeCourses.length === 0 ? (
            <div className="bg-white border border-[#D3E6EA] rounded-xl p-6 text-center">
              <h3 className="font-semibold text-[#081849]">
                {hi ? "आपकी सीखने की यात्रा अभी शुरू नहीं हुई है" : "Your learning journey starts here"}
              </h3>

              <p className="text-sm text-[#51607F] mt-2">
                {hi
                  ? "सीखना शुरू करने के लिए कोई मॉड्यूल चुनें।"
                  : "Choose a module to start learning. Your progress will appear here."}
              </p>

              <button
                onClick={() => router.push("/learn")}
                className="mt-4 px-5 py-2 bg-[#262671] text-white rounded-lg text-sm hover:bg-[#181850]"
              >
                {hi ? "मॉड्यूल देखें" : "Explore Modules"}
              </button>
            </div>
          ) : (
            activeCourses.map((course) => {
              const completed = getCompleted(course.id);
              const progress = course.lessons > 0
                ? Math.round((completed / course.lessons) * 100)
                : 0;

              return (
                <div
                  key={course.id}
                  className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5"
                >
                  <div className="flex justify-between items-start gap-3 mb-4">
                    <div>
                      <h3 className="font-bold text-[#081849]">
                        {hi ? course.hindi : course.title}
                      </h3>
                      <p className="text-xs text-[#51607F] mt-1">
                        {completed} / {course.lessons} {hi ? "पाठ" : "lessons"}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-[#262671]">
                      {progress}%
                    </span>
                  </div>

                  <div className="w-full bg-[#DCEBEE] rounded-full h-2.5">
                    <div
                      className="bg-[#262671] h-2.5 rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <button
                    onClick={() => router.push(`/course/${course.id}`)}
                    className="text-sm font-semibold text-[#262671] mt-4"
                  >
                    {hi ? "कोर्स जारी रखें" : "Continue Course"}
                  </button>
                </div>
              );
            })
          )}
        </div>

      </section>
    
      {/* MY PORTFOLIO */}

      <section className="mt-9">
        <div className="mb-5">
          <h2 className="text-xl font-bold">
            {hi ? "मेरा पोर्टफोलियो" : "My Portfolio"}
          </h2>
          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "आपकी सहेजी गई AI शिक्षण सामग्री।"
              : "Your saved AI-generated teaching resources."}
          </p>
        </div>

        {savedResources.length === 0 ? (
          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-7">
            <p className="font-semibold mb-2">
              {hi ? "आपका पोर्टफोलियो तैयार है।" : "Your portfolio is ready."}
            </p>
            <p className="text-sm text-[#51607F]">
              {hi
                ? "AI Teaching Assistant में सामग्री तैयार करके Save Resource पर क्लिक करें।"
                : "Generate a resource in AI Teaching Assistant and click Save Resource. It will appear here."}
            </p>
            <button
              onClick={() => router.push("/ai-assistant")}
              className="mt-4 px-5 py-2 bg-[#262671] text-white rounded-lg text-sm font-semibold hover:bg-[#181850]"
            >
              {hi ? "AI असिस्टेंट खोलें" : "Open AI Assistant"}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {savedResources.map((resource) => (
              <div
                key={resource.id}
                className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5"
              >
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#081849]">
                      {resource.title}
                    </h3>
                    <p className="text-xs text-[#51607F] mt-1">
                      {resource.resource_type} ·{" "}
                      {new Date(resource.created_at).toLocaleDateString(
                        hi ? "hi-IN" : "en-IN"
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        setSelectedResourceId(
                          selectedResourceId === resource.id
                            ? null
                            : resource.id
                        )
                      }
                      className="text-sm font-semibold text-[#262671] border border-[#D3E6EA] rounded-lg px-3 py-2"
                    >
                      {selectedResourceId === resource.id
                        ? hi ? "बंद करें" : "Close"
                        : hi ? "देखें" : "View"}
                    </button>

                    <button
                      onClick={() => deleteResource(resource.id)}
                      disabled={deletingResource === resource.id}
                      className="text-sm font-semibold text-red-600 border border-red-200 rounded-lg px-3 py-2 disabled:opacity-50"
                    >
                      {deletingResource === resource.id
                        ? hi ? "हटा रहे हैं..." : "Deleting..."
                        : hi ? "हटाएँ" : "Delete"}
                    </button>
                  </div>
                </div>

                {selectedResourceId === resource.id && (
                  <div className="mt-5 pt-4 border-t border-[#D3E6EA]">
                    <div className="min-w-0 overflow-x-auto break-words text-sm leading-7 text-[#081849] space-y-3 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[#D3E6EA] [&_th]:p-2 [&_th]:text-left [&_td]:border [&_td]:border-[#D3E6EA] [&_td]:p-2 [&_td]:align-top">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {formatMathContent(cleanGeneratedContent(resource.content))}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <LearningInsights language={language} />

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
