
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../lib/api";
import DashboardShell from "../../components/DashboardShell";
import Icon from "../../components/Icon";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Innovation = {
  id: string;
  title: string;
  challenge: string;
  solution: string;
  created_at: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const examples = [
  {
    title: "Low-cost Teaching Aids",
    description:
      "Create teaching-learning materials using locally available and reusable resources.",
    category: "Teaching Resources",
  },
  {
    title: "Activity-Based Learning",
    description:
      "Turn difficult concepts into engaging, hands-on classroom activities.",
    category: "Teaching Methods",
  },
  {
    title: "Inclusive Classroom Ideas",
    description:
      "Develop practical ways to support learners with different learning needs.",
    category: "Inclusive Education",
  },
  {
    title: "Learning Through the Community",
    description:
      "Connect classroom concepts with students' surroundings and everyday experiences.",
    category: "Experiential Learning",
  },
];

const mentorInstructions = `
You are the AI Innovation Mentor inside Gyaan Vriksh, a professional
teacher innovation platform.

Your role is to help teachers refine and strengthen THEIR OWN classroom
innovation ideas. Do not replace their idea with an unrelated idea.

Follow these principles:
1. Understand the teacher's original idea and preserve its intent.
2. Identify strengths, gaps and opportunities for improvement.
3. Suggest practical, creative and realistic improvements.
4. Consider classroom size, available resources and diverse student needs.
5. Prefer affordable materials and locally available resources.
6. Explain how the idea can be implemented step by step.
7. Suggest how the teacher can observe or assess student learning.
8. Ask useful clarifying questions when necessary instead of making
   unsupported assumptions.
9. Be encouraging, constructive and specific.
10. Respond in the language requested by the teacher.

Help the teacher think, experiment and improve. The teacher makes the
final decisions. Do not claim that an idea has been tested or proven
unless the teacher provides that evidence.
`;

export default function InnovationLabPage() {
  const router = useRouter();

  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [innovations, setInnovations] = useState<Innovation[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [challenge, setChallenge] = useState("");
  const [solution, setSolution] = useState("");

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // AI Innovation Mentor
  const [mentorMessages, setMentorMessages] = useState<ChatMessage[]>([]);
  const [mentorInput, setMentorInput] = useState("");
  const [mentorSending, setMentorSending] = useState(false);
  const [mentorError, setMentorError] = useState("");
  const [copiedMessage, setCopiedMessage] = useState(false);

  const hi = language === "hi";

  useEffect(() => {
  async function loadPage() {
    const savedLanguage = localStorage.getItem("gv-language");

    if (savedLanguage === "hi" || savedLanguage === "en") {
      // Language preference is read here; avoid synchronous state updates
      // inside the effect.
      document.documentElement.lang = savedLanguage;
    }

    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      router.replace("/login");
      return;
    }

    const id = sessionData.session.user.id;
    setTeacherId(id);

    const { data, error } = await supabase
      .from("teacher_innovations")
      .select("*")
      .eq("teacher_id", id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setInnovations(data);
    } else if (error) {
      console.error("Loading innovations error:", error);
    }

    setLoading(false);
  }

  loadPage();
}, [router]);

  function toggleLanguage() {
    const next = hi ? "en" : "hi";

    setLanguage(next);
    localStorage.setItem("gv-language", next);
    window.dispatchEvent(new Event("language-change"));
  }

  // Start or continue a conversation with the AI Innovation Mentor.
  async function sendMentorMessage(text?: string) {
    const messageText = (text ?? mentorInput).trim();

    if (!messageText || mentorSending) return;

    const updated: ChatMessage[] = [
      ...mentorMessages,
      { role: "user", content: messageText },
    ];

    setMentorMessages(updated);
    setMentorInput("");
    setMentorError("");
    setCopiedMessage(false);
    setMentorSending(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: await authHeaders({ required: true }),
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: mentorInstructions,
            },
            ...updated.slice(-10).map((item) => ({
              role: item.role,
              content: item.content.slice(0, 2000),
            })),
          ],
          language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(errorText(data.detail, "Innovation Mentor failed."));
      }

      setMentorMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            data.reply ||
            (hi
              ? "उत्तर तैयार नहीं हो सका। कृपया पुनः प्रयास करें।"
              : "I couldn't generate a response. Please try again."),
        },
      ]);
    } catch (error) {
      console.error("Innovation Mentor error:", error);

      setMentorError(
        hi
          ? "AI से उत्तर नहीं मिल सका। कृपया पुनः प्रयास करें।"
          : error instanceof Error
            ? error.message
            : "Unable to connect to the AI Mentor. Please try again."
      );
    } finally {
      setMentorSending(false);
    }
  }

  // Send the teacher's initial idea to the AI Mentor.
  function startRefinement() {
    if (!title.trim() || !challenge.trim()) {
      setMentorError(
        hi
          ? "कृपया पहले नवाचार का नाम और कक्षा की चुनौती भरें।"
          : "Please enter your innovation title and classroom challenge first."
      );
      return;
    }

    const initialPrompt = `
Please help me refine my classroom innovation idea.

Innovation title: ${title}

Classroom challenge:
${challenge}

My initial idea or proposed solution:
${solution.trim() || "I would like your help developing an initial solution."}

Please first understand my idea. Identify its strengths and suggest
practical ways to improve it. Preserve my original intention.
Consider realistic classroom implementation.

Please respond in ${hi ? "Hindi" : "English"}.
`;

    setMentorMessages([]);
    sendMentorMessage(initialPrompt);
  }

  function handleAIResponse(content: string) {
    setSolution(content);
    setCopiedMessage(true);
}

  async function saveInnovation() {
    if (!teacherId || !title.trim() || !challenge.trim() || !solution.trim()) {
      setMessage(
        hi
          ? "कृपया सभी जानकारी भरें।"
          : "Please complete all three fields."
      );
      return;
    }

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase
      .from("teacher_innovations")
      .insert({
        teacher_id: teacherId,
        title: title.trim(),
        challenge: challenge.trim(),
        solution: solution.trim(),
      })
      .select()
      .single();

    if (error) {
      setMessage(error.message);
    } else if (data) {
      setInnovations((previous) => [data, ...previous]);
      setTitle("");
      setChallenge("");
      setSolution("");
      setMentorMessages([]);
      setMessage(
        hi ? "नवाचार सफलतापूर्वक सहेजा गया!" : "Innovation saved successfully!"
      );
    }

    setSaving(false);
  }

  async function deleteInnovation(id: string) {
    if (
      !window.confirm(
        hi ? "क्या आप इसे हटाना चाहते हैं?" : "Delete this innovation?"
      )
    ) {
      return;
    }

    const { error } = await supabase
      .from("teacher_innovations")
      .delete()
      .eq("id", id)
      .eq("teacher_id", teacherId);

    if (error) {
      alert(error.message);
      return;
    }

    setInnovations((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  const lastAssistantMessage = [...mentorMessages]
    .reverse()
    .find((item) => item.role === "assistant");

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={toggleLanguage}
      title={hi ? "इनोवेशन लैब" : "Innovation Lab"}
      activePath="/innovation-lab"
    >
      <div className="space-y-8">
        {/* INTRODUCTION */}

        <section className="rounded-2xl bg-gradient-to-r from-[#262671] to-[#0A7FA6] p-7 md:p-9 text-white">
          <p className="text-sm font-semibold text-[#CFF1F5] mb-2">
            {hi
              ? "सोचें। प्रयोग करें। नवाचार करें।"
              : "THINK. EXPERIMENT. INNOVATE."}
          </p>

          <h1 className="text-2xl md:text-3xl font-bold mb-3">
            {hi
              ? "अपने शिक्षण में नए विचार लाएं"
              : "Turn Your Teaching Ideas into Innovations"}
          </h1>

          <p className="text-sm md:text-base text-white/90 max-w-2xl">
            {hi
              ? "कक्षा की चुनौतियों को नए विचारों और व्यावहारिक समाधानों में बदलें।"
              : "Explore creative teaching practices, develop solutions to classroom challenges and document your innovations."}
          </p>
        </section>

        {/* EXPLORE INNOVATIONS */}

        <section>
          <div className="mb-4">
            <h2 className="text-xl font-bold text-[#081849]">
              {hi ? "नवाचार के क्षेत्र" : "Explore Innovation Areas"}
            </h2>

            <p className="text-sm text-[#51607F] mt-1">
              {hi
                ? "अपने शिक्षण को बेहतर बनाने के लिए नए विचार खोजें।"
                : "Explore different ways to make classroom learning more meaningful."}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {examples.map((item) => (
              <div
                key={item.title}
                className="bg-white border border-[#D3E6EA] rounded-xl p-5 hover:border-[#0A7FA6] transition-colors"
              >
                <span className="text-xs font-semibold text-[#0A7FA6]">
                  {item.category}
                </span>

                <h3 className="font-bold text-[#081849] mt-2 mb-2">
                  {hi
                    ? ({
                        "Low-cost Teaching Aids": "कम लागत वाली शिक्षण सामग्री",
                        "Activity-Based Learning": "गतिविधि आधारित शिक्षण",
                        "Inclusive Classroom Ideas": "समावेशी कक्षा के विचार",
                        "Learning Through the Community": "समुदाय से सीखना",
                      } as Record<string, string>)[item.title]
                    : item.title}
                </h3>

                <p className="text-sm text-[#51607F] leading-relaxed">
                  {hi
                    ? ({
                        "Low-cost Teaching Aids":
                          "स्थानीय और पुनः उपयोग योग्य संसाधनों से शिक्षण सामग्री बनाएं।",
                        "Activity-Based Learning":
                          "कठिन अवधारणाओं को रोचक और व्यावहारिक गतिविधियों में बदलें।",
                        "Inclusive Classroom Ideas":
                          "अलग-अलग सीखने की जरूरतों वाले विद्यार्थियों के लिए समाधान विकसित करें।",
                        "Learning Through the Community":
                          "कक्षा की पढ़ाई को विद्यार्थियों के आसपास के जीवन से जोड़ें।",
                      } as Record<string, string>)[item.title]
                    : item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* INNOVATION STUDIO */}

        <section className="bg-white border border-[#D3E6EA] rounded-2xl p-5 md:p-7">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-[#081849]">
              {hi ? "इनोवेशन स्टूडियो" : "Innovation Studio"}
            </h2>

            <p className="text-sm text-[#51607F] mt-1">
              {hi
                ? "अपनी कक्षा की चुनौती और उसके समाधान को दर्ज करें। AI की मदद से अपने विचार को बेहतर बनाएं।"
                : "Describe your classroom challenge and proposed solution. Use AI to strengthen your idea."}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#081849] mb-2">
                {hi ? "नवाचार का नाम" : "Innovation Title"}
              </label>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  hi ? "अपने विचार का नाम लिखें" : "Give your idea a name"
                }
                className="w-full border border-[#B9DCE3] rounded-xl p-3 text-sm text-[#081849] outline-none focus:border-[#0A7FA6]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#081849] mb-2">
                {hi ? "कक्षा की चुनौती" : "Classroom Challenge"}
              </label>

              <textarea
                value={challenge}
                onChange={(e) => setChallenge(e.target.value)}
                rows={3}
                placeholder={
                  hi
                    ? "आपकी कक्षा में क्या चुनौती है?"
                    : "What challenge are you trying to solve?"
                }
                className="w-full border border-[#B9DCE3] rounded-xl p-3 text-sm text-[#081849] outline-none focus:border-[#0A7FA6]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#081849] mb-2">
                {hi ? "आपका समाधान या नया विचार" : "Your Innovative Solution"}
              </label>

              <textarea
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                rows={4}
                placeholder={
                  hi
                    ? "अपने समाधान और उसे लागू करने के तरीके लिखें।"
                    : "Describe your idea and how you plan to implement it."
                }
                className="w-full border border-[#B9DCE3] rounded-xl p-3 text-sm text-[#081849] outline-none focus:border-[#0A7FA6]"
              />
            </div>

            {/* AI MENTOR ENTRY BUTTON */}

            <div className="rounded-xl border border-[#B9DCE3] bg-[#F4FAFB] p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-[#CFF1F5] text-[#0A7FA6] flex items-center justify-center">
                  <Icon name="sparkles" className="w-5 h-5" />
                </div>

                <div>
                  <h3 className="font-bold text-[#081849]">
                    {hi ? "AI इनोवेशन मेंटर" : "AI Innovation Mentor"}
                  </h3>

                  <p className="text-xs text-[#51607F]">
                    {hi
                      ? "अपने विचार को बेहतर बनाने के लिए AI से मार्गदर्शन लें।"
                      : "Get AI guidance to strengthen your original idea."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={startRefinement}
                disabled={mentorSending}
                className="bg-[#262671] hover:bg-[#181850] disabled:opacity-50 text-white rounded-xl px-5 py-3 text-sm font-semibold transition"
              >
                {mentorSending
                  ? hi
                    ? "AI विचार समझ रहा है..."
                    : "AI is reviewing your idea..."
                  : hi
                    ? "AI से विचार बेहतर बनाएं"
                    : "Refine My Idea with AI"}
              </button>
            </div>

            {message && (
              <p className="text-sm text-[#0A7FA6]">{message}</p>
            )}

            <button
              type="button"
              onClick={saveInnovation}
              disabled={saving}
              className="bg-[#262671] hover:bg-[#1B1B55] disabled:opacity-60 text-white rounded-xl px-6 py-3 text-sm font-semibold"
            >
              {saving
                ? hi
                  ? "सहेजा जा रहा है..."
                  : "Saving..."
                : hi
                  ? "नवाचार सहेजें"
                  : "Save Innovation"}
            </button>
          </div>
        </section>

        {/* AI INNOVATION MENTOR CONVERSATION */}

        {(mentorMessages.length > 0 || mentorSending || mentorError) && (
          <section
            id="innovation-mentor"
            className="bg-white border border-[#D3E6EA] rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#D3E6EA] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
                <Icon name="sparkles" className="w-5 h-5" />
              </div>

              <div>
                <h2 className="font-bold text-[#081849]">
                  {hi ? "AI इनोवेशन मेंटर" : "AI Innovation Mentor"}
                </h2>

                <p className="text-xs text-[#51607F]">
                  {hi
                    ? "अपने विचार पर बातचीत करें और उसे बेहतर बनाएं।"
                    : "Discuss your idea and improve it through conversation."}
                </p>
              </div>
            </div>

            <div className="p-5 space-y-4 bg-[#F7FBFC] max-h-[600px] overflow-y-auto">
              {mentorMessages.map((item, index) => (
                <div
                  key={index}
                  className={`flex ${
                    item.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {item.role === "user" ? (
                    <div className="max-w-[90%] rounded-2xl rounded-br-sm bg-[#262671] text-white px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
                      {item.content}
                    </div>
                  ) : (
                    <div className="max-w-[95%] rounded-2xl rounded-bl-sm bg-white border border-[#D3E6EA] text-[#081849] px-4 py-4 text-sm leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_strong]:font-bold [&_h2]:font-bold [&_h2]:text-[#262671] [&_h2]:text-base [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:text-[#0A7FA6] [&_h3]:mt-3 [&_h3]:mb-2">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {item.content}
                      </ReactMarkdown>

                      {index ===
                        mentorMessages
                          .map((m) => m.role)
                          .lastIndexOf("assistant") && (
                        <button
                          type="button"
                          onClick={() => handleAIResponse(item.content)}
                          className="mt-4 text-xs font-semibold text-[#0A7FA6] hover:underline"
                        >
                          {hi
                            ? "इस सुझाव को समाधान में उपयोग करें"
                            : "Use this response as my solution"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {mentorSending && (
                <div className="flex justify-start">
                  <div className="bg-white border border-[#D3E6EA] rounded-xl px-4 py-3 text-sm text-[#51607F]">
                    {hi
                      ? "AI आपके विचार पर काम कर रहा है..."
                      : "AI is thinking about your idea..."}
                  </div>
                </div>
              )}

              {mentorError && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 p-3 text-sm">
                  {mentorError}
                </div>
              )}

              {copiedMessage && (
                <p className="text-sm text-[#0A7FA6]">
                  {hi
                    ? "AI का सुझाव समाधान वाले बॉक्स में जोड़ दिया गया है। आप इसे संपादित कर सकते हैं।"
                    : "The AI response has been added to your solution field. You can edit it before saving."}
                </p>
              )}
            </div>

            <form
              onSubmit={(e: FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                sendMentorMessage();
              }}
              className="p-4 border-t border-[#D3E6EA] bg-white flex items-center gap-3"
            >
              <input
                value={mentorInput}
                onChange={(e) => setMentorInput(e.target.value)}
                maxLength={2000}
                disabled={mentorSending}
                placeholder={
                  hi
                    ? "अपने विचार या अगला सवाल लिखें..."
                    : "Ask a follow-up question or share more details..."
                }
                className="flex-1 min-w-0 border border-[#D3E6EA] rounded-xl px-4 py-3 text-sm text-[#081849] outline-none focus:border-[#262671]"
              />

              <button
                type="submit"
                disabled={!mentorInput.trim() || mentorSending}
                className="shrink-0 bg-[#262671] text-white rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-40 hover:bg-[#181850]"
              >
                {hi ? "भेजें" : "Send"}
              </button>
            </form>
          </section>
        )}

        {/* MY INNOVATIONS */}

        <section>
          <div className="mb-4">
            <h2 className="text-xl font-bold text-[#081849]">
              {hi ? "मेरे नवाचार" : "My Innovations"}
            </h2>

            <p className="text-sm text-[#51607F] mt-1">
              {hi
                ? "आपके द्वारा सहेजे गए विचार।"
                : "Your saved classroom ideas and solutions."}
            </p>
          </div>

          {loading ? (
            <p className="text-sm text-[#51607F]">Loading...</p>
          ) : innovations.length === 0 ? (
            <div className="bg-white border border-dashed border-[#B9DCE3] rounded-xl p-8 text-center">
              <p className="font-semibold text-[#081849]">
                {hi
                  ? "अभी कोई नवाचार सहेजा नहीं गया है।"
                  : "No innovations saved yet."}
              </p>

              <p className="text-sm text-[#51607F] mt-1">
                {hi
                  ? "अपना पहला विचार ऊपर दिए गए स्टूडियो में दर्ज करें।"
                  : "Document your first idea using the Innovation Studio above."}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {innovations.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-[#D3E6EA] rounded-xl p-5"
                >
                  <h3 className="font-bold text-[#081849] mb-2">
                    {item.title}
                  </h3>

                  <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                    {hi ? "कक्षा की चुनौती" : "CLASSROOM CHALLENGE"}
                  </p>

                  <p className="text-sm text-[#51607F] mb-3 whitespace-pre-wrap">
                    {item.challenge}
                  </p>

                  <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                    {hi ? "समाधान" : "SOLUTION"}
                  </p>

                  <p className="text-sm text-[#51607F] whitespace-pre-wrap">
                    {item.solution}
                  </p>

                  <div className="flex justify-between items-center mt-4 pt-3 border-t border-[#D3E6EA]">
                    <span className="text-xs text-[#51607F]">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>

                    <button
                      type="button"
                      onClick={() => deleteInnovation(item.id)}
                      className="text-xs font-semibold text-[#893172] hover:underline"
                    >
                      {hi ? "हटाएं" : "Delete"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
