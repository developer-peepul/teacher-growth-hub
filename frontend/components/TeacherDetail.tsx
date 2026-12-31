"use client";

import { courses } from "../lib/courses";
import { Card, moduleProgress, show, teacherStats, type Teacher } from "./AdminAnalytics";
import { Avatar } from "./AdminUi";
import { card, secondaryButton } from "../lib/adminUi";

function Ring({ value, label, detail }: { value: number | null; label: string; detail: string }) {
  return (
    <figure className="flex flex-col items-center text-center">
      <svg viewBox="0 0 120 120" className="w-32 h-32" role="img" aria-label={`${label}: ${show(value)}`}>
        <circle cx="60" cy="60" r="50" fill="none" strokeWidth="12" style={{ stroke: "var(--map-none)" }} />
        {!!value && (
          <circle
            cx="60" cy="60" r="50" fill="none" strokeWidth="12" strokeLinecap="round"
            pathLength="100" strokeDasharray={`${value} 100`} transform="rotate(-90 60 60)"
            style={{ stroke: "var(--viz-teacher)" }}
          />
        )}
        <text x="60" y="67" textAnchor="middle" fontSize="22" fontWeight="bold" fill="currentColor">{show(value)}</text>
      </svg>
      <figcaption className="mt-2">
        <span className="block text-sm font-bold">{label}</span>
        <span className="block text-xs text-[#51607F]">{detail}</span>
      </figcaption>
    </figure>
  );
}

export default function TeacherDetail({
  teacher,
  language,
  onBack,
  onVideo,
}: {
  teacher: Teacher;
  language: "en" | "hi";
  onBack: () => void;
  onVideo: (submissionId: string) => void;
}) {
  const hi = language === "hi";
  const stats = teacherStats(teacher);
  const submitted = courses.filter((c) => teacher.homework[String(c.id)]);

  return (
    <div className="space-y-4">
      <button onClick={onBack} className={secondaryButton}>
        ← {hi ? "सभी शिक्षक" : "All teachers"}
      </button>
      <div className={`${card} flex items-center gap-4 p-5`}>
        <Avatar name={teacher.name} />
        <div className="min-w-0">
          <h1 className="text-xl font-bold break-words">{teacher.name || (hi ? "बिना नाम" : "No name")}</h1>
          <p className="text-sm text-[#51607F]">{teacher.state || (hi ? "राज्य नहीं चुना" : "No state chosen")}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_2fr] gap-4">
        <Card title={hi ? "कुल मिलाकर" : "Overall"}>
          <div className="flex flex-wrap lg:flex-col justify-around items-center gap-6">
            <Ring value={stats.progress} label={hi ? "पाठ प्रगति" : "Lesson progress"} detail={`${stats.done}/${stats.total} ${hi ? "पाठ" : "lessons"}`} />
            <Ring value={stats.score} label={hi ? "गृहकार्य अंक" : "Homework score"} detail={stats.score === null ? (hi ? "अभी कोई जाँचा हुआ काम नहीं" : "Nothing checked yet") : hi ? "पूरी हुई शर्तें" : "Requirements met"} />
          </div>
        </Card>

        <Card title={hi ? "मॉड्यूल अनुसार प्रगति" : "Progress by module"}>
          <div className="space-y-4">
            {courses.map((course) => {
              const n = moduleProgress(teacher, course);
              return (
                <div key={course.id}>
                  <p className="text-sm mb-1">{hi ? course.hindi : course.title}</p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="flex-1 h-2.5 rounded-full bg-[#DCEBEE] overflow-hidden">
                      <span className="block h-full rounded-full" style={{ width: `${n}%`, background: "var(--viz-teacher)" }} />
                    </span>
                    <span className="w-10 text-right text-[#51607F]">{n}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card title={hi ? "गृहकार्य" : "Homework"} note={hi ? "हर खाना एक शर्त है। भरा हुआ खाना पूरी हुई शर्त है।" : "Each block is one requirement. Filled blocks are met."}>
        <div className="space-y-3">
          {submitted.length === 0 && <p className="text-sm text-[#51607F]">{hi ? "अभी कोई गृहकार्य जमा नहीं किया।" : "No homework submitted yet."}</p>}
          {submitted.map((course) => {
            const work = teacher.homework[String(course.id)];
            return (
              <div key={course.id} className="grid sm:grid-cols-[1fr_2fr] gap-2 items-center text-sm border-t border-[#D3E6EA] pt-3">
                <span>{hi ? course.hindi : course.title}</span>
                <div className="flex items-center gap-3">
                  {work?.status === "done" && work.total ? (
                    <>
                      <span className="flex flex-1 gap-0.5" role="img" aria-label={`${work.met}/${work.total}`}>
                        {Array.from({ length: work.total }, (_, i) => (
                          <span key={i} className="h-3 flex-1 rounded-sm" style={{ background: i < (work.met ?? 0) ? "var(--viz-teacher)" : "var(--map-none)" }} />
                        ))}
                      </span>
                      <span className="text-[#51607F]">{work.met}/{work.total}</span>
                    </>
                  ) : (
                    <span className="flex-1 text-[#51607F]">
                      {work.status === "failed"
                          ? hi ? "जाँच विफल" : "Check failed"
                          : work.status === "done"
                            ? hi ? "जमा किया" : "Submitted"
                            : hi ? "जाँच जारी" : "Checking"}
                    </span>
                  )}
                  {work.video && (
                    <button onClick={() => onVideo(work.id)} className="underline text-[#0A7FA6]">
                      {hi ? "वीडियो" : "Video"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
