"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { courses } from "../../lib/courses";
import { homeworkByCourse } from "../../lib/homework";
import { formLinks, useCustomModules } from "../../lib/customModules";
import { useLanguage } from "../../lib/preferences";
import DashboardShell from "../../components/DashboardShell";
import HomeworkSection from "../../components/HomeworkSection";
import HomeworkMedia from "../../components/HomeworkMedia";

type Data = {
  teacherId: string;
  lessons: Record<string, number>;
  work: Record<string, string>;
};

export default function HomeworkPage() {
  const router = useRouter();
  const language = useLanguage();
  const hi = language === "hi";
  useCustomModules();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return router.replace("/login");
      const [progress, submissions] = await Promise.all([
        supabase.from("course_progress").select("course_id, completed_lessons").eq("teacher_id", auth.user.id),
        supabase.from("homework_submissions").select("course_id, status").eq("teacher_id", auth.user.id).order("created_at"),
      ]);
      if (!active) return;
      if (progress.error) return setFailed(true);
      setData({
        teacherId: auth.user.id,
        lessons: Object.fromEntries(
          (progress.data ?? []).map((row) => [row.course_id, new Set(row.completed_lessons ?? []).size])
        ),
        // Oldest first, so the latest submission wins.
        work: Object.fromEntries((submissions.data ?? []).map((row) => [row.course_id, row.status])),
      });
    }
    load();
    return () => {
      active = false;
    };
  }, [router, open]);

  const statusText: Record<string, [string, string]> = {
    done: ["Checked", "जाँचा गया"],
    processing: ["Checking", "जाँच जारी"],
    failed: ["Submit again", "दोबारा जमा करें"],
    ready: ["Ready to submit", "जमा करने के लिए तैयार"],
    locked: ["Locked", "बंद"],
  };

  return (
    <DashboardShell language={language} title={hi ? "गृहकार्य" : "Homework"} activePath="/homework">
      <h1 className="text-2xl font-bold mb-1">{hi ? "आपका गृहकार्य" : "Your homework"}</h1>
      <p className="text-sm text-[#51607F] mb-6">
        {hi ? "किसी मॉड्यूल के सभी पाठ पूरे करने पर उसका गृहकार्य खुलता है।" : "Homework opens when you complete all lessons of a module."}
      </p>
      {failed ? (
        <p role="alert" className="text-sm text-red-600">{hi ? "लोड नहीं हो सका। पेज रीफ़्रेश करें।" : "Could not load. Please refresh the page."}</p>
      ) : !data ? (
        <p className="text-sm text-[#51607F]">{hi ? "लोड हो रहा है..." : "Loading..."}</p>
      ) : (
        <div className="space-y-3">
          {courses
            .filter((c) => homeworkByCourse[String(c.id)] || formLinks[String(c.id)])
            .map((course) => {
              const id = String(course.id);
              const unlocked = (data.lessons[id] ?? 0) >= course.lessons;
              const status = data.work[id] ?? (unlocked ? "ready" : "locked");
              const expanded = open === id;
              return (
                <div key={id}>
                  <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm">{hi ? course.hindi : course.title}</p>
                      <p className="text-xs text-[#51607F] mt-1">
                        {Math.min(data.lessons[id] ?? 0, course.lessons)}/{course.lessons} {hi ? "पाठ" : "lessons"} · {statusText[status]?.[hi ? 1 : 0]}
                      </p>
                    </div>
                    <button
                      aria-expanded={unlocked ? expanded : undefined}
                      onClick={() => (unlocked ? setOpen(expanded ? "" : id) : router.push(`/course/${id}`))}
                      className={`px-4 py-2 rounded-lg border border-[#262671] text-sm font-semibold ${unlocked ? "bg-[#262671] text-white" : "text-[#262671]"}`}
                    >
                      {unlocked
                        ? expanded ? (hi ? "बंद करें" : "Close") : (hi ? "खोलें" : "Open")
                        : hi ? "पाठ पूरे करें" : "Finish lessons"}
                    </button>
                  </div>
                  {expanded && (
                    <>
                      <HomeworkMedia courseId={id} language={language} />
                      {formLinks[id] && (
                        <a href={formLinks[id]} target="_blank" rel="noopener noreferrer" className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-[#262671] text-white text-sm font-semibold">
                          {hi ? "गृहकार्य फ़ॉर्म खोलें" : "Open homework form"} →
                        </a>
                      )}
                      <HomeworkSection courseId={id} teacherId={data.teacherId} language={language} />
                    </>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </DashboardShell>
  );
}
