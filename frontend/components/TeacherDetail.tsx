"use client";

import { courses } from "../lib/courses";
import { Card, Tiles, average, moduleProgress, show, teacherStats, type Teacher } from "./AdminAnalytics";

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
  teachers,
  language,
  onBack,
  onVideo,
}: {
  teacher: Teacher;
  teachers: Teacher[];
  language: "en" | "hi";
  onBack: () => void;
  onVideo: (submissionId: string) => void;
}) {
  const hi = language === "hi";
  const stats = teacherStats(teacher);
  const peers = teacher.state ? teachers.filter((t) => t.state === teacher.state) : [];
  const submitted = Object.keys(teacher.homework).length;
  const finished = courses.filter((c) => moduleProgress(teacher, c) === 100).length;

  const series = [
    { label: hi ? "यह शिक्षक" : "This teacher", color: "var(--viz-teacher)", list: [teacher] },
    ...(peers.length > 1
      ? [{ label: hi ? `${teacher.state} औसत` : `${teacher.state} average`, color: "var(--viz-state)", list: peers }]
      : []),
    { label: hi ? "सभी का औसत" : "All teachers average", color: "var(--viz-all)", list: teachers },
  ];

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="rounded-lg border border-[#D3E6EA] bg-white px-3 py-2 text-sm">
        ← {hi ? "सभी शिक्षक" : "All teachers"}
      </button>
      <div>
        <h2 className="text-xl font-bold">{teacher.name || (hi ? "बिना नाम" : "No name")}</h2>
        <p className="text-sm text-[#51607F]">{teacher.state || (hi ? "राज्य नहीं चुना" : "No state chosen")}</p>
      </div>

      <Tiles
        tiles={[
          [hi ? "पूरे पाठ" : "Lessons completed", `${stats.done}/${stats.total}`],
          [hi ? "पूरे मॉड्यूल" : "Modules completed", `${finished}/${courses.length}`],
          [hi ? "गृहकार्य जमा" : "Homework submitted", submitted],
          [hi ? "औसत गृहकार्य अंक" : "Average homework score", show(stats.score)],
        ]}
      />

      <div className="grid lg:grid-cols-[1fr_2fr] gap-4">
        <Card title={hi ? "कुल मिलाकर" : "Overall"}>
          <div className="flex flex-wrap lg:flex-col justify-around items-center gap-6">
            <Ring value={stats.progress} label={hi ? "पाठ प्रगति" : "Lesson progress"} detail={`${stats.done}/${stats.total} ${hi ? "पाठ" : "lessons"}`} />
            <Ring value={stats.score} label={hi ? "गृहकार्य अंक" : "Homework score"} detail={stats.score === null ? (hi ? "अभी कोई जाँचा हुआ काम नहीं" : "Nothing checked yet") : hi ? "पूरी हुई शर्तें" : "Requirements met"} />
          </div>
        </Card>

        <Card title={hi ? "मॉड्यूल अनुसार तुलना" : "Progress by module, compared"}>
          <ul className="flex flex-wrap gap-4 text-xs mb-4">
            {series.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm" style={{ background: s.color }} />
                {s.label}
              </li>
            ))}
          </ul>
          <div className="space-y-4">
            {courses.map((course) => (
              <div key={course.id}>
                <p className="text-sm mb-1">{hi ? course.hindi : course.title}</p>
                <div className="space-y-0.5">
                  {series.map((s) => {
                    const n = average(s.list.map((t) => moduleProgress(t, course))) ?? 0;
                    return (
                      <div key={s.label} title={`${s.label}: ${n}%`} className="flex items-center gap-2 text-xs">
                        <span className="flex-1 h-2.5 rounded-full bg-[#DCEBEE] overflow-hidden">
                          <span className="block h-full rounded-full" style={{ width: `${n}%`, background: s.color }} />
                        </span>
                        <span className="w-10 text-right text-[#51607F]">{n}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title={hi ? "गृहकार्य" : "Homework"} note={hi ? "हर खाना एक शर्त है। भरा हुआ खाना पूरी हुई शर्त है।" : "Each block is one requirement. Filled blocks are met."}>
        <div className="space-y-3">
          {courses.map((course) => {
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
                      {!work
                        ? hi ? "जमा नहीं किया" : "Not submitted"
                        : work.status === "failed"
                          ? hi ? "जाँच विफल" : "Check failed"
                          : work.status === "done"
                            ? hi ? "जमा किया" : "Submitted"
                            : hi ? "जाँच जारी" : "Checking"}
                    </span>
                  )}
                  {work?.video && (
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
