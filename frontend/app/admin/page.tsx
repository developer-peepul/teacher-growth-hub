"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../lib/api";
import { useLanguage } from "../../lib/preferences";
import AdminShell from "../../components/AdminShell";
import AdminAnalytics, { show, teacherStats, type Teacher } from "../../components/AdminAnalytics";
import TeacherDetail from "../../components/TeacherDetail";
import { Avatar, PageHeader } from "../../components/AdminUi";
import { card, input } from "../../lib/adminUi";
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
      {!selected && (
        <PageHeader
          title={hi ? "शिक्षकों की प्रगति" : "Teacher progress"}
          text={hi ? "राज्य अनुसार प्रगति देखें, या विवरण के लिए किसी शिक्षक को चुनें।" : "See progress by state, or choose a teacher for details."}
        />
      )}

      {error ? (
        <p role="alert" className="text-sm text-red-600">{error}</p>
      ) : !teachers ? (
        <p className="text-sm text-[#51607F]">{hi ? "लोड हो रहा है..." : "Loading..."}</p>
      ) : (
        selected ? (
          <TeacherDetail teacher={selected} language={language} onBack={() => select("")} onVideo={openVideo} />
        ) : (
          <>
            <AdminAnalytics teachers={teachers} language={language} region={region} onRegion={setRegion} />
            <section className={`${card} overflow-hidden`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D3E6EA] p-4">
                <div className="flex flex-wrap items-center gap-3">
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
                  className={`${input} sm:max-w-xs`}
                />
              </div>
              <div className="hidden sm:grid grid-cols-[1fr_12rem_8rem] gap-4 bg-[#F7FBFC] px-4 py-2 text-xs font-semibold text-[#51607F]">
                <span>{hi ? "शिक्षक" : "Teacher"}</span>
                <span>{hi ? "प्रगति" : "Progress"}</span>
                <span className="text-right">{hi ? "गृहकार्य अंक" : "Homework score"}</span>
              </div>
              {shown.length === 0 && <p className="p-4 text-sm text-[#51607F]">{hi ? "कोई शिक्षक नहीं मिला।" : "No teachers found."}</p>}
              {shown.map((teacher) => {
                const stats = teacherStats(teacher);
                return (
                  <button
                    key={teacher.id}
                    onClick={() => select(teacher.id)}
                    className="grid w-full grid-cols-1 sm:grid-cols-[1fr_12rem_8rem] items-center gap-2 sm:gap-4 border-t border-[#D3E6EA] px-4 py-3 text-left text-sm hover:bg-[#F0F8FA]"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Avatar name={teacher.name} />
                      <span className="min-w-0">
                        <span className="block font-semibold break-words">{teacher.name || (hi ? "बिना नाम" : "No name")}</span>
                        <span className="block text-xs text-[#51607F]">{teacher.state || "—"}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="h-2 flex-1 rounded-full bg-[#DCEBEE] overflow-hidden">
                        <span className="block h-full rounded-full" style={{ width: `${stats.progress}%`, background: "var(--viz-teacher)" }} />
                      </span>
                      <span className="w-10 text-right text-xs text-[#51607F]">{stats.progress}%</span>
                    </span>
                    <span className="sm:text-right font-semibold">
                      <span className="sm:hidden font-normal text-xs text-[#51607F]">{hi ? "गृहकार्य अंक " : "Homework score "}</span>
                      {show(stats.score)}
                    </span>
                  </button>
                );
              })}
            </section>
          </>
        )
      )}
    </AdminShell>
  );
}
