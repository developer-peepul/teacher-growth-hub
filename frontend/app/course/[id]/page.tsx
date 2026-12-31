// FILE: frontend/app/course/[id]/page.tsx

"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../../lib/api";

import { courseData, hindiCourseData } from "../../../lib/courseContent";

import DashboardShell from "../../../components/DashboardShell";
import PageBanner from "../../../components/PageBanner";
import HomeworkSection from "../../../components/HomeworkSection";
import LessonQuiz from "../../../components/LessonQuiz";
import HomeworkMedia from "../../../components/HomeworkMedia";
import Icon from "../../../components/Icon";
import { formLinks, useCustomModules } from "../../../lib/customModules";
import { homeworkByCourse } from "../../../lib/homework";
import { courses } from "../../../lib/courses";
import { useLanguage } from "../../../lib/preferences";
export default function CoursePage() {
  return (
    <Suspense
      fallback={
        <main className="font-sans min-h-screen bg-[#F4FAFB] flex items-center justify-center">
          <p className="text-[#081849]">Loading course...</p>
        </main>
      }
    >
      <CourseContent />
    </Suspense>
  );
}

function CourseContent() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const course = courseData[id];
  const hindiCourse = hindiCourseData[id];
  const { loaded: modulesLoaded } = useCustomModules();

  const language = useLanguage();

  const [activeLesson, setActiveLesson] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [reflection, setReflection] = useState("");
  const [reflectionAnalysisMessage, setReflectionAnalysisMessage] = useState("");
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [reflectionLoading, setReflectionLoading] = useState(false);
  const [reflectionSaving, setReflectionSaving] = useState(false);
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [reflectionError, setReflectionError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadProgress() {
      if (!course) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        if (isMounted) {
          setError("");
          setLoading(false);
        }
        return;
      }

      const userId = authData.user.id;

      const { data, error: progressError } = await supabase
        .from("course_progress")
        .select("completed_lessons")
        .eq("teacher_id", userId)
        .eq("course_id", id)
        .maybeSingle();

      // Track this module as viewed, without overwriting existing progress.
if (!progressError && !data) {
  const { error: viewError } = await supabase
    .from("course_progress")
    .insert({
      teacher_id: userId,
      course_id: id,
      completed_lessons: [],
      updated_at: new Date().toISOString()
    });

  if (viewError) {
    console.error("Could not record viewed course:", viewError);
  }
}

      if (!isMounted) return;

      if (progressError) {
        setError("Could not load your progress. Please refresh the page.");
        setLoading(false);
        return;
      }

      const savedLessons = (data?.completed_lessons ?? [])
        .map((value: string) => Number(value))
        .filter(
          (value: number) =>
            Number.isInteger(value) &&
            value >= 0 &&
            value < course.lessons.length
        );

      setTeacherId(userId);
      setCompletedLessons(savedLessons);

      const firstIncomplete = course.lessons.findIndex(
        (_, index) => !savedLessons.includes(index)
      );

      setActiveLesson(
        firstIncomplete !== -1
          ? firstIncomplete
          : course.lessons.length - 1
      );

      setLoading(false);
    }

    loadProgress();

    return () => {
      isMounted = false;
    };
  }, [id, course]);

  // Starting a module adds its topic to the teacher's learning profile.
  // It is safe to repeat, and the page works even if it fails.
  useEffect(() => {
    if (!teacherId || !course) return;

    async function recordModuleStart() {
      try {
        await fetch(`${API_URL}/modules/start`, {
          method: "POST",
          headers: await authHeaders({ required: true }),
          body: JSON.stringify({ course_id: id }),
        });
      } catch (startError) {
        console.error("Could not update the learning profile:", startError);
      }
    }

    recordModuleStart();
  }, [teacherId, id, course]);

  useEffect(() => {
    if (!teacherId || !course) return;

    let isMounted = true;

    async function loadReflection() {
      setReflectionLoading(true);
      setReflectionError("");
      setReflectionSaved(false);
      setReflectionAnalysisMessage("");

      const { data, error: loadError } = await supabase
        .from("lesson_reflections")
        .select("reflection")
        .eq("teacher_id", teacherId)
        .eq("course_id", id)
        .eq("lesson_index", activeLesson)
        .maybeSingle();

      if (!isMounted) return;

      if (loadError) {
        setReflectionError(
          "Could not load your reflection. Please refresh the page."
        );
      } else {
        setReflection(data?.reflection ?? "");
      }

      setReflectionLoading(false);
    }

    loadReflection();

    return () => {
      isMounted = false;
    };
  }, [teacherId, id, activeLesson, course]);

  if ((!course || !hindiCourse) && !modulesLoaded) {
    return <main className="font-sans min-h-screen bg-[#F4FAFB] flex items-center justify-center">Loading...</main>;
  }

  if (!course || !hindiCourse) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F4FAFB] text-[#081849]">
        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8 text-center">
          <h1 className="text-xl font-bold">Course not found</h1>
          <button
            onClick={() => router.push("/learn")}
            className="mt-4 px-5 py-2 bg-[#262671] border border-[#262671] text-white hover:bg-[#181850] rounded-lg"
          >
            Back to Learn
          </button>
        </div>
      </main>
    );
  }

  const displayCourse = language === "hi" ? hindiCourse : course;
  const lesson = displayCourse.lessons[activeLesson];

  // Homework opens once every lesson is completed.
  const allLessonsDone = completedLessons.length >= course.lessons.length;

  const summary = courses.find((item) => String(item.id) === id);

  const progress = Math.round(
    (completedLessons.length / course.lessons.length) * 100
  );

  const labels = {
    en: {
      back: "← Back to Learn",
      progress: "Your Learning Progress",
      completed: "lessons completed",
      lessons: "Course Lessons",
      lesson: "LESSON",
      of: "of",
      points: "Key Learning Points",
      application: "Classroom Application",
      placeholder: "Write your ideas or classroom experience here...",
      previous: "Previous",
      completedButton: "Lesson Completed",
      completeCourse: "Complete Course",
      markComplete: "Mark Complete & Continue",
      saving: "Saving...",
      loginRequired: "Login required",
      loginMessage: "Please log in to view and save your course progress.",
      goLogin: "Go to Login",
      loading: "Loading your course progress...",
      saveReflection: "Save Reflection",
      savingReflection: "Saving Reflection...",
      reflectionSaved: "Reflection saved successfully.",
      loadingReflection: "Loading your reflection..."
    },
    hi: {
      back: "← सीखने के पृष्ठ पर जाएँ",
      progress: "आपकी सीखने की प्रगति",
      completed: "पाठ पूरे हुए",
      lessons: "पाठ सूची",
      lesson: "पाठ",
      of: "में से",
      points: "सीखने के मुख्य बिंदु",
      application: "कक्षा में उपयोग",
      placeholder: "अपने विचार या कक्षा का अनुभव यहाँ लिखें...",
      previous: "पिछला",
      completedButton: "पाठ पूरा हुआ",
      completeCourse: "कोर्स पूरा करें",
      markComplete: "पूरा करें और आगे बढ़ें",
      saving: "सहेजा जा रहा है...",
      loginRequired: "लॉगिन आवश्यक है",
      loginMessage: "अपनी प्रगति देखने और सहेजने के लिए कृपया लॉगिन करें।",
      goLogin: "लॉगिन करें",
      loading: "आपकी सीखने की प्रगति लोड हो रही है...",
      saveReflection: "अनुभव सहेजें",
      savingReflection: "सहेजा जा रहा है...",
      reflectionSaved: "आपका अनुभव सफलतापूर्वक सहेजा गया।",
      loadingReflection: "आपका अनुभव लोड हो रहा है..."
    }
  };

  const t = labels[language];

  async function markCompleted() {
    if (!teacherId || saving || reflectionSaving) return;

    const updatedLessons = completedLessons.includes(activeLesson)
      ? completedLessons
      : [...completedLessons, activeLesson];

    setSaving(true);
    setError("");

    const { error: saveError } = await supabase
      .from("course_progress")
      .upsert(
        {
          teacher_id: teacherId,
          course_id: id,
          completed_lessons: updatedLessons.map(String),
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "teacher_id,course_id"
        }
      );

    setSaving(false);

    if (saveError) {
      setError(
        language === "hi"
          ? "आपकी प्रगति सहेजी नहीं जा सकी। कृपया दोबारा प्रयास करें।"
          : "Your progress could not be saved. Please try again."
      );
      return;
    }

    setCompletedLessons(updatedLessons);

    if (activeLesson < course.lessons.length - 1) {
      setActiveLesson(activeLesson + 1);
    }
  }

  async function saveReflection() {
    if (!teacherId || reflectionSaving || reflectionLoading) return;

    setReflectionSaving(true);
    setReflectionError("");
    setReflectionSaved(false);
    setReflectionAnalysisMessage("");

    const { error: saveError } = await supabase
      .from("lesson_reflections")
      .upsert(
        {
          teacher_id: teacherId,
          course_id: id,
          lesson_index: activeLesson,
          reflection: reflection,
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "teacher_id,course_id,lesson_index"
        }
      );

    setReflectionSaving(false);

    if (saveError) {
      setReflectionError(
        language === "hi"
          ? "आपका अनुभव सहेजा नहीं जा सका। कृपया दोबारा प्रयास करें।"
          : "Your reflection could not be saved. Please try again."
      );
      return;
    }

    // The reflection is safely saved.
    setReflectionSaved(true);

    // Empty reflections do not need AI analysis.
    if (!reflection.trim()) return;

    setReflectionAnalysisMessage(
      language === "hi"
        ? "आपके सीखने के अनुभवों का विश्लेषण किया जा रहा है..."
        : "Updating your personalised learning insights..."
    );

    // Start AI analysis only after the reflection has been saved.
    try {
      const response = await fetch(`${API_URL}/analyze-reflections`, {
        method: "POST",
        headers: await authHeaders({ required: true }),
        body: JSON.stringify({ language })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          errorText(
            data.detail,
            "AI analysis could not be completed."
          )
        );
      }

      setReflectionAnalysisMessage(
        language === "hi"
          ? "आपकी व्यक्तिगत सीखने की जानकारी अपडेट हो गई है।"
          : "Your personalised learning insights have been updated."
      );
    } catch (error) {
      console.error("Reflection analysis failed:", error);

      setReflectionAnalysisMessage(
        language === "hi"
          ? "आपका अनुभव सुरक्षित है। व्यक्तिगत जानकारी अपडेट नहीं हो सकी। बाद में दोबारा सहेजकर प्रयास करें।"
          : "Your reflection is safe, but your learning insights could not be updated. You can try again later by saving your reflection again."
      );
    }
  }

  if (loading) {
    return (
      <main className="font-sans min-h-screen bg-[#F4FAFB] flex items-center justify-center">
        <p className="text-sm text-[#51607F]">{t.loading}</p>
      </main>
    );
  }

  // Signed in, but the progress could not be read: that is not a login problem.
  if (!teacherId && error) {
    return (
      <main className="font-sans min-h-screen bg-[#F4FAFB] text-[#081849] flex items-center justify-center p-5">
        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8 text-center max-w-md">
          <p role="alert" className="text-sm text-red-600">
            {language === "hi"
              ? "आपकी प्रगति लोड नहीं हो सकी। कृपया पेज रिफ्रेश करें।"
              : error}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2 bg-[#262671] border border-[#262671] text-white hover:bg-[#181850] rounded-lg"
          >
            {language === "hi" ? "फिर से प्रयास करें" : "Try Again"}
          </button>
        </div>
      </main>
    );
  }

  if (!teacherId) {
    return (
      <main className="font-sans min-h-screen bg-[#F4FAFB] flex items-center justify-center p-5">
        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8 text-center max-w-md">
          <h1 className="text-xl font-bold mb-3">{t.loginRequired}</h1>
          <p className="text-sm text-[#51607F]">{t.loginMessage}</p>
          <button
            onClick={() => router.push("/login")}
            className="mt-5 px-5 py-2 bg-[#262671] border border-[#262671] text-white hover:bg-[#181850] rounded-lg"
          >
            {t.goLogin}
          </button>
        </div>
      </main>
    );
  }

  return (
    <DashboardShell
      language={language}
      title={language === "hi" ? "पाठ्यक्रम" : "Course"}
      activePath="/learn"
      showChatWidget={false}
    >
      <button
        onClick={() => router.push("/learn")}
        className="text-sm font-semibold text-[#262671] mb-4"
      >
        {t.back}
      </button>

      <PageBanner
        eyebrow={displayCourse.category}
        title={displayCourse.title}
        text={displayCourse.description}
        meta={[
          language === "hi" ? summary?.hindiDuration ?? course.duration : course.duration,
          language === "hi" ? summary?.hindiLevel ?? displayCourse.level : displayCourse.level,
          `${course.lessons.length} ${language === "hi" ? "पाठ" : "Lessons"}`,
        ]}
      />

      <section className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 mt-6 mb-7">
        <div className="flex justify-between mb-3">
          <h2 className="font-semibold">{t.progress}</h2>
          <span className="text-sm font-semibold">{progress}%</span>
        </div>

        <div className="w-full bg-[#DCEBEE] rounded-full h-2">
          <div
            className="bg-[#262671] h-2 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="text-xs text-[#51607F] mt-2">
          {completedLessons.length} {t.of} {course.lessons.length} {t.completed}
        </p>

        {(homeworkByCourse[id] || formLinks[id]) &&
          (allLessonsDone ? (
            <a href="#homework" className="inline-block mt-3 text-sm font-semibold text-[#0A7FA6] underline">
              {language === "hi" ? "आपका गृहकार्य तैयार है ↓" : "Your homework is ready ↓"}
            </a>
          ) : (
            <p className="mt-3 text-sm font-semibold text-[#0A7FA6]">
              {language === "hi"
                ? "सभी पाठ पूरे करने पर गृहकार्य खुलेगा।"
                : "Homework unlocks when you complete all lessons."}
            </p>
          ))}
      </section>

      {displayCourse.summary && (
        <section className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 mb-7">
          <h2 className="font-bold text-lg mb-3">
            {language === "hi" ? "AI सारांश" : "AI summary"}
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-sm leading-6">
            {displayCourse.summary.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <aside className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 h-fit">
          <h2 className="font-bold text-lg mb-5">{t.lessons}</h2>

          <div className="space-y-2">
            {displayCourse.lessons.map((item, index) => (
              <button
                key={index}
                onClick={() => setActiveLesson(index)}
                disabled={reflectionSaving}
                className={`w-full text-left p-3 rounded-lg border text-sm transition disabled:opacity-60 ${
                  activeLesson === index
                    ? "bg-[#CFF1F5] border-[#262671]"
                    : "bg-white border-[#D3E6EA] hover:border-[#262671]"
                }`}
              >
                <p className="font-semibold">
                  {index + 1}. {item.title}
                </p>

                <div className="flex justify-between mt-2 text-xs text-[#51607F]">
                  <span>{course.lessons[index].duration}</span>
                  <span>
                    {completedLessons.includes(index)
                      ? language === "hi" ? "पूरा हुआ" : "Completed"
                      : language === "hi" ? "पाठ" : "Lesson"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="lg:col-span-2 bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-6 md:p-8">
          <p className="text-xs font-semibold text-[#0A7FA6] mb-3">
            {t.lesson} {activeLesson + 1} {t.of} {course.lessons.length}
          </p>

          <h2 className="text-2xl font-bold mb-5">
            {lesson.title}
          </h2>

          <iframe
            key={activeLesson}
            src={
              course.youtube
                ? `https://www.youtube.com/embed/${course.youtube}?start=${course.lessons[activeLesson].start ?? 0}`
                : "https://www.youtube.com/embed/videoseries?list=UUTzOLK5-WFysjx0Mu8X_W8g"
            }
            title={lesson.title}
            className="w-full aspect-video rounded-xl border border-[#D3E6EA] mb-7"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />

          <h3 className="text-lg font-bold mb-4">
            {t.points}
          </h3>

          <div className="space-y-4">
            {lesson.content.map((point, index) => (
              <div key={index} className="flex gap-3">
                <span className="w-6 h-6 shrink-0 rounded-full bg-[#CFF1F5] flex items-center justify-center text-xs font-bold">
                  {index + 1}
                </span>

                <p className="text-sm leading-6">{point}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 bg-[#F4FAFB] border border-[#D3E6EA] rounded-xl p-5">
            <h3 className="font-bold mb-3">
              {t.application}
            </h3>

            <p className="text-sm leading-6">
              {lesson.activity}
            </p>

            {lesson.questions && lesson.questions.length > 0 && (
              <LessonQuiz
                key={`${id}-${activeLesson}`}
                questions={lesson.questions}
                language={language}
              />
            )}

            <div className="mt-7 rounded-xl border border-[#D3E6EA] bg-[#F4FAFB] p-5">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 shrink-0 rounded-lg bg-[#CFF1F5] text-[#262671] flex items-center justify-center">
                  <Icon name="chat" />
                </span>
                <div>
                  <label htmlFor="experience" className="block font-bold">
                    {language === "hi" ? "आपका कक्षा अनुभव" : "Your classroom experience"}
                  </label>
                  <p className="text-xs text-[#51607F] mt-1">
                    {language === "hi"
                      ? "आपने क्या आज़माया, क्या काम आया और आगे क्या बदलेंगे? यह My Growth में सहेजा जाता है।"
                      : "What did you try, what worked and what will you change? It is saved in My Growth."}
                  </p>
                </div>
              </div>
            <textarea
              id="experience"
              value={reflection}
              onChange={(e) => {
                setReflection(e.target.value);
                setReflectionSaved(false);
                setReflectionError("");
              }}
              placeholder={t.placeholder}
              disabled={reflectionLoading || reflectionSaving}
              className="w-full mt-4 p-3 rounded-lg border border-[#D3E6EA] bg-white text-sm outline-none focus:border-[#262671] min-h-28 disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
              <div className="text-xs">
                {reflectionLoading && (
                  <span className="text-[#081849]">
                    {t.loadingReflection}
                  </span>
                )}

                {reflectionSaved && !reflectionLoading && (
                  <span className="text-green-700">
                    {t.reflectionSaved}
                  </span>
                )}

                {reflectionAnalysisMessage && (
                <p className="mt-1 text-xs text-[#5F3475]">
                  {reflectionAnalysisMessage}
                </p>
              )}

                {reflectionError && (
                  <span className="text-red-600">
                    {reflectionError}
                  </span>
                )}
              </div>

              <button
                onClick={saveReflection}
                disabled={reflectionLoading || reflectionSaving}
                className="px-5 py-2.5 bg-[#262671] border border-[#262671] text-white font-semibold hover:bg-[#181850] rounded-lg text-sm shadow-sm disabled:opacity-50"
              >
                {reflectionSaving
                  ? t.savingReflection
                  : t.saveReflection}
              </button>
            </div>
            </div>
          </div>

          {error && (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          )}

          <div className="flex justify-between items-center mt-8 pt-5 border-t border-[#D3E6EA] gap-3">
            <button
              onClick={() => {
                setActiveLesson(Math.max(0, activeLesson - 1));
              }}
              disabled={activeLesson === 0 || saving || reflectionSaving}
              className="px-4 py-2 border border-[#D3E6EA] rounded-lg text-sm hover:bg-[#CFF1F5] disabled:opacity-40"
            >
              {t.previous}
            </button>

            <button
              onClick={markCompleted}
              disabled={
                completedLessons.includes(activeLesson) ||
                saving ||
                reflectionSaving
              }
              className="px-5 py-2 bg-[#262671] border border-[#262671] text-white hover:bg-[#181850] rounded-lg text-sm disabled:opacity-50"
            >
              {saving
                ? t.saving
                : completedLessons.includes(activeLesson)
                  ? t.completedButton
                  : activeLesson === course.lessons.length - 1
                    ? t.completeCourse
                    : t.markComplete}
            </button>
          </div>
        </section>
      </div>

      {allLessonsDone && <HomeworkMedia key={`media-${id}`} courseId={id} language={language} />}

      {allLessonsDone && formLinks[id] && (
        <section id="homework" className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-6 mt-6">
          <h2 className="text-xl font-bold mb-2">{language === "hi" ? "गृहकार्य" : "Homework"}</h2>
          <p className="text-sm mb-4">
            {language === "hi" ? "Google Form में अपना गृहकार्य जमा करें।" : "Submit your homework in the Google Form."}
          </p>
          <a href={formLinks[id]} target="_blank" rel="noopener noreferrer" className="inline-block px-5 py-2.5 rounded-lg bg-[#262671] text-white text-sm font-semibold">
            {language === "hi" ? "गृहकार्य फ़ॉर्म खोलें" : "Open homework form"} →
          </a>
        </section>
      )}

      {allLessonsDone && (
        <HomeworkSection
          key={id}
          courseId={id}
          teacherId={teacherId}
          language={language}
        />
      )}
    </DashboardShell>
  );
}
