
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

import { courses } from "../lib/courses";
import { useCustomModules } from "../lib/customModules";
import DashboardShell from "../components/DashboardShell";
import PageBanner from "../components/PageBanner";
import Icon from "../components/Icon";
import { useLanguage } from "../lib/preferences";

type TeacherProfile = {
  full_name: string | null;
  profile_completed: boolean;
  state: string | null;
  school_type: string | null;
  teaching_experience: string | null;
  classes_taught: string[] | null;
  subjects_taught: string[] | null;
  interests: string[] | null;
  classroom_challenges: string[] | null;
  preferred_language: string | null;
};

type ProgressRecord = {
  course_id: string;
  completed_lessons: string[] | null;
};

type ReflectionRecord = {
  course_id: string;
  reflection: string;
};

type LearningInsights = {
  strengths: string[] | null;
  classroom_challenges: string[] | null;
  learning_interests: string[] | null;
  learning_needs: string[] | null;
  preferred_strategies: string[] | null;
  overall_insight: string | null;
};

const courseKeywords: Record<number, string[]> = {
  1: [
    "activity", "activities", "engagement", "participation",
    "interactive", "experiential", "गतिविधि", "भागीदारी",
    "रुचि", "सहभागिता",
  ],
  2: [
    "inclusive", "inclusion", "different levels", "diverse",
    "learning needs", "individual", "समावेशी", "विविध",
    "अलग-अलग स्तर", "विशेष आवश्यकता",
  ],
  3: [
    "creative", "creativity", "difficult concepts", "explanation",
    "teaching methods", "conceptual", "रचनात्मक", "कठिन अवधारणा",
    "समझाना", "शिक्षण विधि",
  ],
  4: [
    "large classroom", "classroom management", "class management",
    "resources", "discipline", "बड़ी कक्षा", "कक्षा प्रबंधन",
    "अनुशासन", "सीमित संसाधन",
  ],
  5: [
    "digital", "technology", "ai", "computer", "online",
    "digital tools", "डिजिटल", "तकनीक", "कंप्यूटर",
  ],
  6: [
    "reflection", "reflective", "self improvement", "professional",
    "growth", " चिंतन", "आत्मचिंतन", "व्यावसायिक विकास",
  ],
};

