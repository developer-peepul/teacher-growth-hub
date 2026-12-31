"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// The file an administrator attached to this module's homework, if any.
export default function HomeworkMedia({ courseId, language }: { courseId: string; language: "en" | "hi" }) {
  const [media, setMedia] = useState<{ path: string; name: string } | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("homework_media")
      .select("path, name")
      .eq("course_id", courseId)
      .maybeSingle()
      .then(({ data }) => active && setMedia(data));
    return () => {
      active = false;
    };
  }, [courseId]);

  if (!media) return null;
  const url = supabase.storage.from("homework-media").getPublicUrl(media.path).data.publicUrl;

  return (
    <section className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-6 mt-6">
      <h2 className="text-xl font-bold mb-3">{language === "hi" ? "गृहकार्य सामग्री" : "Homework material"}</h2>
      {/\.(png|jpe?g|webp)$/i.test(media.path) ? (
        <img src={url} alt={media.name} className="max-w-full rounded-lg" />
      ) : /\.(mp4|webm)$/i.test(media.path) ? (
        <video src={url} controls preload="metadata" className="w-full max-w-3xl rounded-lg" />
      ) : (
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#0A7FA6] underline">
          {media.name}
        </a>
      )}
    </section>
  );
}
