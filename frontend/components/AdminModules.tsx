"use client";

import { useState, type FormEvent } from "react";
import { API_URL, authHeaders, errorText } from "../lib/api";
import { categories } from "../lib/courses";
import { reloadModules, useCustomModules } from "../lib/customModules";

const empty = { title: "", title_hi: "", category: "Digital Teaching", youtube_url: "", form_url: "", description: "" };

export default function AdminModules({ language }: { language: "en" | "hi" }) {
  const hi = language === "hi";
  const { list } = useCustomModules();
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function send(path: string, method: string, body?: object) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: await authHeaders({ required: true }),
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(errorText(data.detail, hi ? "सहेजा नहीं जा सका।" : "Could not save."));
      await reloadModules();
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    if (await send("/admin/modules", "POST", form)) {
      setForm(empty);
      setMessage(
        hi
          ? "मॉड्यूल सभी के लिए जुड़ गया। AI के पाठ और प्रश्न कुछ मिनटों में आएँगे।"
          : "Module published for everyone. AI lessons and questions appear in a few minutes."
      );
    }
  }

  const input = "w-full p-3 rounded-lg border border-[#D3E6EA] bg-white text-sm";
  const field = (key: keyof typeof empty, label: string, required = true, type = "text") => (
    <label className="block text-sm font-semibold">
      {label}
      <input
        type={type}
        required={required}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={`${input} mt-1 font-normal`}
      />
    </label>
  );

  return (
    <section className="bg-white border border-[#D3E6EA] rounded-xl p-5 mb-6">
      <h2 className="font-bold text-lg mb-4">{hi ? "नया मॉड्यूल जोड़ें" : "Add a module"}</h2>
      <form onSubmit={add} className="grid sm:grid-cols-2 gap-4">
        {field("title", hi ? "शीर्षक (अंग्रेज़ी)" : "Title")}
        {field("title_hi", hi ? "शीर्षक (हिंदी, वैकल्पिक)" : "Hindi title (optional)", false)}
        {field("youtube_url", hi ? "YouTube लिंक" : "YouTube link", true, "url")}
        {field("form_url", hi ? "गृहकार्य Google Form (वैकल्पिक)" : "Homework Google Form (optional)", false, "url")}
        <label className="block text-sm font-semibold">
          {hi ? "श्रेणी" : "Category"}
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${input} mt-1 font-normal`}>
            {categories.filter((c) => c !== "All").map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {field("description", hi ? "छोटा विवरण" : "Short description")}
        <button disabled={busy} className="sm:col-span-2 sm:justify-self-end px-6 py-2.5 rounded-lg bg-[#262671] border border-[#262671] text-white text-sm font-semibold disabled:opacity-50">
          {busy ? (hi ? "सहेजा जा रहा है..." : "Saving...") : hi ? "प्रकाशित करें" : "Publish module"}
        </button>
      </form>
      {message && <p role="status" className="mt-3 text-sm">{message}</p>}
      {list.map((m) => (
        <div key={m.id} className="flex justify-between gap-3 border-t border-[#D3E6EA] mt-3 pt-3 text-sm">
          <span>{m.title}</span>
          <button
            disabled={busy}
            onClick={() => {
              if (confirm(hi ? "यह मॉड्यूल सभी के लिए हटाएँ?" : "Remove this module for everyone?")) send(`/admin/modules/${m.id}`, "DELETE");
            }}
            className="text-red-600 font-semibold"
          >
            {hi ? "हटाएँ" : "Remove"}
          </button>
        </div>
      ))}
    </section>
  );
}
