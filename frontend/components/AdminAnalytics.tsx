"use client";

import { courses } from "../lib/courses";

export type Teacher = {
  id: string;
  name: string;
  state: string;
  progress: Record<string, number>;
  homework: Record<
    string,
    { id: string; status: string; met: number | null; total: number | null; video: boolean }
  >;
};

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Lessons completed out of all lessons, and the average checked homework score. */
export function teacherStats(teacher: Teacher) {
  let done = 0;
  let total = 0;
  for (const course of courses) {
    total += course.lessons;
    done += Math.min(teacher.progress[String(course.id)] ?? 0, course.lessons);
  }
  const scores = Object.values(teacher.homework)
    .filter((w) => w.status === "done" && w.total)
    .map((w) => percent(w.met ?? 0, w.total!));
  return {
    progress: percent(done, total),
    score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    started: courses.some((c) => String(c.id) in teacher.progress),
  };
}

export function Bar({ label, value, note, dim }: { label: string; value: number; note?: string; dim?: number }) {
  return (
    <div className="text-xs" title={`${label}: ${note ?? `${value}%`}`}>
      <div className="flex justify-between gap-3 mb-1">
        <span className="truncate">{label}</span>
        <span className="shrink-0 text-[#51607F]">{note ?? `${value}%`}</span>
      </div>
      <div className="relative h-2.5 rounded-full bg-[#DCEBEE] overflow-hidden">
        {dim !== undefined && <div className="absolute inset-y-0 left-0 bg-[#25A4B5]" style={{ width: `${dim}%` }} />}
        <div className="absolute inset-y-0 left-0 rounded-full bg-[#262671]" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function AdminAnalytics({ teachers, language }: { teachers: Teacher[]; language: "en" | "hi" }) {
  const hi = language === "hi";
  const stats = teachers.map((t) => ({ t, ...teacherStats(t) }));
  const count = teachers.length;
  const finished = stats.filter((s) => s.progress === 100).length;
  const notStarted = stats.filter((s) => !s.started).length;
  const scored = stats.filter((s) => s.score !== null);
  const average = (list: number[]) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0);

  const tiles = [
    [hi ? "शिक्षक" : "Teachers", count],
    [hi ? "औसत प्रगति" : "Average progress", `${average(stats.map((s) => s.progress))}%`],
    [hi ? "औसत गृहकार्य अंक" : "Average homework score", scored.length ? `${average(scored.map((s) => s.score!))}%` : "—"],
    [hi ? "शुरू नहीं किया" : "Not started", notStarted],
  ];
  const groups = [
    [hi ? "सब पूरा किया" : "Completed everything", finished],
    [hi ? "जारी है" : "In progress", count - finished - notStarted],
    [hi ? "शुरू नहीं किया" : "Not started", notStarted],
  ] as const;

  const modules = courses.map((course) => {
    const id = String(course.id);
    const started = teachers.filter((t) => id in t.progress).length;
    const completed = teachers.filter((t) => course.lessons && (t.progress[id] ?? 0) >= course.lessons).length;
    const work = teachers.map((t) => t.homework[id]).filter(Boolean);
    const scores = work.filter((w) => w.status === "done" && w.total).map((w) => percent(w.met ?? 0, w.total!));
    return { id, name: hi ? course.hindi : course.title, started, completed, submitted: work.length, scores };
  });

  const ranked = [...stats].sort((a, b) => b.progress - a.progress);
  const needHelp = stats.filter((s) => !s.started || (s.score !== null && s.score < 50));
  const name = (t: Teacher) => t.name || (hi ? "बिना नाम" : "No name");

  const card = (title: string, children: React.ReactNode, note?: string) => (
    <section className="bg-white border border-[#D3E6EA] rounded-xl p-5">
      <h2 className="font-bold">{title}</h2>
      {note && <p className="text-xs text-[#51607F] mt-1">{note}</p>}
      <div className="mt-4 space-y-3 max-h-96 overflow-y-auto pr-1">{children}</div>
    </section>
  );

  return (
    <div className="mb-6 space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="bg-white border border-[#D3E6EA] rounded-xl p-4">
            <p className="text-xs text-[#51607F]">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        {card(
          hi ? "शिक्षकों की स्थिति" : "Where teachers are",
          groups.map(([label, n]) => <Bar key={label} label={label} value={percent(n, count)} note={`${n} / ${count}`} />)
        )}
        {card(
          hi ? "मॉड्यूल अनुसार पूर्णता" : "Completion by module",
          modules.map((m) => (
            <Bar
              key={m.id}
              label={m.name}
              value={percent(m.completed, count)}
              dim={percent(m.started, count)}
              note={`${m.completed} ${hi ? "पूरा" : "done"} · ${m.started} ${hi ? "शुरू" : "started"}`}
            />
          )),
          hi ? "गहरा रंग: पूरा किया, हल्का रंग: शुरू किया" : "Dark: completed. Light: started."
        )}
        {card(
          hi ? "मॉड्यूल अनुसार गृहकार्य अंक" : "Homework score by module",
          modules.map((m) => (
            <Bar
              key={m.id}
              label={m.name}
              value={average(m.scores)}
              note={m.scores.length ? `${average(m.scores)}% · ${m.submitted} ${hi ? "जमा" : "submitted"}` : `${m.submitted} ${hi ? "जमा" : "submitted"}`}
            />
          ))
        )}
        {card(
          hi ? "शिक्षक तुलना" : "Teachers compared",
          ranked.map((s) => (
            <Bar
              key={s.t.id}
              label={name(s.t)}
              value={s.progress}
              note={`${s.progress}%${s.score === null ? "" : ` · ${hi ? "गृहकार्य" : "homework"} ${s.score}%`}`}
            />
          )),
          hi ? "सभी पाठों में प्रगति" : "Progress across all lessons"
        )}
      </div>
      {needHelp.length > 0 &&
        card(
          hi ? "जिन्हें सहायता चाहिए" : "May need support",
          needHelp.map((s) => (
            <p key={s.t.id} className="text-sm">
              <strong>{name(s.t)}</strong>
              <span className="text-[#51607F]">
                {" — "}
                {!s.started
                  ? hi ? "अभी शुरू नहीं किया" : "has not started"
                  : `${hi ? "गृहकार्य अंक" : "homework score"} ${s.score}%`}
              </span>
            </p>
          ))
        )}
    </div>
  );
}
