"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { API_URL, authHeaders, errorText } from "../lib/api";
import { homeworkByCourse } from "../lib/homework";

const BUCKET = "homework-videos";
const MAX_BYTES = 50 * 1024 * 1024;
const STALE_MS = 10 * 60 * 1000;
const TYPES: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  "3gp": "video/3gpp",
};

type Submission = {
  id: string;
  algorithm: string;
  status: "processing" | "done" | "failed";
  created_at: string;
  analysis: {
    is_project_video: boolean;
    met: number;
    total: number;
    checks: { id: string; status: string; comment: string }[];
    algorithm_feedback: string;
    strengths: string[];
    improvements: string[];
    summary: string;
  } | null;
};

const labels = {
  en: {
    algorithm: "Your algorithm",
    placeholder: "1. Start\n2. When the up button is tapped, move the rabbit up one step\n3. ...",
    video: "Video of your project (MP4, MOV, WEBM or 3GP, up to 50 MB)",
    privacy: "The video is sent to Google’s AI for checking. Do not include students’ faces or names.",
    submit: "Submit homework",
    uploading: "Uploading your video... keep this page open.",
    checking: "Your homework is being checked. This can take a few minutes. You can leave this page and come back.",
    needAlgorithm: "Please write your algorithm (at least a few steps).",
    needVideo: "Please choose your video.",
    badType: "Please choose an MP4, MOV, WEBM or 3GP video.",
    tooBig: "The video is larger than 50 MB. Record a shorter one or lower the quality.",
    uploadFailed: "The video could not be uploaded. Check your internet and try again.",
    submitFailed: "Your homework could not be submitted. Please try again.",
    loadFailed: "Your homework could not be loaded. Please refresh the page.",
    failed: "The check did not finish. Please submit your video again.",
    result: "AI feedback",
    score: "checklist items seen working",
    notProject: "The video does not look like this project. Please check that you attached the right one.",
    met: "Done",
    not_met: "Needs work",
    not_seen: "Not shown",
    aboutAlgorithm: "About your algorithm",
    strengths: "What went well",
    improvements: "What to improve",
    note: "AI can make mistakes. This is guidance, not a final grade.",
    again: "To try again, submit a new video below.",
    help: "Watch the help video",
  },
  hi: {
    algorithm: "आपका एल्गोरिदम",
    placeholder: "1. शुरू करें\n2. ऊपर वाला बटन दबाने पर खरगोश एक कदम ऊपर जाए\n3. ...",
    video: "आपके प्रोजेक्ट का वीडियो (MP4, MOV, WEBM या 3GP, अधिकतम 50 MB)",
    privacy: "जाँच के लिए वीडियो Google के AI को भेजा जाता है। विद्यार्थियों के चेहरे या नाम शामिल न करें।",
    submit: "गृहकार्य जमा करें",
    uploading: "वीडियो अपलोड हो रहा है... यह पेज खुला रखें।",
    checking: "आपके गृहकार्य की जाँच हो रही है। इसमें कुछ मिनट लग सकते हैं। आप बाद में वापस आ सकते हैं।",
    needAlgorithm: "कृपया अपना एल्गोरिदम लिखें (कम से कम कुछ चरण)।",
    needVideo: "कृपया अपना वीडियो चुनें।",
    badType: "कृपया MP4, MOV, WEBM या 3GP वीडियो चुनें।",
    tooBig: "वीडियो 50 MB से बड़ा है। छोटा वीडियो बनाएँ या क्वालिटी कम करें।",
    uploadFailed: "वीडियो अपलोड नहीं हो सका। इंटरनेट जाँचकर दोबारा प्रयास करें।",
    submitFailed: "गृहकार्य जमा नहीं हो सका। कृपया दोबारा प्रयास करें।",
    loadFailed: "आपका गृहकार्य लोड नहीं हो सका। कृपया पेज रीफ़्रेश करें।",
    failed: "जाँच पूरी नहीं हो सकी। कृपया अपना वीडियो दोबारा जमा करें।",
    result: "AI प्रतिक्रिया",
    score: "चेकलिस्ट बिंदु सही चलते दिखे",
    notProject: "वीडियो इस प्रोजेक्ट का नहीं लगता। कृपया जाँचें कि आपने सही वीडियो जोड़ा है।",
    met: "पूरा",
    not_met: "सुधार चाहिए",
    not_seen: "नहीं दिखाया",
    aboutAlgorithm: "आपके एल्गोरिदम के बारे में",
    strengths: "क्या अच्छा रहा",
    improvements: "क्या सुधारें",
    note: "AI से गलती हो सकती है। यह मार्गदर्शन है, अंतिम ग्रेड नहीं।",
    again: "दोबारा प्रयास के लिए नीचे नया वीडियो जमा करें।",
    help: "सहायता वीडियो देखें",
  },
};

