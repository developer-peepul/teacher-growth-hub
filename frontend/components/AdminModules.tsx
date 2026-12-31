"use client";

import { useState, type FormEvent } from "react";
import { API_URL, authHeaders, errorText } from "../lib/api";
import { categories } from "../lib/courses";
import { reloadModules, useCustomModules } from "../lib/customModules";
import { card, dangerButton, input, label as labelStyle, primaryButton } from "../lib/adminUi";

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

  const field = (key: keyof typeof empty, label: string, required = true, type = "text") => (
    <label className={labelStyle}>
      {label}
      <input
        type={type}
        required={required}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={input}
      />
    </label>
  );

  return (
    <section className={`${card} p-6 mb-6`}>
      <h2 className="font-bold text-lg mb-4">{hi ? "नया मॉड्यूल जोड़ें" : "Add a module"}</h2>
      <form onSubmit={add} className="grid sm:grid-cols-2 gap-4">
        {field("title", hi ? "शीर्षक (अंग्रेज़ी)" : "Title")}
        {field("title_hi", hi ? "शीर्षक (हिंदी, वैकल्पिक)" : "Hindi title (optional)", false)}
        {field("youtube_url", hi ? "YouTube लिंक" : "YouTube link", true, "url")}
        {field("form_url", hi ? "गृहकार्य Google Form (वैकल्पिक)" : "Homework Google Form (optional)", false, "url")}
        <label className={labelStyle}>
          {hi ? "श्रेणी" : "Category"}
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={input}>
            {categories.filter((c) => c !== "All").map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {field("description", hi ? "छोटा विवरण" : "Short description")}
        <button disabled={busy} className={`${primaryButton} sm:col-span-2 sm:justify-self-end`}>
          {busy ? (hi ? "सहेजा जा रहा है..." : "Saving...") : hi ? "प्रकाशित करें" : "Publish module"}
        </button>
      </form>
      {message && <p role="status" className="mt-3 text-sm">{message}</p>}
      {list.map((m) => (
        <div key={m.id} className="flex items-center justify-between gap-3 border-t border-[#D3E6EA] mt-3 pt-3 text-sm">
          <span>{m.title}</span>
          <button
            disabled={busy}
            onClick={() => {
              if (confirm(hi ? "यह मॉड्यूल सभी के लिए हटाएँ?" : "Remove this module for everyone?")) send(`/admin/modules/${m.id}`, "DELETE");
            }}
            className={dangerButton}
          >
            {hi ? "हटाएँ" : "Remove"}
          </button>
        </div>
      ))}
    </section>
  );
}
