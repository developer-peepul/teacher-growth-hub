"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const groups = [
  ["strengths", "Teaching Strengths", "आपकी शिक्षण क्षमताएँ"],
  ["classroom_challenges", "Classroom Challenges", "कक्षा की चुनौतियाँ"],
  ["learning_interests", "Learning Interests", "सीखने की रुचियाँ"],
  ["learning_needs", "Learning Needs", "सीखने की आवश्यकताएँ"],
  ["preferred_strategies", "Preferred Strategies", "उपयोगी शिक्षण रणनीतियाँ"],
] as const;

type Insights = Partial<Record<(typeof groups)[number][0], string[]>> & {
  overall_insight?: string;
};

export default function LearningInsights({ language }: { language: "en" | "hi" }) {
  const [insights, setInsights] = useState<Insights | null>(null);
  const hi = language === "hi";

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const result = await supabase
        .from("teacher_learning_insights")
        .select("*")
        .eq("teacher_id", data.user.id)
        .maybeSingle();
      setInsights(result.data);
    }
    load();
  }, []);

  if (!insights) return null;

  return (
    <section className="mt-9 bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 sm:p-6">
      <h2 className="font-bold text-lg mb-3">{hi ? "आपकी सीखने की जानकारी" : "Your Learning Insights"}</h2>
      {insights.overall_insight && <p className="text-sm leading-7 mb-4">{insights.overall_insight}</p>}
      <div className="grid sm:grid-cols-2 gap-4">
        {groups.map(([key, en, hindi]) =>
          insights[key]?.length ? (
            <div key={key} className="bg-[#F4FAFB] border border-[#D3E6EA] rounded-lg p-4">
              <h3 className="text-sm font-semibold mb-2">{hi ? hindi : en}</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-[#51607F]">
                {insights[key].map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null
        )}
      </div>
    </section>
  );
}