export default function Home() {
  const { version: modulesVersion } = useCustomModules();
  const router = useRouter();

  const language = useLanguage();
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [progressRecords, setProgressRecords] = useState<ProgressRecord[]>([]);
  const [reflections, setReflections] = useState<ReflectionRecord[]>([]);
  const [insights, setInsights] = useState<LearningInsights | null>(null);
  const [loading, setLoading] = useState(true);

  const hi = language === "hi";


  // Load teacher profile, progress, reflections and evolving insights.
  useEffect(() => {
    let active = true;

    async function loadDashboard() {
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
        insightsResult,
      ] = await Promise.all([
        supabase
          .from("teacher_profiles")
          .select(`
            full_name,
            profile_completed,
            state,
            school_type,
            teaching_experience,
            classes_taught,
            subjects_taught,
            interests,
            classroom_challenges,
            preferred_language
          `)
          .eq("id", userId)
          .maybeSingle(),

        supabase
          .from("course_progress")
          .select("course_id, completed_lessons")
          .eq("teacher_id", userId),

        supabase
          .from("lesson_reflections")
          .select("course_id, reflection")
          .eq("teacher_id", userId),

        supabase
          .from("teacher_learning_insights")
          .select(
            "strengths, classroom_challenges, learning_interests, learning_needs, preferred_strategies, overall_insight"
          )
          .eq("teacher_id", userId)
          .maybeSingle(),
      ]);

      if (!active) return;

      if (profileResult.error) {
        console.error("Profile loading error:", profileResult.error.message);
      }

      if (progressResult.error) {
        console.error("Progress loading error:", progressResult.error.message);
      }

      if (reflectionResult.error) {
        console.error("Reflection loading error:", reflectionResult.error.message);
      }

      if (insightsResult.error) {
        console.error("Learning insights loading error:", insightsResult.error.message);
      }

      setTeacher(
  profileResult.data || {
    full_name: authData.user.email || "Teacher",
    profile_completed: false,
    state: null,
    school_type: null,
    teaching_experience: null,
    classes_taught: [],
    subjects_taught: [],
    interests: [],
    classroom_challenges: [],
    preferred_language: null,
  }
);

setProgressRecords(progressResult.data ?? []);

setReflections(
  (reflectionResult.data ?? []).filter(
    (item) => item.reflection?.trim()
  )
);

setInsights(insightsResult.data ?? null);

setLoading(false);
    }

    loadDashboard();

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

  // Calculate valid completed lessons for each course.
  const getCompleted = (courseId: string) => {
    const record = progressRecords.find(
      (item) => item.course_id === courseId
    );

    const course = courses.find(
      (item) => String(item.id) === courseId
    );

    if (!course) return 0;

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

    return validLessons.size;
  };

  const coursesStarted = courses.filter((course) => {
    const id = String(course.id);

    return (
      progressRecords.some((item) => item.course_id === id) ||
      reflections.some((item) => item.course_id === id)
    );
  });

  const totalLessons = courses.reduce(
  (total, course) => total + course.lessons,
  0
);

const completedLessons = courses.reduce(
  (total, course) => total + getCompleted(String(course.id)),
  0
);

const overallProgress = totalLessons > 0
  ? Math.round((completedLessons / totalLessons) * 100)
  : 0;

  const coursesCompleted = courses.filter((course) => {
    return (
      course.lessons > 0 &&
      getCompleted(String(course.id)) >= course.lessons
    );
  });

 // Build a combined profile from registration and learning insights.
const learningProfile = useMemo(() => {
  const profileDetails = [
    ...(teacher?.interests ?? []),
    ...(teacher?.classroom_challenges ?? []),
    ...(teacher?.classes_taught ?? []),
    ...(teacher?.subjects_taught ?? []),
    teacher?.school_type ?? "",
    teacher?.teaching_experience ?? "",
  ];

  const evolvingInsights = insights
    ? [
        ...(insights.strengths ?? []),
        ...(insights.classroom_challenges ?? []),
        ...(insights.learning_interests ?? []),
        ...(insights.learning_needs ?? []),
        ...(insights.preferred_strategies ?? []),
        insights.overall_insight ?? "",
      ]
    : [];

  return {
    interests: (teacher?.interests ?? []).join(" ").toLowerCase(),
    challenges: (teacher?.classroom_challenges ?? []).join(" ").toLowerCase(),
    context: profileDetails.join(" ").toLowerCase(),
    insights: evolvingInsights.join(" ").toLowerCase(),
    insightInterests: (insights?.learning_interests ?? []).join(" ").toLowerCase(),
    insightChallenges: (insights?.classroom_challenges ?? []).join(" ").toLowerCase(),
    insightNeeds: (insights?.learning_needs ?? []).join(" ").toLowerCase(),
    insightStrategies: (insights?.preferred_strategies ?? []).join(" ").toLowerCase(),
    strengths: (insights?.strengths ?? []).join(" ").toLowerCase(),
  };
}, [teacher, insights]);

// Count how many keywords match a piece of information.
const countMatches = (text: string, keywords: string[]) => {
  return keywords.filter((keyword) =>
    text.includes(keyword.toLowerCase())
  ).length;
};

// Explain why a course is relevant to the teacher.
const getRecommendationReason = (
  course: (typeof courses)[number]
) => {
  const keywords = courseKeywords[course.id] ?? [course.title, course.category];

  const challengeText = [
    learningProfile.challenges,
    learningProfile.insightChallenges,
    learningProfile.insightNeeds,
  ].join(" ");

  const interestText = [
    learningProfile.interests,
    learningProfile.insightInterests,
    learningProfile.insightStrategies,
  ].join(" ");

  if (countMatches(challengeText, keywords) > 0) {
    return hi
      ? "आपकी कक्षा की चुनौतियों को ध्यान में रखकर सुझाया गया।"
      : "Suggested based on the challenges you face in your classroom.";
  }

  if (countMatches(interestText, keywords) > 0) {
    return hi
      ? "आपकी सीखने की रुचियों के आधार पर सुझाया गया।"
      : "Suggested based on your learning interests.";
  }

  return hi
    ? "आपके व्यावसायिक विकास के लिए सुझाया गया।"
    : "Suggested to support your professional growth.";
};
// Rank courses using registration details, evolving insights and learning behaviour.
// Recommend only courses the teacher has not started or completed.
const recommendedCourses = useMemo(() => {
  const scored = courses
    .filter((course) => {
      const id = String(course.id);

      const alreadyStarted = coursesStarted.some(
        (started) => started.id === course.id
      );

      const alreadyCompleted =
        course.lessons > 0 &&
        getCompleted(id) >= course.lessons;

      return !alreadyStarted && !alreadyCompleted;
    })
    .map((course) => {
      const keywords = courseKeywords[course.id] ?? [course.title, course.category];

      const score =
        countMatches(learningProfile.interests, keywords) * 4 +
        countMatches(learningProfile.challenges, keywords) * 3 +
        countMatches(learningProfile.insightInterests, keywords) * 4 +
        countMatches(learningProfile.insightChallenges, keywords) * 3 +
        countMatches(learningProfile.insightNeeds, keywords) * 3 +
        countMatches(learningProfile.insightStrategies, keywords) * 2 +
        countMatches(learningProfile.strengths, keywords) +
        countMatches(learningProfile.insights, keywords);

      return { course, score };
    });

  return scored
    .sort((a, b) => b.score - a.score || a.course.id - b.course.id)
    .slice(0, 3)
    .map((item) => item.course);
}, [learningProfile, coursesStarted, progressRecords, modulesVersion]);


  // Find the most useful next step.
  const nextCourse = useMemo(() => {
    // First continue an unfinished course.
    const unfinished = coursesStarted
      .map((course) => ({
        course,
        completed: getCompleted(String(course.id)),
      }))
      .filter(
        (item) =>
          item.completed < item.course.lessons
      )
      .sort((a, b) => {
        const aProgress = a.course.lessons
          ? a.completed / a.course.lessons
          : 0;
        const bProgress = b.course.lessons
          ? b.completed / b.course.lessons
          : 0;

        return bProgress - aProgress;
      });

    if (unfinished.length > 0) {
      return unfinished[0].course;
    }

    return recommendedCourses[0] ?? null;
  }, [coursesStarted, progressRecords, reflections, recommendedCourses, modulesVersion]);
  // Identify whether the next course has already been started.
const nextCourseStarted = nextCourse
  ? coursesStarted.some((course) => course.id === nextCourse.id)
  : false;

const nextCourseCompletedLessons = nextCourse
  ? getCompleted(String(nextCourse.id))
  : 0;

const nextCourseProgress = nextCourse && nextCourse.lessons > 0
  ? Math.round(
      (nextCourseCompletedLessons / nextCourse.lessons) * 100
    )
  : 0;
  // Select the most relevant available learning insight.
const personalizedInsight =
  insights?.overall_insight?.trim() ||
  insights?.learning_needs?.[0] ||
  insights?.classroom_challenges?.[0] ||
  insights?.learning_interests?.[0] ||
  null;
  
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
  title={hi ? "आपका डैशबोर्ड" : "My Dashboard"}
  activePath="/"
>
  <PageBanner
    eyebrow={hi ? "वापसी पर स्वागत है!" : "WELCOME BACK!"}
    title={teacher?.full_name || (hi ? "शिक्षक" : "Teacher")}
    text={
      personalizedInsight
        ? personalizedInsight
        : hi
          ? "आपकी सीखने की यात्रा आपके कक्षा के अनुभवों के साथ आगे बढ़ रही है।"
          : "Your learning journey is growing with your classroom experiences."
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

      {/* NEXT STEP */}

      <section className="mt-9">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[#081849]">
            {hi ? "आपका अगला कदम" : "Your Next Step"}
          </h2>
          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "अपनी सीखने की यात्रा को आगे बढ़ाएँ।"
              : "A useful next step in your learning journey."}
          </p>
        </div>

        {nextCourse ? (
          <div className="bg-white border border-[#0A7FA6] rounded-xl shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              {nextCourse.youtube ? (
                <img src={`https://i.ytimg.com/vi/${nextCourse.youtube}/hqdefault.jpg`} alt="" className="w-full sm:w-44 shrink-0 aspect-video object-cover rounded-xl" />
              ) : (
                <div className="w-12 h-12 shrink-0 rounded-xl bg-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
                  <Icon name="book" />
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-[#0A7FA6] uppercase tracking-wide">
                  {nextCourseStarted
                ? hi
                  ? "अपनी सीख जारी रखें"
                  : "CONTINUE YOUR LEARNING"
                : hi
                  ? "आपके लिए अगला सुझाया गया कोर्स"
                  : "YOUR RECOMMENDED NEXT COURSE"}
                              </p>

                <h3 className="text-lg font-bold text-[#081849] mt-1">
                  {hi ? nextCourse.hindi : nextCourse.title}
                </h3>

                <p className="text-sm text-[#51607F] mt-2">
                  {hi
                    ? nextCourse.hindiDescription
                    : nextCourse.description}
                </p>
                {nextCourseStarted ? (
  <div className="mt-3 max-w-md">
    <div className="flex justify-between text-xs text-[#51607F] mb-2">
      <span>
        {hi ? "कोर्स की प्रगति" : "Course progress"}
      </span>
      <span className="font-semibold text-[#262671]">
        {nextCourseProgress}%
      </span>
    </div>

    <div className="h-2 bg-[#DCEBEE] rounded-full overflow-hidden">
      <div
        className="h-full bg-[#262671] rounded-full transition-all"
        style={{ width: `${nextCourseProgress}%` }}
      />
    </div>

    <p className="text-xs text-[#51607F] mt-2">
      {nextCourseCompletedLessons} / {nextCourse.lessons}{" "}
      {hi ? "पाठ पूरे हुए" : "lessons completed"}
    </p>
  </div>
) : (
  <p className="text-xs text-[#0A7FA6] mt-3 font-medium">
    {getRecommendationReason(nextCourse)}
  </p>
)}
              </div>
            </div>

            <button
              onClick={() => router.push(`/course/${nextCourse.id}`)}
              className="bg-[#262671] text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-[#181850] shrink-0"
            >
              {hi ? "कोर्स खोलें" : "Open Course"} →
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#D3E6EA] rounded-xl p-6">
            <p className="font-semibold text-[#081849]">
              {hi
                ? "आपने सभी उपलब्ध कोर्स पूरे कर लिए हैं!"
                : "You've completed all available courses!"}
            </p>
            <p className="text-sm text-[#51607F] mt-2">
              {hi
                ? "अपनी सीख को कक्षा में आज़माएँ और अपने अनुभव दर्ज करें।"
                : "Apply what you've learned in your classroom and record your experiences."}
            </p>
          </div>
        )}
      </section>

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

      {/* REAL LEARNING STATISTICS */}

      <section className="mt-9">
        <h2 className="text-xl font-bold mb-5 text-[#081849]">
          {hi ? "आपकी सीखने की प्रगति" : "Your Learning Progress"}
        </h2>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
  <p className="text-sm text-[#51607F]">
    {hi ? "शुरू किए गए कोर्स" : "Courses Started"}
  </p>

  <p className="text-3xl font-bold mt-3 text-[#081849]">
    {coursesStarted.length}
  </p>

  <p className="text-xs text-[#51607F] mt-2">
    {hi
      ? `${courses.length} उपलब्ध कोर्स में से`
      : `Out of ${courses.length} available courses`}
  </p>

  <div className="mt-4">
    <div className="flex justify-between text-xs text-[#51607F] mb-2">
      <span>{hi ? "कुल पाठ पूरे हुए" : "Overall lesson progress"}</span>
      <span className="font-semibold text-[#262671]">
        {overallProgress}%
      </span>
    </div>

    <div className="h-2 bg-[#DCEBEE] rounded-full overflow-hidden">
      <div
        className="h-full bg-[#262671] rounded-full transition-all"
        style={{ width: `${overallProgress}%` }}
      />
    </div>

    <p className="text-xs text-[#51607F] mt-2">
      {completedLessons} / {totalLessons} {hi ? "पाठ पूरे हुए" : "lessons completed"}
    </p>
  </div>
</div>

          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#51607F]">
              {hi ? "पूरे किए गए कोर्स" : "Courses Completed"}
            </p>
            <p className="text-3xl font-bold mt-3 text-[#081849]">
              {coursesCompleted.length}
            </p>
            <p className="text-xs text-[#51607F] mt-2">
              {hi ? "सफलतापूर्वक पूरे किए" : "Successfully completed"}
            </p>
          </div>

          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5">
            <p className="text-sm text-[#51607F]">
              {hi ? "कक्षा चिंतन" : "Classroom Reflections"}
            </p>
            <p className="text-3xl font-bold mt-3 text-[#081849]">
              {reflections.length}
            </p>
            <p className="text-xs text-[#51607F] mt-2">
              {hi
                ? "सहेजे गए कक्षा अनुभव"
                : "Classroom experiences recorded"}
            </p>
          </div>
        </div>
      </section>

      {/* PERSONALIZED RECOMMENDATIONS */}

      <section className="mt-9">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#081849]">
            {hi ? "आपके लिए सुझाया गया" : "Recommended for You"}
          </h2>

          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "आपकी सीखने की रुचियों और कक्षा के अनुभवों के आधार पर।"
              : "Based on your learning interests and classroom experiences."}
          </p>
        </div>

        {recommendedCourses.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-5">
            {recommendedCourses.map((course) => {
              const completed = getCompleted(String(course.id));
              const progress = course.lessons > 0
                ? Math.round((completed / course.lessons) * 100)
                : 0;

              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => router.push(`/course/${course.id}`)}
                  className="text-left bg-white rounded-xl border border-[#D3E6EA] overflow-hidden hover:border-[#0A7FA6] hover:shadow-md transition"
                >
                  {course.youtube ? (
                    <img src={`https://i.ytimg.com/vi/${course.youtube}/hqdefault.jpg`} alt="" loading="lazy" className="w-full aspect-video object-cover" />
                  ) : (
                    <div className="h-28 bg-gradient-to-br from-[#CFF1F5] to-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
                      <Icon name="book" className="w-10 h-10" />
                    </div>
                  )}

                  <div className="p-5">
                    <h3 className="font-semibold text-[#081849]">
                      {hi ? course.hindi : course.title}
                    </h3>

                    <p className="text-xs text-[#51607F] mt-2">
                      {hi
                        ? course.hindiDescription
                        : course.description}
                    </p>
                    <p className="text-xs text-[#0A7FA6] mt-3 font-medium">
                      {getRecommendationReason(course)}
                    </p>
                    <div className="mt-4 bg-[#DCEBEE] h-1.5 rounded-full">
                      <div
                        className="bg-[#262671] h-1.5 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <p className="text-xs text-[#51607F] mt-2">
                      {progress > 0
                        ? hi
                          ? `${progress}% पूरा हुआ`
                          : `${progress}% completed`
                        : hi
                          ? "अभी शुरू नहीं किया"
                          : "Not started yet"}
                    </p>

                    <span className="block text-xs font-semibold text-[#262671] mt-4">
                      {hi ? "कोर्स देखें" : "Explore Course"} →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-[#D3E6EA] rounded-xl p-6">
            <p className="text-sm text-[#51607F]">
              {hi
                ? "अभी कोई नया कोर्स सुझाने के लिए उपलब्ध नहीं है।"
                : "There are no new courses to recommend right now."}
            </p>
          </div>
        )}
      </section>

      {/* MY GROWTH LINK */}

      <section className="mt-9 bg-[#EAF4F6] border border-[#D3E6EA] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-[#081849]">
            {hi ? "अपनी पूरी विकास यात्रा देखें" : "Explore Your Growth Journey"}
          </h2>
          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "अपनी प्रगति, चिंतन और सहेजी गई शिक्षण सामग्री देखें।"
              : "Review your progress, classroom reflections and saved teaching resources."}
          </p>
        </div>

        <button
          onClick={() => router.push("/my-growth")}
          className="bg-[#262671] text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-[#181850] shrink-0"
        >
          {hi ? "मेरी प्रगति देखें" : "View My Growth"} →
        </button>
      </section>
    </DashboardShell>
  );
}
