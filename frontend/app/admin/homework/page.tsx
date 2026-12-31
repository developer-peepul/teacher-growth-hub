"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../../lib/api";
import { courses } from "../../../lib/courses";
import { useCustomModules } from "../../../lib/customModules";
import { useLanguage } from "../../../lib/preferences";
import DashboardShell from "../../../components/DashboardShell";
import PageBanner from "../../../components/PageBanner";

type Submission = {
  id: string;
  name: string;
  state: string;
  course_id: string;
  status: "processing" | "done" | "failed";
  met: number | null;
  total: number | null;
  answer: string;
  summary: string;
  created_at: string;
};

type Requirement = {
  course_id: string;
  id: string;
  text: string;
  submissions: number;
  met: number;
  not_met: number;
  not_seen: number;
};

type Report = {
  submissions: Submission[];
  requirements: Requirement[];
  failed: number;
};

const card = "bg-white border border-[#D3E6EA] rounded-xl shadow-sm";

function downloadCsv(rows: Submission[], courseName: (id: string) => string) {
  // A leading quote stops spreadsheets running a teacher's text as a formula.
  const cell = (value: unknown) => {
    const text = String(value ?? "");
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = [
    ["Teacher", "State", "Course", "Status", "Met", "Total", "Written answer", "AI summary", "Submitted"],
    ...rows.map((r) => [
      r.name, r.state, courseName(r.course_id), r.status, r.met, r.total,
      r.answer, r.summary, r.created_at,
    ]),
  ].map((line) => line.map(cell).join(","));

  // The byte order mark lets Excel read Hindi correctly.
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "homework-submissions.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminHomeworkPage() {
  const router = useRouter();
  const language = useLanguage();
  const hi = language === "hi";
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [course, setCourse] = useState("");
  useCustomModules();

  useEffect(() => {
    let active = true;

    async function load() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/admin/homework`, {
          headers: await authHeaders({ required: true }),
        });
        const body = await response.json();
        if (!response.ok) {
          throw new Error(errorText(body.detail, "Could not load the figures."));
        }
        if (active) setReport(body as Report);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load the figures.");
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [router]);

  const courseName = (id: string) => {
    const found = courses.find((item) => String(item.id) === id);
    return found ? (hi ? found.hindi : found.title) : id;
  };

  const submissions = (report?.submissions ?? []).filter((s) => !course || s.course_id === course);
  const requirements = (report?.requirements ?? []).filter((r) => !course || r.course_id === course);
  const courseIds = [...new Set((report?.submissions ?? []).map((s) => s.course_id))].sort();
  const status = {
    done: hi ? "जाँच पूरी" : "Checked",
    processing: hi ? "जाँच जारी" : "Checking",
    failed: hi ? "जाँच विफल" : "Failed",
  };

  return (
    <DashboardShell
      language={language}
      title={hi ? "गृहकार्य रिपोर्ट" : "Homework Report"}
      activePath="/admin/homework"
    >
      <PageBanner
        eyebrow={hi ? "व्यवस्थापक" : "ADMINISTRATOR"}
        title={hi ? "गृहकार्य रिपोर्ट" : "Homework Report"}
        text={
          hi
            ? "हर शिक्षक का नवीनतम गृहकार्य और सबसे कठिन आवश्यकताएँ। AI से गलती हो सकती है।"
            : "Each teacher's latest homework and the hardest requirements. AI marks can be wrong."
        }
      />

      {error && (
        <p role="alert" className={`${card} mt-8 p-6 text-sm text-red-600`}>{error}</p>
      )}
      {!report && !error && (
        <p className="mt-8 text-sm text-[#51607F]">{hi ? "लोड हो रहा है..." : "Loading..."}</p>
      )}

      {report && (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <select
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              aria-label={hi ? "कोर्स चुनें" : "Choose a course"}
              className="max-w-full border border-[#D3E6EA] rounded-lg px-3 py-2 text-sm bg-white text-[#081849]"
            >
              <option value="">{hi ? "सभी कोर्स" : "All courses"}</option>
              {courseIds.map((id) => (
                <option key={id} value={id}>{courseName(id)}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => downloadCsv(submissions, courseName)}
              disabled={submissions.length === 0}
              className="px-4 py-2 rounded-lg bg-[#262671] text-white text-sm font-semibold hover:bg-[#181850] disabled:opacity-50"
            >
              {hi ? "CSV डाउनलोड करें" : "Download CSV"}
            </button>
          </div>
          <p className="mt-3 text-xs text-[#51607F]">
            {hi ? "विफल जाँच (सभी कोर्स):" : "Failed checks (all courses):"} {report.failed}
          </p>

          <section className="mt-8">
            <h2 className="text-xl font-bold mb-4">
              {hi ? "सबसे कठिन आवश्यकताएँ" : "Hardest requirements"}
            </h2>
            <div className={`${card} overflow-x-auto`}>
              <table className="w-full min-w-[600px] text-sm text-left">
                <thead>
                  <tr className="bg-[#EAF4F6]">
                    <th className="p-3">{hi ? "आवश्यकता" : "Requirement"}</th>
                    <th className="p-3">{hi ? "पूरा" : "Met"}</th>
                    <th className="p-3">{hi ? "अधूरा" : "Not met"}</th>
                    <th className="p-3">{hi ? "नहीं दिखा" : "Not seen"}</th>
                  </tr>
                </thead>
                <tbody>
                  {requirements.map((r) => (
                    <tr key={`${r.course_id}-${r.id}`} className="border-t border-[#D3E6EA] align-top">
                      <td className="p-3">
                        {r.text}
                        <span className="block text-xs text-[#51607F]">{courseName(r.course_id)}</span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {r.met} / {r.submissions} ({Math.round((r.met / r.submissions) * 100)}%)
                      </td>
                      <td className="p-3">{r.not_met}</td>
                      <td className="p-3">{r.not_seen}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {requirements.length === 0 && (
                <p className="p-5 text-sm text-[#51607F]">
                  {hi ? "अभी कोई जाँचा गया गृहकार्य नहीं है।" : "No checked homework yet."}
                </p>
              )}
            </div>
          </section>

          <section className="mt-9">
            <h2 className="text-xl font-bold mb-4">
              {hi ? "शिक्षकों के उत्तर" : "Teacher responses"} ({submissions.length})
            </h2>
            <div className="space-y-4">
              {submissions.map((s) => (
                <article key={s.id} className={`${card} p-5`}>
                  <div className="flex flex-wrap justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-bold break-words">
                        {s.name || (hi ? "शिक्षक" : "Teacher")}
                      </h3>
                      <p className="text-xs text-[#51607F] mt-1">
                        {[s.state, courseName(s.course_id), new Date(s.created_at).toLocaleDateString(hi ? "hi-IN" : "en-IN")]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-[#262671]">
                      {s.status === "done" ? `${s.met} / ${s.total}` : status[s.status]}
                    </span>
                  </div>
                  {s.summary && <p className="mt-3 text-sm leading-6">{s.summary}</p>}
                  <details className="mt-3">
                    <summary className="text-sm font-semibold text-[#0A7FA6]">
                      {hi ? "लिखा हुआ उत्तर" : "Written answer"}
                    </summary>
                    <p className="mt-2 text-sm leading-6 whitespace-pre-wrap break-words">{s.answer}</p>
                  </details>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </DashboardShell>
  );
}
