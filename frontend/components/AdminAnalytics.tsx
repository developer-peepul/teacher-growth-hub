"use client";

import { useState } from "react";
import { courses } from "../lib/courses";
import { mapStates, mapViewBox } from "../lib/indiaMap";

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

const zones = [
  { en: "North", hi: "उत्तर", states: ["Jammu and Kashmir", "Ladakh", "Himachal Pradesh", "Punjab", "Haryana", "Delhi", "Chandigarh", "Rajasthan"] },
  { en: "Central", hi: "मध्य", states: ["Uttar Pradesh", "Uttarakhand", "Madhya Pradesh", "Chhattisgarh"] },
  { en: "East", hi: "पूर्व", states: ["Bihar", "Jharkhand", "Odisha", "West Bengal"] },
  { en: "West", hi: "पश्चिम", states: ["Gujarat", "Maharashtra", "Goa", "Dadra and Nagar Haveli and Daman and Diu"] },
  { en: "South", hi: "दक्षिण", states: ["Andhra Pradesh", "Telangana", "Karnataka", "Kerala", "Tamil Nadu", "Puducherry", "Lakshadweep", "Andaman and Nicobar Islands"] },
  { en: "Northeast", hi: "पूर्वोत्तर", states: ["Arunachal Pradesh", "Assam", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Sikkim", "Tripura"] },
];

const metrics = [
  { key: "count", en: "Teachers", hi: "शिक्षक" },
  { key: "progress", en: "Average progress", hi: "औसत प्रगति" },
  { key: "score", en: "Homework score", hi: "गृहकार्य अंक" },
] as const;

export function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-[#D3E6EA] rounded-xl p-5 min-w-0">
      <h2 className="font-bold">{title}</h2>
      {note && <p className="text-xs text-[#51607F] mt-1">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Tiles({ tiles }: { tiles: [string, string | number][] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {tiles.map(([label, value]) => (
        <div key={label} className="bg-white border border-[#D3E6EA] rounded-xl p-4">
          <p className="text-xs text-[#51607F]">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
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
  const [hover, setHover] = useState("");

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

  const focus = hover || region;
  const focused = states.find((s) => s.name === focus);
  const value = (s: { count: number; progress: number | null; score: number | null }) =>
    metric === "count" ? String(s.count) : show(s[metric]);
  const ranked = [...states].sort((a, b) => (b[metric] ?? -1) - (a[metric] ?? -1) || a.name.localeCompare(b.name));

  return (
    <div className="mb-6 space-y-4">
      <Tiles
        tiles={[
          [hi ? "शिक्षक" : "Teachers", all.count],
          [hi ? "राज्य" : "States covered", states.length],
          [hi ? "औसत प्रगति" : "Average progress", show(all.progress)],
          [hi ? "औसत गृहकार्य अंक" : "Average homework score", show(all.score)],
        ]}
      />

      <div className="flex flex-wrap gap-2">
        {metrics.map((m) => (
          <button
            key={m.key}
            aria-pressed={metric === m.key}
            onClick={() => setMetric(m.key)}
            className={`rounded-lg border border-[#D3E6EA] px-3 py-2 text-sm ${metric === m.key ? "bg-[#262671] text-white" : "bg-white"}`}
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
                  onMouseEnter={() => setHover(s.name)}
                  onMouseLeave={() => setHover("")}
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
          <Card title={focus || (hi ? "पूरा भारत" : "All India")}>
            {focus && !focused ? (
              <p className="text-sm text-[#51607F]">{hi ? "यहाँ अभी कोई शिक्षक नहीं है।" : "No teachers here yet."}</p>
            ) : (
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {(
                  [
                    [hi ? "शिक्षक" : "Teachers", (focused ?? all).count],
                    [hi ? "औसत प्रगति" : "Average progress", show((focused ?? all).progress)],
                    [hi ? "गृहकार्य अंक" : "Homework score", show((focused ?? all).score)],
                    [hi ? "शुरू नहीं किया" : "Not started", (focused ?? all).notStarted],
                  ] as const
                ).map(([label, n]) => (
                  <div key={label}>
                    <dt className="text-xs text-[#51607F]">{label}</dt>
                    <dd className="text-xl font-bold">{n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>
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

      <Card title={hi ? "क्षेत्र और मॉड्यूल अनुसार औसत प्रगति" : "Average progress by zone and module"}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-center border-separate border-spacing-0.5">
            <thead>
              <tr className="text-[#51607F]">
                <th className="text-left font-normal">{hi ? "क्षेत्र" : "Zone"}</th>
                {courses.map((c) => (
                  <th key={c.id} className="font-normal min-w-24 px-1 align-bottom">{hi ? c.hindi : c.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zones.map((zone) => {
                const list = teachers.filter((t) => zone.states.includes(t.state));
                return (
                  <tr key={zone.en}>
                    <th className="text-left font-normal py-2 pr-2 whitespace-nowrap">
                      {hi ? zone.hi : zone.en} <span className="text-[#51607F]">({list.length})</span>
                    </th>
                    {courses.map((c) => {
                      const n = average(list.map((t) => moduleProgress(t, c)));
                      return (
                        <td key={c.id} className="rounded relative overflow-hidden bg-[#DCEBEE] py-2">
                          <span className="absolute inset-y-0 left-0 opacity-40" style={{ width: `${n ?? 0}%`, background: "var(--viz-state)" }} />
                          <span className="relative">{show(n)}</span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
