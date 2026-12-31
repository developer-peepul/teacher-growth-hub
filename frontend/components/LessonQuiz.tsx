"use client";

import { useState } from "react";
import type { Question } from "../lib/modules";

export default function LessonQuiz({
  questions,
  language,
}: {
  questions: Question[];
  language: "en" | "hi";
}) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const hi = language === "hi";

  return (
    <div className="mt-7">
      <h3 className="text-lg font-bold mb-4">{hi ? "अपनी समझ जाँचें" : "Check your understanding"}</h3>
      <ol className="space-y-5">
        {questions.map((item, number) => (
          <li key={number}>
            <p className="text-sm font-semibold mb-2">
              {number + 1}. {item.question}
            </p>
            <div className="space-y-2">
              {item.options.map((option, index) => {
                const chosen = picked[number];
                const right = chosen !== undefined && index === item.answer;
                const wrong = chosen === index && index !== item.answer;
                return (
                  <button
                    key={index}
                    type="button"
                    aria-pressed={chosen === index}
                    onClick={() => setPicked((all) => ({ ...all, [number]: index }))}
                    className={`block w-full text-left p-3 rounded-lg border text-sm ${
                      right
                        ? "bg-[#CFF1F5] border-[#262671]"
                        : "bg-white border-[#D3E6EA] hover:border-[#262671]"
                    }`}
                  >
                    {option}
                    {right && <span className="ml-2 font-semibold text-green-700">✓</span>}
                    {wrong && <span className="ml-2 font-semibold text-red-600">✗</span>}
                  </button>
                );
              })}
            </div>
            {picked[number] !== undefined && (
              <p aria-live="polite" className="mt-2 text-sm text-[#51607F]">{item.explanation}</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
