"use client";

import { useState } from "react";
import { courses } from "../lib/courses";
import { mapStates, mapViewBox } from "../lib/indiaMap";
import { card } from "../lib/adminUi";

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

type Language = "en" | "hi";

export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
export const average = (list: number[]) =>
  list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null;
export const moduleProgress = (teacher: Teacher, course: (typeof courses)[number]) =>
  percent(Math.min(teacher.progress[String(course.id)] ?? 0, course.lessons), course.lessons);
export const show = (value: number | null) => (value === null ? "—" : `${value}%`);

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
    done,
    total,
    progress: percent(done, total),
    score: average(scores),
    started: courses.some((c) => String(c.id) in teacher.progress),
  };
}

export function groupStats(teachers: Teacher[]) {
  const stats = teachers.map(teacherStats);
  return {
    count: teachers.length,
    progress: average(stats.map((s) => s.progress)),
    score: average(stats.flatMap((s) => (s.score === null ? [] : [s.score]))),
    notStarted: stats.filter((s) => !s.started).length,
  };
}

const metrics = [
  { key: "count", en: "Teachers", hi: "शिक्षक" },
  { key: "progress", en: "Average progress", hi: "औसत प्रगति" },
  { key: "score", en: "Homework score", hi: "गृहकार्य अंक" },
] as const;

export function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className={`${card} p-5 min-w-0`}>
      <h2 className="font-bold">{title}</h2>
      {note && <p className="text-xs text-[#51607F] mt-1">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Tiles({ tiles }: { tiles: [string, string | number][] }) {
  return (
    <div className="grid sm:grid-cols-3 gap-4">
      {tiles.map(([label, value]) => (
        <div key={label} className={`${card} p-5`}>
          <p className="text-xs text-[#51607F]">{label}</p>
          <p className="text-3xl font-bold tracking-tight mt-1">{value}</p>
        </div>
      ))}
    </div>
  );
}

export default function AdminAnalytics({
  teachers,
  language,
  region,
  onRegion,
}: {
  teachers: Teacher[];
  language: Language;
  region: string;
  onRegion: (state: string) => void;
}) {
  const hi = language === "hi";
  const [metric, setMetric] = useState<(typeof metrics)[number]["key"]>("count");

  const byState = new Map<string, Teacher[]>();
  for (const teacher of teachers) {
    if (!teacher.state) continue;
    byState.set(teacher.state, [...(byState.get(teacher.state) ?? []), teacher]);
  }
  const states = [...byState].map(([name, list]) => ({ name, ...groupStats(list) }));
  const maxCount = Math.max(1, ...states.map((s) => s.count));
  const all = groupStats(teachers);
  const unknown = teachers.filter((t) => !t.state).length;

  // Map colour step, 1 (low) to 5 (high). Percentages use a fixed 0 to 100 scale.
  const step = (name: string) => {
    const found = states.find((s) => s.name === name);
    const value = found?.[metric];
    if (value === null || value === undefined) return "var(--map-none)";
    const share = metric === "count" ? value / maxCount : value / 100;
    return `var(--map-${Math.min(5, Math.max(1, Math.ceil(share * 5)))})`;
  };

  const value = (s: { count: number; progress: number | null; score: number | null }) =>
    metric === "count" ? String(s.count) : show(s[metric]);
  const ranked = [...states].sort((a, b) => (b[metric] ?? -1) - (a[metric] ?? -1) || a.name.localeCompare(b.name));

  return (
    <div className="mb-6 space-y-4">
      <Tiles
        tiles={[
          [hi ? "शिक्षक" : "Teachers", all.count],
          [hi ? "औसत प्रगति" : "Average progress", show(all.progress)],
          [hi ? "औसत गृहकार्य अंक" : "Average homework score", show(all.score)],
        ]}
      />

      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[#D3E6EA] bg-white p-1">
        {metrics.map((m) => (
          <button
            key={m.key}
            aria-pressed={metric === m.key}
            onClick={() => setMetric(m.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${metric === m.key ? "bg-[#262671] text-white" : "text-[#51607F] hover:bg-[#F0F8FA]"}`}
          >
            {hi ? m.hi : m.en}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[3fr_2fr] gap-4">
        <Card title={hi ? "भारत का नक्शा" : "India map"} note={hi ? "किसी राज्य के शिक्षक देखने के लिए उस पर क्लिक करें।" : "Click a state to see its teachers."}>
          <svg viewBox={mapViewBox} className="w-full max-h-[640px]" role="group" aria-label={hi ? "राज्य अनुसार आँकड़े" : "Figures by state"}>
            {mapStates.map((s) => {
              const has = byState.has(s.name);
              const found = states.find((x) => x.name === s.name);
              return (
                <path
                  key={s.name}
                  d={s.d}
                  style={{ fill: step(s.name), stroke: s.name === region ? "var(--viz-all)" : "var(--foreground)", strokeWidth: s.name === region ? 3 : 0.5 }}
                  className={has ? "cursor-pointer" : ""}
                  onClick={() => has && onRegion(region === s.name ? "" : s.name)}
                  onKeyDown={(e) => {
                    if (has && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onRegion(region === s.name ? "" : s.name);
                    }
                  }}
                  tabIndex={has ? 0 : undefined}
                  role={has ? "button" : undefined}
                  aria-label={has ? s.name : undefined}
                >
                  <title>{`${s.name}: ${found ? value(found) : hi ? "कोई शिक्षक नहीं" : "no teachers"}`}</title>
                </path>
              );
            })}
          </svg>
          <div className="flex items-center gap-2 text-xs text-[#51607F] mt-3">
            <span>{metric === "count" ? "1" : "0%"}</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className="h-3 w-8 rounded-sm" style={{ background: `var(--map-${n})` }} />
            ))}
            <span>{metric === "count" ? maxCount : "100%"}</span>
            <span className="ml-3 h-3 w-8 rounded-sm" style={{ background: "var(--map-none)" }} />
            <span>{hi ? "डेटा नहीं" : "No data"}</span>
          </div>
        </Card>

        <div className="space-y-4 min-w-0">
          <Card title={hi ? "राज्य रैंकिंग" : "States ranked"} note={metrics.find((m) => m.key === metric)![language]}>
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {ranked.length === 0 && <p className="text-sm text-[#51607F]">{hi ? "अभी कोई राज्य नहीं।" : "No states yet."}</p>}
              {ranked.map((s) => (
                <button key={s.name} onClick={() => onRegion(region === s.name ? "" : s.name)} aria-pressed={region === s.name} className="block w-full text-left text-xs">
                  <span className="flex justify-between gap-3 mb-1">
                    <span className={region === s.name ? "font-bold" : ""}>{s.name}</span>
                    <span className="text-[#51607F]">{value(s)}</span>
                  </span>
                  <span className="block h-2.5 rounded-full bg-[#DCEBEE] overflow-hidden">
                    <span className="block h-full rounded-full" style={{ background: "var(--viz-state)", width: `${metric === "count" ? percent(s.count, maxCount) : (s[metric] ?? 0)}%` }} />
                  </span>
                </button>
              ))}
              {unknown > 0 && (
                <p className="text-xs text-[#51607F]">
                  {hi ? `${unknown} शिक्षकों ने राज्य नहीं चुना है।` : `${unknown} teacher(s) have not chosen a state.`}
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
