"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { API_URL, authHeaders, errorText } from "../lib/api";
import { courses } from "../lib/courses";

export default function AdminMedia({ language }: { language: "en" | "hi" }) {
  const hi = language === "hi";
  const [courseId, setCourseId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    const { data } = await supabase.from("homework_media").select("course_id, name");
    setFiles(Object.fromEntries((data ?? []).map((row) => [row.course_id, row.name])));
  }

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, []);

  async function call(path: string, method: string, body?: object) {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: await authHeaders({ required: true }),
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(errorText(data.detail, "Could not save."));
    return data;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      await load();
      setMessage(hi ? "हो गया।" : "Done.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const upload = () =>
    run(async () => {
      if (!courseId || !file) throw new Error(hi ? "मॉड्यूल और फ़ाइल चुनें।" : "Choose a module and a file.");
      if (file.size > 50 * 1024 * 1024) throw new Error(hi ? "फ़ाइल 50 MB से बड़ी है।" : "The file is larger than 50 MB.");
      const link = await call("/admin/media/upload-url", "POST", { course_id: courseId, filename: file.name });
      const { error } = await supabase.storage
        .from("homework-media")
        .uploadToSignedUrl(link.path, link.token, file, { contentType: file.type });
      if (error) throw error;
      await call("/admin/media", "POST", { course_id: courseId, path: link.path, name: file.name });
      setFile(null);
    });

  const input = "w-full p-3 rounded-lg border border-[#D3E6EA] bg-white text-sm";

  return (
    <section className="bg-white border border-[#D3E6EA] rounded-xl p-5 mb-6">
      <h2 className="font-bold text-lg mb-1">{hi ? "गृहकार्य मीडिया" : "Homework media"}</h2>
      <p className="text-xs text-[#51607F] mb-4">
        {hi ? "चित्र, वीडियो या PDF, अधिकतम 50 MB। हर मॉड्यूल के लिए एक फ़ाइल।" : "Image, video or PDF up to 50 MB. One file per module."}
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <select aria-label="Module" value={courseId} onChange={(e) => setCourseId(e.target.value)} className={input}>
          <option value="">{hi ? "मॉड्यूल चुनें" : "Choose a module"}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{hi ? c.hindi : c.title}</option>
          ))}
        </select>
        <input
          key={file ? "chosen" : "empty"}
          aria-label="File"
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.mp4,.webm,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className={input}
        />
      </div>
      <button onClick={upload} disabled={busy} className="mt-3 px-6 py-2.5 rounded-lg bg-[#262671] text-white text-sm font-semibold disabled:opacity-50">
        {busy ? (hi ? "अपलोड हो रहा है..." : "Uploading...") : hi ? "अपलोड करें" : "Upload"}
      </button>
      {message && <p role="status" className="mt-3 text-sm">{message}</p>}
      {Object.entries(files).map(([id, name]) => (
        <div key={id} className="flex justify-between gap-3 border-t border-[#D3E6EA] mt-3 pt-3 text-sm">
          <span className="min-w-0 break-words">{courses.find((c) => String(c.id) === id)?.title ?? id}: {name}</span>
          <button disabled={busy} onClick={() => run(async () => { await call(`/admin/media/${id}`, "DELETE"); })} className="text-red-600 font-semibold">
            {hi ? "हटाएँ" : "Remove"}
          </button>
        </div>
      ))}
    </section>
  );
}
