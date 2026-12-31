
"use client";
import { useRef } from "react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { courses, categories } from "../../lib/courses";
import { courseData, hindiCourseData } from "../../lib/courseContent";
import { API_URL, authHeaders, errorText } from "../../lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { supabase } from "../../lib/supabase";
import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";
import Icon from "../../components/Icon";
import { useLanguage } from "../../lib/preferences";

type ReflectionRecord = {
  course_id: string;
  lesson_index: number;
  reflection: string;
  updated_at: string;
};

type LearningInsights = {
  strengths: string[];
  classroom_challenges: string[];
  learning_interests: string[];
  learning_needs: string[];
  preferred_strategies: string[];
  overall_insight: string | null;
  updated_at: string;
};

type TeacherProfile = {
  interests: string[] | null;
  classroom_challenges: string[] | null;
  classes_taught: string[] | null;
  subjects_taught: string[] | null;
};

type CourseProgress = {
  course_id: string;
  completed_lessons: number[];
};


export default function LearnPage() {
	const router = useRouter();
	const summaryRef = useRef<HTMLElement | null>(null);
	const language = useLanguage();
	const [summaryCourseId, setSummaryCourseId] = useState<number | null>(null);
	const [summaryContent, setSummaryContent] = useState("");
	const [summaryLoading, setSummaryLoading] = useState(false);
	const [summaryError, setSummaryError] = useState("");

	const [category, setCategory] = useState("All");
	const [search, setSearch] = useState("");
	const [reflections, setReflections] = useState<ReflectionRecord[]>([]);
	const [learningInsights, setLearningInsights] = useState<LearningInsights | null>(null);
	const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
	const [courseProgress, setCourseProgress] = useState<CourseProgress[]>([]);
	const [reflectionDataLoading, setReflectionDataLoading] = useState(true);
	const [reflectionDataError, setReflectionDataError] = useState("");
	const hi = language === "hi";


	useEffect(() => {
  let isMounted = true;

  async function loadReflectionData() {
    setReflectionDataLoading(true);
    setReflectionDataError("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      if (isMounted) {
        setReflectionDataLoading(false);
      }
      return;
    }

    const userId = authData.user.id;
	const [profileResult, progressResult] = await Promise.all([
  supabase
    .from("teacher_profiles")
    .select("interests, classroom_challenges, classes_taught, subjects_taught")
    .eq("id", userId)
    .maybeSingle(),

  supabase
    .from("course_progress")
    .select("course_id, completed_lessons")
    .eq("teacher_id", userId),
]);

    const [reflectionResult, insightResult] = await Promise.all([
      supabase
        .from("lesson_reflections")
        .select("course_id,lesson_index,reflection,updated_at")
        .eq("teacher_id", userId)
        .order("updated_at", { ascending: false }),

      supabase
        .from("teacher_learning_insights")
        .select("*")
        .eq("teacher_id", userId)
        .maybeSingle()
    ]);

    if (!isMounted) return;

    if (reflectionResult.error || insightResult.error) {
      console.error(
        "Could not load reflection data:",
        reflectionResult.error || insightResult.error
      );

      setReflectionDataError(
        hi
          ? "आपकी सीखने की जानकारी लोड नहीं हो सकी।"
          : "Your reflection information could not be loaded."
      );
    } else {
      setReflections(
        (reflectionResult.data || []).filter(
          (item: ReflectionRecord) => item.reflection?.trim()
        )
      );

      setLearningInsights(insightResult.data as LearningInsights | null);
    }
setTeacherProfile(profileResult.data as TeacherProfile | null);

setCourseProgress(
  (progressResult.data || []).map((item) => ({
    course_id: String(item.course_id),
    completed_lessons: item.completed_lessons || [],
  }))
);
    setReflectionDataLoading(false);
  }

  loadReflectionData();

  return () => {
    isMounted = false;
  };
}, [hi]);
	// Generate an AI summary using the actual course lesson content.
	const generateCourseSummary = async (courseId: number) => {
	
		setSummaryCourseId(courseId);
		setSummaryContent("");
		setSummaryError("");
		setSummaryLoading(true);
		
		try {
			const selectedCourse =
				language === "hi"
					? hindiCourseData[String(courseId)]
					: courseData[String(courseId)];

			if (!selectedCourse) {
				throw new Error("Course content could not be found.");
			}

			const lessonMaterial = selectedCourse.lessons
				.map(
					(lesson, index) =>
						`Lesson ${index + 1}: ${lesson.title}\n` +
						`${lesson.content.join(" ")}\n` +
						`Classroom application: ${lesson.activity}`
				)
				.join("\n\n")
				.slice(0, 1300);

			const prompt =
				`Create a concise, practical summary of this teacher-learning course: ` +
				`${selectedCourse.title}.\n\n` +
				`Use these actual lesson materials:\n${lessonMaterial}\n\n` +
				`Include: 1. Main ideas 2. Important teaching strategies ` +
				`3. Practical classroom applications. ` +
				`Use simple language, clear headings and bullet points. ` +
				`Reply entirely in ${language === "hi" ? "Hindi" : "English"}.`;

			const response = await fetch(`${API_URL}/chat`, {
				method: "POST",
				headers: await authHeaders({ required: true }),
				body: JSON.stringify({
					messages: [{ role: "user", content: prompt }],
					language,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				throw new Error(
					errorText(data.detail, "Unable to generate the course summary.")
				);
			}

			setSummaryContent(data.reply || "No summary was returned.");
			requestAnimationFrame(() => {
	requestAnimationFrame(() => {
		summaryRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "start",
		});
	});
});
		} catch (error) {
			setSummaryError(
				error instanceof Error
					? error.message
					: "Something went wrong. Please try again."
			);
		} finally {
			setSummaryLoading(false);
		}
	};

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

	// Connect teacher needs and interests to relevant courses.
const needToCourseMap = [
  {
    keywords: [
      "engagement", "student engagement", "participation",
      "activity-based learning", "experiential learning",
      "interactive learning", "गतिविधि", "भागीदारी"
    ],
    courses: [1, 3],
    weight: 3,
  },
  {
    keywords: [
      "different levels", "learning differences",
      "inclusive education", "diverse learners",
      "individual learning needs", "समावेशी", "विभिन्न स्तर"
    ],
    courses: [2],
    weight: 4,
  },
  {
    keywords: [
      "difficult concepts", "concept explanation",
      "creative teaching methods", "subject knowledge",
      "conceptual understanding", "कठिन अवधारणाएँ"
    ],
    courses: [3, 1],
    weight: 3,
  },
  {
    keywords: [
      "large classrooms", "large class",
      "classroom management", "class management",
      "limited resources", "कक्षा प्रबंधन", "बड़ी कक्षाएँ"
    ],
    courses: [4, 1],
    weight: 4,
  },
  {
    keywords: [
      "ai tools", "digital tools", "digital teaching",
      "technology", "computer", "online tools",
      "डिजिटल", "तकनीकी"
    ],
    courses: [5],
    weight: 4,
  },
  {
    keywords: [
      "assessment", "evaluation", "student assessment",
      "reflective teaching", "professional development",
      "self improvement", "मूल्यांकन", "चिंतन"
    ],
    courses: [6],
    weight: 3,
  },
];

// Calculate how strongly each course matches the teacher's needs.
const getCourseScore = (course: (typeof courses)[number]) => {
  let score = 0;

  const profileSignals = [
    ...(teacherProfile?.interests || []),
  ];

  const challengeSignals = [
    ...(teacherProfile?.classroom_challenges || []),
  ];

  const insightSignals = [
    ...(learningInsights?.learning_interests || []),
    ...(learningInsights?.preferred_strategies || []),
  ];

  const learningNeedSignals = [
    ...(learningInsights?.classroom_challenges || []),
    ...(learningInsights?.learning_needs || []),
  ];

  const strengthSignals = [
    ...(learningInsights?.strengths || []),
  ];

  const overallInsight = learningInsights?.overall_insight || "";

  const sources = [
    { signals: profileSignals, weight: 3 },
    { signals: challengeSignals, weight: 4 },
    { signals: insightSignals, weight: 3 },
    { signals: learningNeedSignals, weight: 4 },
    { signals: strengthSignals, weight: 1 },
  ];

  const matches = (text: string, keywords: string[]) => {
    const normalized = text.toLowerCase().trim();

    return keywords.some((keyword) =>
      normalized.includes(keyword.toLowerCase())
    );
  };

  needToCourseMap.forEach((mapping) => {
    // Video modules are matched by category instead of by number.
    const categoryIds: Record<string, number> = {
      "Teaching Methods": 1,
      "Inclusive Education": 2,
      "Classroom Strategies": 4,
      "Digital Teaching": 5,
      "Professional Development": 6,
    };
    const key = course.id > 100 ? categoryIds[course.category] : course.id;
    if (!mapping.courses.includes(key)) return;

    sources.forEach((source) => {
      const matched = source.signals.some((signal) =>
        matches(signal, mapping.keywords)
      );

      if (matched) {
        score += mapping.weight * source.weight;
      }
    });

    if (matches(overallInsight, mapping.keywords)) {
      score += mapping.weight;
    }
  });

  return score;
};

const getCompletedCount = (courseId: number) =>
  courseProgress.find((progress) => progress.course_id === String(courseId))
    ?.completed_lessons.length ?? 0;

const isCourseInProgress = (course: (typeof courses)[number]) =>
  getCompletedCount(course.id) > 0;

// Identify courses already in progress.
const continueCourses = filteredCourses.filter(isCourseInProgress);

// Recommend relevant courses that the teacher has not started.
const recommendedCourses = filteredCourses
  .filter(
    (course) =>
      getCompletedCount(course.id) === 0 &&
      getCourseScore(course) > 0
  )
  .sort((a, b) => getCourseScore(b) - getCourseScore(a));

// Keep remaining courses available for exploration.
const exploreCourses = filteredCourses.filter(
  (course) =>
    !isCourseInProgress(course) &&
    !recommendedCourses.some((recommended) => recommended.id === course.id)
);

const courseRows = [
  {
    title: hi ? "आपकी सीख जारी रखें" : "Continue Learning",
    courses: continueCourses,
  },
  {
    title: hi ? "आपकी आवश्यकताओं के अनुसार" : "Recommended for Your Needs",
    courses: recommendedCourses,
  },
  {
    title: hi ? "सभी पाठ्यक्रम देखें" : "Explore All Courses",
    courses: exploreCourses,
  },
];

	// Course card
	// A plain function, not a component: a component declared here would be
	// rebuilt on every render and the rows would lose their scroll position.
	function renderCourseCard(course: (typeof courses)[number]) {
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
				className="min-w-[235px] max-w-[235px] sm:min-w-[260px] sm:max-w-[260px] bg-white border border-[#D3E6EA] rounded-xl overflow-hidden cursor-pointer hover:shadow-md transition focus:outline-none focus:ring-2 focus:ring-[#262671]"
			>
				<div className="h-28 bg-gradient-to-br from-[#CFF1F5] to-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
					<Icon name="book" className="w-10 h-10" />
				</div>

				<div className="p-5">
					<span className="text-xs font-semibold text-[#081849] bg-[#CFF1F5] border border-[#D3E6EA] px-2 py-1 rounded">
						{hi ? course.hindiCategory : course.category}
					</span>

					<h3 className="font-semibold text-[#081849] mt-3 min-h-12">
						{hi ? course.hindi : course.title}
					</h3>

					<p className="text-xs text-[#51607F] leading-5 mt-2 min-h-10">
						{hi ? course.hindiDescription : course.description}
					</p>

					<p className="text-xs text-[#51607F] mt-3">
						{hi
							? `${course.hindiLevel} · ${course.hindiDuration} · ${course.hindiTag}`
							: `${course.level} · ${course.duration} · ${course.tag}`}
					</p>

					<span className="block text-xs font-semibold text-[#262671] mt-3">
						{hi ? "पाठ्यक्रम देखें" : "Explore Course"} →
					</span>

					<button
						type="button"
						onClick={(event) => {
							event.stopPropagation();
							void generateCourseSummary(course.id);
						}}
						onKeyDown={(event) => event.stopPropagation()}
						disabled={summaryLoading && summaryCourseId === course.id}
						className="w-full mt-4 px-3 py-2 rounded-lg border border-[#262671] text-[#262671] text-xs font-semibold hover:bg-[#F0F0FA] transition disabled:opacity-60"
					>
						{summaryLoading && summaryCourseId === course.id
							? hi
								? "सारांश तैयार हो रहा है..."
								: "Generating summary..."
							: hi
								? "AI से सारांश देखें"
								: "AI Summary"}
					</button>
				</div>
			</article>
		);
	}

	const summaryCourse = courses.find(
		(course) => course.id === summaryCourseId
	);

	return (
		<DashboardShell
			language={language}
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

			{/* SEARCH AND FILTER */}

			<section className="mt-8">
				<input
					type="text"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					placeholder={
						hi ? "पाठ्यक्रम या विषय खोजें..." : "Search courses or topics..."
					}
					className="w-full bg-white border border-[#D3E6EA] rounded-xl shadow-sm px-4 py-3 text-sm text-[#081849] outline-none focus:border-[#262671]"
				/>

				<div className="flex flex-wrap gap-2 mt-4">
					{categories.map((item) => (
						<button
							key={item}
							onClick={() => setCategory(item)}
							aria-pressed={category === item}
							className={`px-4 py-2 rounded-lg text-sm border transition ${
								category === item
									? "bg-[#262671] border-[#262671] text-white"
									: "bg-white border-[#D3E6EA] text-[#081849] hover:border-[#262671]"
							}`}
						>
							{item === "All"
								? hi
									? "सभी"
									: "All"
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

			{/* HORIZONTAL COURSE ROWS */}

			<section className="mt-8 scroll-mt-32" id="course-list">
				<div className="flex justify-between items-center mb-5">
					<div>
						<h2 className="text-xl font-bold text-[#081849]">
							{hi ? "आपके लिए उपलब्ध पाठ्यक्रम" : "Explore Courses"}
						</h2>
					</div>
					<span className="text-xs text-[#51607F]">
						{filteredCourses.length} {hi ? "पाठ्यक्रम" : "courses"}
					</span>
				</div>

				{filteredCourses.length === 0 ? (
					<div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8 text-center">
						{hi ? "कोई पाठ्यक्रम नहीं मिला।" : "No courses found."}
					</div>
				) : (
					<div className="space-y-8">
						{courseRows.map(
							(row) =>
								row.courses.length > 0 && (
									<div key={row.title}>
										<h3 className="text-lg font-semibold text-[#081849] mb-4">
											{row.title}
										</h3>

										<div className="flex gap-5 overflow-x-auto pb-4">
											{row.courses.map((course) => (
												renderCourseCard(course)
											))}
										</div>
									</div>
								)
						)}
					</div>
				)}
			</section>
			
			{/* MY REFLECTIONS */}

<section className="mt-10 mb-10" id="my-reflections">

  <div className="mb-5">
    <p className="text-xs font-semibold text-[#5F3475]">
      {hi ? "आपकी व्यक्तिगत सीखने की यात्रा" : "YOUR PERSONAL LEARNING JOURNEY"}
    </p>

    <h2 className="text-xl font-bold text-[#081849] mt-1">
      {hi ? "मेरे चिंतन" : "My Reflections"}
    </h2>

    <p className="text-sm text-[#51607F] mt-2 max-w-2xl">
      {hi
        ? "आपके कक्षा के अनुभव हमें आपकी शिक्षण यात्रा समझने में मदद करते हैं। आपके अनुभवों के आधार पर आपकी व्यक्तिगत सीखने की जानकारी विकसित होती है।"
        : "Your classroom experiences help us understand your teaching journey. Over time, your reflections build a personal learning profile that helps us recommend more relevant learning."}
    </p>
  </div>

  {reflectionDataLoading ? (
    <div className="bg-white border border-[#D3E6EA] rounded-xl p-5">
      <p className="text-sm text-[#51607F]">
        {hi ? "आपकी जानकारी लोड हो रही है..." : "Loading your reflections..."}
      </p>
    </div>
  ) : reflectionDataError ? (
    <div className="bg-white border border-[#D3E6EA] rounded-xl p-5">
      <p className="text-sm text-red-600">{reflectionDataError}</p>
    </div>
  ) : (
    <div className="space-y-5">

      {/* AI GENERATED LEARNING PROFILE */}

      {learningInsights && (
        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 sm:p-6">

          <div className="flex items-center gap-2 mb-4">
            <Icon name="sparkles" className="w-5 h-5 text-[#5F3475]" />
            <h3 className="font-bold text-[#081849]">
              {hi ? "आपकी सीखने की जानकारी" : "Your Learning Insights"}
            </h3>
          </div>

          {learningInsights.overall_insight && (
            <p className="text-sm text-[#263653] leading-7 mb-5">
              {learningInsights.overall_insight}
            </p>
          )}

          <div className="grid sm:grid-cols-2 gap-4">

            {[
              {
                title: hi ? "आपकी शिक्षण क्षमताएँ" : "Teaching Strengths",
                items: learningInsights.strengths
              },
              {
                title: hi ? "कक्षा की चुनौतियाँ" : "Classroom Challenges",
                items: learningInsights.classroom_challenges
              },
              {
                title: hi ? "सीखने की रुचियाँ" : "Learning Interests",
                items: learningInsights.learning_interests
              },
              {
                title: hi ? "सीखने की आवश्यकताएँ" : "Learning Needs",
                items: learningInsights.learning_needs
              },
              {
                title: hi ? "उपयोगी शिक्षण रणनीतियाँ" : "Preferred Strategies",
                items: learningInsights.preferred_strategies
              }
            ].filter((group) => group.items?.length > 0).map((group) => (
              <div
                key={group.title}
                className="bg-[#F4FAFB] border border-[#D3E6EA] rounded-lg p-4"
              >
                <h4 className="text-sm font-semibold text-[#081849] mb-3">
                  {group.title}
                </h4>

                <ul className="space-y-2">
                  {group.items.map((item, index) => (
                    <li
                      key={index}
                      className="text-sm text-[#51607F] flex gap-2"
                    >
                      <span className="text-[#5F3475]">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

          </div>

          <p className="text-xs text-[#7A849A] mt-4">
            {hi
              ? "ये जानकारी आपके सहेजे गए अनुभवों के आधार पर विकसित होती है।"
              : "These insights evolve as you save more classroom experiences."}
          </p>

        </div>
      )}

      {/* REFLECTION HISTORY */}

      <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 sm:p-6">

        <div className="flex justify-between items-center gap-3 mb-4">
          <h3 className="font-bold text-[#081849]">
            {hi ? "आपके कक्षा के अनुभव" : "Your Classroom Experiences"}
          </h3>

          <span className="text-xs text-[#51607F]">
            {reflections.length} {hi ? "अनुभव" : "reflections"}
          </span>
        </div>

        {reflections.length === 0 ? (
          <div className="py-5">
            <p className="text-sm text-[#51607F] leading-6">
              {hi
                ? "अभी आपने कोई अनुभव साझा नहीं किया है। किसी पाठ्यक्रम के कक्षा में उपयोग वाले भाग में अपना अनुभव लिखकर सहेजें।"
                : "You haven't shared a classroom experience yet. Visit a course and save your experience in its Classroom Application section."}
            </p>

            <button
              onClick={() => {
                document.getElementById("course-list")?.scrollIntoView({
                  behavior: "smooth"
                });
              }}
              className="mt-3 text-sm font-semibold text-[#262671]"
            >
              {hi ? "पाठ्यक्रमों से सीखना शुरू करें" : "Explore courses to get started"} →
            </button>
          </div>
        ) : (
          <div className="space-y-4">

            {reflections.slice(0, 5).map((item, index) => {
              const selectedCourse = courseData[String(item.course_id)];
              const selectedHindiCourse = hindiCourseData[String(item.course_id)];

              const courseTitle = hi
                ? selectedHindiCourse?.title || selectedCourse?.title
                : selectedCourse?.title;

              return (
                <div
                  key={`${item.course_id}-${item.lesson_index}`}
                  className="border-b border-[#E5EEF0] last:border-0 pb-4 last:pb-0"
                >
                  <div className="flex flex-wrap justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-sm font-semibold text-[#081849]">
                        {courseTitle || (hi ? "पाठ्यक्रम" : "Course")}
                      </h4>

                      <p className="text-xs text-[#51607F] mt-1">
                        {hi ? "पाठ" : "Lesson"} {item.lesson_index + 1}
                      </p>
                    </div>

                    <span className="text-xs text-[#7A849A]">
                      {new Date(item.updated_at).toLocaleDateString(
                        hi ? "hi-IN" : "en-IN",
                        { day: "numeric", month: "short", year: "numeric" }
                      )}
                    </span>
                  </div>

                  <p className="text-sm text-[#51607F] leading-6 whitespace-pre-wrap">
                    {item.reflection}
                  </p>

                  <button
                    onClick={() => router.push(`/course/${item.course_id}`)}
                    className="mt-2 text-xs font-semibold text-[#262671]"
                  >
                    {hi ? "पाठ्यक्रम खोलें" : "Open course"} →
                  </button>
                </div>
              );
            })}

            {reflections.length > 5 && (
              <p className="text-xs text-[#7A849A] pt-2">
                {hi
                  ? `आपके कुल ${reflections.length} अनुभव सहेजे गए हैं।`
                  : `You have ${reflections.length} saved classroom experiences.`}
              </p>
            )}

          </div>
        )}

      </div>

    </div>
  )}

</section>

			{/* AI COURSE SUMMARY */}

			{summaryCourseId !== null && (
				<section
					ref={summaryRef}
					className="mt-6 mb-10 scroll-mt-8"
					id="course-ai-summary"
				>
					<div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 sm:p-6">
						<div className="flex justify-between items-start gap-3 mb-4">
							<div>
								<p className="text-xs font-semibold text-[#5F3475]">
									{hi ? "AI शिक्षण सहायक" : "AI TEACHING ASSISTANT"}
								</p>
								<h2 className="text-lg font-bold text-[#081849] mt-1">
									{hi
										? summaryCourse?.hindi
										: summaryCourse?.title}
								</h2>
								<p className="text-sm text-[#51607F] mt-1">
									{hi ? "पाठ्यक्रम का सारांश" : "Course Summary"}
								</p>
							</div>

							<button
								type="button"
								onClick={() => {
									setSummaryCourseId(null);
									setSummaryContent("");
									setSummaryError("");
								}}
								className="text-sm text-[#51607F] hover:text-[#262671]"
							>
								{hi ? "बंद करें" : "Close"} ✕
							</button>
						</div>

						{summaryLoading && (
							<p className="text-sm text-[#51607F] py-4">
								{hi
									? "आपके पाठ्यक्रम का सारांश तैयार किया जा रहा है..."
									: "Preparing your course summary..."}
							</p>
						)}

						{summaryError && (
							<div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-4">
								{summaryError}
								<button
									type="button"
									onClick={() => void generateCourseSummary(summaryCourseId)}
									className="block mt-3 font-semibold text-[#262671]"
								>
									{hi ? "फिर से प्रयास करें" : "Try again"}
								</button>
							</div>
						)}

						{summaryContent && !summaryLoading && (
							<div className="text-sm text-[#263653] leading-7 space-y-3">
								<ReactMarkdown remarkPlugins={[remarkGfm]}>
									{summaryContent}
								</ReactMarkdown>
							</div>
						)}
					</div>
				</section>
			)}

			{/* VIDEOS */}

			<section className="mt-10 mb-10">
				<div className="flex flex-wrap justify-between items-end gap-3 mb-5">
					<div>
						<h2 className="text-xl font-bold text-[#081849]">
							{hi ? "वीडियो पाठ" : "Video Lessons"}
						</h2>
						<p className="text-sm text-[#51607F] mt-1">
							{hi
								? "प्लेयर की प्लेलिस्ट से कोई भी वीडियो चुनें।"
								: "Pick any video from the playlist in the player."}
						</p>
					</div>

					<a
						href="https://www.youtube.com/@FoundationTraining-JigyasaAI"
						target="_blank"
						rel="noopener noreferrer"
						className="text-sm font-semibold text-[#262671]"
					>
						{hi ? "YouTube पर चैनल देखें" : "View channel on YouTube"} →
					</a>
				</div>

				<div className="max-w-3xl bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-3">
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
		</DashboardShell>
	);
}
