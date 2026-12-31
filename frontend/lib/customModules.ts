"use client";

// Modules added from the admin page are stored in Supabase. This loads them and
// adds them to the same lists the built-in modules use.
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "./supabase";
import { courses } from "./courses";
import { courseData, hindiCourseData } from "./courseContent";
import type { ModuleText } from "./modules";

export type CustomModule = {
  id: number;
  title: string;
  title_hi: string;
  description: string;
  category: string;
  youtube: string;
  form_url: string;
  content: { minutes: number; en: ModuleText; hi: ModuleText } | null;
};

export const formLinks: Record<string, string> = {};
let state = { version: 0, loaded: false, list: [] as CustomModule[] };
const initial = state;
const listeners = new Set<() => void>();

function apply(list: CustomModule[]) {
  for (const old of state.list) {
    const index = courses.findIndex((c) => c.id === old.id);
    if (index >= 0) courses.splice(index, 1);
    delete courseData[String(old.id)];
    delete hindiCourseData[String(old.id)];
    delete formLinks[String(old.id)];
  }
  for (const m of list) {
    const id = String(m.id);
    const en = m.content?.en;
    const hi = m.content?.hi;
    const title = m.title;
    const titleHi = m.title_hi || hi?.title || m.title;
    const minutes = m.content?.minutes ?? 15;
    const lessons = en?.lessons ?? [
      { title, start: 0, content: [m.description], activity: "How will you use this in your classroom?", questions: [] },
    ];
    const hindiLessons = hi?.lessons ?? [
      { title: titleHi, start: 0, content: [m.description], activity: "आप इसे अपनी कक्षा में कैसे उपयोग करेंगे?", questions: [] },
    ];
    courseData[id] = {
      title,
      category: m.category,
      description: m.description,
      duration: `${minutes} min`,
      level: "Beginner",
      youtube: m.youtube,
      summary: en?.summary,
      lessons: lessons.map((lesson) => ({ ...lesson, duration: "" })),
    };
    hindiCourseData[id] = {
      title: titleHi,
      category: m.category,
      description: hi?.description ?? m.description,
      level: "शुरुआती",
      summary: hi?.summary,
      lessons: hindiLessons,
    };
    courses.push({
      id: m.id,
      title,
      hindi: titleHi,
      category: m.category,
      hindiCategory: courses.find((c) => c.category === m.category)?.hindiCategory ?? m.category,
      description: m.description,
      hindiDescription: hi?.description ?? m.description,
      duration: `${minutes} min`,
      hindiDuration: `${minutes} मिनट`,
      level: "Beginner",
      hindiLevel: "शुरुआती",
      tag: "New",
      hindiTag: "नया",
      youtube: m.youtube,
      lessons: lessons.length,
    });
    if (m.form_url) formLinks[id] = m.form_url;
  }
}

export async function reloadModules() {
  const { data, error } = await supabase.from("custom_modules").select("*").order("id");
  const list = error ? state.list : ((data ?? []) as CustomModule[]);
  if (!error) apply(list);
  state = { version: state.version + 1, loaded: true, list };
  listeners.forEach((listener) => listener());
}

export function useCustomModules() {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => initial
  );
  useEffect(() => {
    reloadModules();
  }, []);
  return current;
}
