"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../lib/api";
import { courses } from "../../lib/courses";
import { useLanguage } from "../../lib/preferences";
import DashboardShell from "../../components/DashboardShell";
import AdminModules from "../../components/AdminModules";
import AdminMedia from "../../components/AdminMedia";
import { useCustomModules } from "../../lib/customModules";

type Teacher = {
  id: string;
  name: string;
  state: string;
  progress: Record<string, number>;
  homework: Record<
    string,
    { id: string; status: string; met: number | null; total: number | null; video: boolean }
  >;
};

export default function AdminPage() {
  const router = useRouter();
  const language = useLanguage();
  const hi = language === "hi";
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  useCustomModules();

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return router.replace("/login");
      try {
        const response = await fetch(`${API_URL}/admin/progress`, {
          headers: await authHeaders({ required: true }),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(errorText(body.detail, "Could not load the dashboard."));
        if (active) setTeachers(body.teachers);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load the dashboard.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [router]);

  async function openVideo(id: string) {
    // Opened before the request so the browser does not block it.
    const tab = window.open("", "_blank");
    try {
      const response = await fetch(`${API_URL}/admin/homework/${id}/video`, {
        headers: await authHeaders({ required: true }),
      });
      const body = await response.json();
      if (!response.ok || !tab) throw new Error();
      tab.opener = null;
      tab.location.href = body.url;
    } catch {
      tab?.close();
      alert(hi ? "वीडियो नहीं खुल सका।" : "The video could not be opened.");
    }
  }

  const done = (teacher: Teacher, course: (typeof courses)[number]) =>
    course.lessons > 0 && (teacher.progress[String(course.id)] ?? 0) >= course.lessons;
  const shown = (teachers ?? []).filter((t) =>
    `${t.name} ${t.state}`.toLowerCase().includes(search.toLowerCase())
  );
  const stats = [
    [hi ? "शिक्षक" : "Teachers", teachers?.length ?? 0],
    [
      hi ? "पूरे हुए मॉड्यूल" : "Modules completed",
      (teachers ?? []).reduce((sum, t) => sum + courses.filter((c) => done(t, c)).length, 0),
    ],
    [
      hi ? "गृहकार्य जमा" : "Homework submitted",
      (teachers ?? []).reduce((sum, t) => sum + Object.keys(t.homework).length, 0),
    ],
  ];

  return (
    <DashboardShell language={language} title={hi ? "एडमिन" : "Admin"} activePath="/admin" showChatWidget={false}>
      <div className="flex flex-wrap justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold">{hi ? "शिक्षकों की प्रगति" : "Teacher progress"}</h1>
        <Link href="/admin/homework" className="text-sm font-semibold text-[#0A7FA6] underline">
          {hi ? "गृहकार्य रिपोर्ट और CSV" : "Homework report and CSV"}
        </Link>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-red-600">{error}</p>
      ) : !teachers ? (
        <p className="text-sm text-[#51607F]">{hi ? "लोड हो रहा है..." : "Loading..."}</p>
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-5">
            {stats.map(([label, value]) => (
              <div key={label} className="bg-white border border-[#D3E6EA] rounded-xl p-4">
                <p className="text-xs text-[#51607F]">{label}</p>
                <p className="text-2xl font-bold">{value}</p>
              </div>
            ))}
          </div>
          <AdminModules language={language} />
          <AdminMedia language={language} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={hi ? "शिक्षक खोजें" : "Search teachers"}
            placeholder={hi ? "नाम या राज्य खोजें..." : "Search by name or state..."}
            className="w-full mb-4 p-3 rounded-lg border border-[#D3E6EA] bg-white text-sm"
          />
          <div className="space-y-3">
            {shown.map((teacher) => (
              <details key={teacher.id} className="bg-white border border-[#D3E6EA] rounded-xl p-4">
                <summary className="cursor-pointer text-sm">
                  <strong>{teacher.name || (hi ? "बिना नाम" : "No name")}</strong>
                  <span className="text-[#51607F]">
                    {teacher.state && ` · ${teacher.state}`} ·{" "}
                    {courses.filter((c) => done(teacher, c)).length}/{courses.length}{" "}
                    {hi ? "मॉड्यूल पूरे" : "modules completed"} · {Object.keys(teacher.homework).length}{" "}
                    {hi ? "गृहकार्य" : "homework"}
                  </span>
                </summary>
                <div className="overflow-x-auto mt-3">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="text-[#51607F]">
                        <th className="py-2 pr-3">{hi ? "मॉड्यूल" : "Module"}</th>
                        <th className="py-2 pr-3">{hi ? "पाठ" : "Lessons"}</th>
                        <th className="py-2">{hi ? "गृहकार्य" : "Homework"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map((course) => {
                        const id = String(course.id);
                        const work = teacher.homework[id];
                        return (
                          <tr key={id} className="border-t border-[#D3E6EA]">
                            <td className="py-2 pr-3">{hi ? course.hindi : course.title}</td>
                            <td className="py-2 pr-3 whitespace-nowrap">
                              {id in teacher.progress
                                ? `${Math.min(teacher.progress[id], course.lessons)}/${course.lessons}`
                                : "—"}
                            </td>
                            <td className="py-2">
                              {!work
                                ? "—"
                                : work.status === "done"
                                  ? `${work.met}/${work.total}`
                                  : work.status === "failed"
                                    ? hi ? "जाँच विफल" : "Check failed"
                                    : hi ? "जाँच जारी" : "Checking"}
                              {work?.video && (
                                <button onClick={() => openVideo(work.id)} className="ml-3 underline text-[#0A7FA6]">
                                  {hi ? "वीडियो" : "Video"}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
          </div>
        </>
      )}
    </DashboardShell>
  );
}
