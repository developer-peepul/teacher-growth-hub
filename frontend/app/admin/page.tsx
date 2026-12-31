"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../lib/api";
import { useLanguage } from "../../lib/preferences";
import AdminShell from "../../components/AdminShell";
import AdminAnalytics, { show, teacherStats, type Teacher } from "../../components/AdminAnalytics";
import TeacherDetail from "../../components/TeacherDetail";
import { useCustomModules } from "../../lib/customModules";

export default function AdminPage() {
  const router = useRouter();
  const language = useLanguage();
  const hi = language === "hi";
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [selectedId, setSelectedId] = useState("");
  useCustomModules();

  function select(id: string) {
    setSelectedId(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return router.replace("/admin/login");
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

  const shown = (teachers ?? []).filter(
    (t) =>
      (!region || t.state === region) &&
      `${t.name} ${t.state}`.toLowerCase().includes(search.toLowerCase())
  );
  const selected = teachers?.find((t) => t.id === selectedId);
  return (
    <AdminShell language={language} activePath="/admin">
      <div className="flex flex-wrap justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold">{hi ? "शिक्षकों की प्रगति" : "Teacher progress"}</h1>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-red-600">{error}</p>
      ) : !teachers ? (
        <p className="text-sm text-[#51607F]">{hi ? "लोड हो रहा है..." : "Loading..."}</p>
      ) : (
        selected ? (
          <TeacherDetail teacher={selected} teachers={teachers} language={language} onBack={() => select("")} onVideo={openVideo} />
        ) : (
          <>
            <AdminAnalytics teachers={teachers} language={language} region={region} onRegion={setRegion} />
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <h2 className="font-bold">{region ? (hi ? `${region} के शिक्षक` : `Teachers in ${region}`) : hi ? "सभी शिक्षक" : "All teachers"}</h2>
              {region && (
                <button onClick={() => setRegion("")} className="text-sm underline text-[#0A7FA6]">
                  {hi ? "सभी राज्य दिखाएँ" : "Show all states"}
                </button>
              )}
            </div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={hi ? "शिक्षक खोजें" : "Search teachers"}
              placeholder={hi ? "नाम या राज्य खोजें..." : "Search by name or state..."}
              className="w-full mb-4 p-3 rounded-lg border border-[#D3E6EA] bg-white text-sm"
            />
            <div className="space-y-2">
              {shown.length === 0 && <p className="text-sm text-[#51607F]">{hi ? "कोई शिक्षक नहीं मिला।" : "No teachers found."}</p>}
              {shown.map((teacher) => {
                const stats = teacherStats(teacher);
                return (
                  <button
                    key={teacher.id}
                    onClick={() => select(teacher.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-2 text-left bg-white border border-[#D3E6EA] rounded-xl p-4 text-sm hover:border-[#0A7FA6]"
                  >
                    <span>
                      <strong>{teacher.name || (hi ? "बिना नाम" : "No name")}</strong>
                      <span className="text-[#51607F]">{teacher.state && ` · ${teacher.state}`}</span>
                    </span>
                    <span className="text-[#51607F]">
                      {hi ? "प्रगति" : "Progress"} {stats.progress}% · {hi ? "गृहकार्य अंक" : "Homework score"} {show(stats.score)} →
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )
      )}
    </AdminShell>
  );
}