const badge: Record<string, string> = {
  met: "bg-[#CFF1F5] text-green-700",
  not_met: "bg-[#F5F0F8] text-red-600",
  not_seen: "bg-slate-100 text-[#51607F]",
};

export default function HomeworkSection({
  courseId,
  teacherId,
  language,
}: {
  courseId: string;
  teacherId: string;
  language: "en" | "hi";
}) {
  const homework = homeworkByCourse[courseId];
  const [latest, setLatest] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [algorithm, setAlgorithm] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  // Remembered so that a failed submit does not upload the same video twice.
  const [uploaded, setUploaded] = useState<{ file: File; path: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<keyof typeof labels.en | "">("");
  const [serverError, setServerError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from("homework_submissions")
      .select("id, algorithm, status, created_at, analysis")
      .eq("teacher_id", teacherId)
      .eq("course_id", courseId)
      .order("created_at", { ascending: false })
      .limit(1);

    setLoadError(Boolean(queryError));
    if (!queryError) setLatest((data?.[0] as Submission) ?? null);
    setNow(Date.now());
    setLoading(false);
  }, [teacherId, courseId]);

  const stale =
    latest?.status === "processing" &&
    now - new Date(latest.created_at).getTime() > STALE_MS;
  const checking = latest?.status === "processing" && !stale;

  useEffect(() => {
    if (!homework) return;
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [homework, load]);

  useEffect(() => {
    if (!checking) return;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [checking, load]);

  if (!homework) return null;

  const text = homework[language];
  const t = labels[language];
  const written = algorithm ?? latest?.algorithm ?? "";
  const analysis = latest?.status === "done" ? latest.analysis : null;

  async function submit() {
    if (busy || checking) return;
    setError("");
    setServerError("");

    if (written.trim().length < 30) return setError("needAlgorithm");
    if (!file) return setError("needVideo");
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!TYPES[extension]) return setError("badType");
    if (file.size > MAX_BYTES) return setError("tooBig");

    setBusy(true);
    try {
      let path = uploaded?.file === file ? uploaded.path : "";
      if (!path) {
        path = `${teacherId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { contentType: TYPES[extension] });
        if (uploadError) {
          console.error("Homework upload failed:", uploadError);
          setError("uploadFailed");
          return;
        }
        setUploaded({ file, path });
      }

      const response = await fetch(`${API_URL}/homework/submit`, {
        method: "POST",
        headers: await authHeaders({ required: true }),
        body: JSON.stringify({
          course_id: courseId,
          video_path: path,
          algorithm: written,
          language,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setServerError(errorText(data.detail, t.submitFailed));
        return;
      }

      setUploaded(null);
      setFile(null);
      await load();
    } catch (submitError) {
      console.error("Homework submit failed:", submitError);
      setError("submitFailed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="homework"
      className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-6 md:p-8 mt-6"
    >
      <h2 className="text-xl font-bold mb-3">{text.title}</h2>
      <p className="text-sm leading-6">{text.intro}</p>
      <ol className="list-decimal pl-5 mt-3 space-y-1 text-sm leading-6">
        {text.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {homework.helpVideoUrl && (
        <a
          href={homework.helpVideoUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-block mt-3 text-sm font-semibold text-[#0A7FA6] underline"
        >
          {t.help}
        </a>
      )}

      {loading ? null : loadError ? (
        <p className="mt-5 text-sm text-red-600">{t.loadFailed}</p>
      ) : (
        <>
          <div aria-live="polite">
            {checking && (
              <p className="mt-5 p-4 rounded-lg bg-[#CFF1F5] text-sm">{t.checking}</p>
            )}
            {(stale || latest?.status === "failed") && (
              <p className="mt-5 text-sm text-red-600">{t.failed}</p>
            )}

            {analysis && (
              <div className="mt-6 bg-[#F4FAFB] border border-[#D3E6EA] rounded-xl p-5 text-sm">
                <h3 className="font-bold text-lg">{t.result}</h3>
                <p className="font-semibold mt-1">
                  {analysis.met} / {analysis.total} {t.score}
                </p>
                {!analysis.is_project_video && (
                  <p className="mt-2 text-red-600">{t.notProject}</p>
                )}
                <p className="mt-2 leading-6">{analysis.summary}</p>

                <ul className="mt-4 space-y-3">
                  {analysis.checks.map((check) => (
                    <li key={check.id} className="flex flex-col sm:flex-row gap-1 sm:gap-3">
                      <span
                        className={`h-fit w-fit sm:w-28 shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-center ${badge[check.status]}`}
                      >
                        {t[check.status as "met" | "not_met" | "not_seen"]}
                      </span>
                      <span className="leading-6">
                        <strong>{text.checklist[check.id] ?? check.id}</strong>
                        {check.comment && <span className="block text-[#51607F]">{check.comment}</span>}
                      </span>
                    </li>
                  ))}
                </ul>

                {analysis.algorithm_feedback && (
                  <>
                    <h4 className="font-bold mt-4">{t.aboutAlgorithm}</h4>
                    <p className="leading-6">{analysis.algorithm_feedback}</p>
                  </>
                )}
                {(["strengths", "improvements"] as const).map((key) =>
                  analysis[key].length ? (
                    <div key={key}>
                      <h4 className="font-bold mt-4">{t[key]}</h4>
                      <ul className="list-disc pl-5 leading-6">
                        {analysis[key].map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null
                )}
                <p className="mt-4 text-xs text-[#51607F]">{t.note} {t.again}</p>
              </div>
            )}
          </div>

          {!checking && (
            <div className="mt-6">
              <label htmlFor="homework-algorithm" className="block text-sm font-bold mb-2">
                {t.algorithm}
              </label>
              <textarea
                id="homework-algorithm"
                value={written}
                onChange={(event) => setAlgorithm(event.target.value)}
                placeholder={t.placeholder}
                maxLength={4000}
                disabled={busy}
                className="w-full p-3 rounded-lg border border-[#D3E6EA] bg-white text-sm outline-none focus:border-[#262671] min-h-40 disabled:opacity-60"
              />

              <label htmlFor="homework-video" className="block text-sm font-bold mt-4 mb-2">
                {t.video}
              </label>
              <input
                id="homework-video"
                // Cleared after a submit.
                key={latest?.id ?? "new"}
                type="file"
                accept=".mp4,.mov,.webm,.3gp,video/mp4,video/quicktime,video/webm,video/3gpp"
                disabled={busy}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="block w-full text-sm"
              />
              <p className="text-xs text-[#51607F] mt-2">{t.privacy}</p>

              {(error || serverError) && (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  {error ? t[error] : serverError}
                </p>
              )}
              {busy && <p className="mt-3 text-sm">{t.uploading}</p>}

              <button
                onClick={submit}
                disabled={busy}
                className="mt-4 px-5 py-2 bg-[#262671] border border-[#262671] text-white hover:bg-[#181850] rounded-lg text-sm disabled:opacity-50"
              >
                {t.submit}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
