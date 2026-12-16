"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type Tool = {
  id: string;
  icon: keyof typeof iconPaths;
  title: string;
  hindi: string;
  description: string;
  hindiDescription: string;
};

const tools: Tool[] = [
  {
    id: "lesson",
    icon: "lesson",
    title: "Create Lesson Plans",
    hindi: "पाठ योजना बनाएँ",
    description: "Prepare structured lesson plans for your classroom.",
    hindiDescription: "अपनी कक्षा के लिए व्यवस्थित पाठ योजनाएँ तैयार करें।",
  },
  {
    id: "worksheet",
    icon: "worksheet",
    title: "Worksheets & Quizzes",
    hindi: "वर्कशीट और प्रश्नोत्तरी",
    description: "Prepare practice worksheets, questions and quizzes.",
    hindiDescription: "अभ्यास वर्कशीट, प्रश्न और प्रश्नोत्तरी तैयार करें।",
  },
  {
    id: "activities",
    icon: "target",
    title: "Classroom Activities",
    hindi: "कक्षा गतिविधियाँ",
    description: "Discover engaging activities for your students.",
    hindiDescription: "विद्यार्थियों के लिए रोचक गतिविधियाँ खोजें।",
  },
  {
    id: "concept",
    icon: "book",
    title: "Explain Difficult Concepts",
    hindi: "कठिन अवधारणाएँ समझाएँ",
    description: "Find simple ways to explain difficult topics.",
    hindiDescription: "कठिन विषयों को सरलता से समझाने के तरीके पाएँ।",
  },
  {
    id: "challenge",
    icon: "chat",
    title: "Solve Teaching Challenges",
    hindi: "शिक्षण की चुनौतियों का समाधान",
    description: "Explore practical solutions to classroom problems.",
    hindiDescription: "कक्षा की समस्याओं के व्यावहारिक समाधान खोजें।",
  },
  {
    id: "resources",
    icon: "monitor",
    title: "Teaching Resources",
    hindi: "शिक्षण सामग्री",
    description: "Prepare useful resources for everyday teaching.",
    hindiDescription: "रोज़मर्रा के शिक्षण के लिए उपयोगी सामग्री तैयार करें।",
  },
];

// Every AI request carries the teacher's login token so the server can
// check who is asking.
async function authHeaders() {
  const { data, error } = await supabase.auth.getSession();

  const token = data.session?.access_token;

  if (error || !token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

function errorText(detail: unknown, fallback: string) {
  return typeof detail === "string" && detail ? detail : fallback;
}

export default function AIAssistantPage() {
  const router = useRouter();

  const [language, setLanguage] = useState<"en" | "hi">("en");

  // Read the saved language after the page loads, and re-check whenever the
  // page is shown again, so a change made on the dashboard always applies.
  useEffect(() => {
    const sync = () =>
      setLanguage(localStorage.getItem("language") === "hi" ? "hi" : "en");

    sync();
    window.addEventListener("pageshow", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const [selectedTool, setSelectedTool] = useState("lesson");

  // Opened from a dashboard card, e.g. /ai-assistant?tool=worksheet
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tool");
    if (wanted && tools.some((tool) => tool.id === wanted)) {
      setSelectedTool(wanted);
    }
  }, []);
  const [schoolClass, setSchoolClass] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [notice, setNotice] = useState("");
  const [generatedContent, setGeneratedContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const responseRef = useRef<HTMLDivElement>(null);

  // Conversation with the assistant
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = chatScrollRef.current;
    if (box && chatMessages.length > 0) {
      box.scrollTop = box.scrollHeight;
    }
  }, [chatMessages, chatSending]);

  const hi = language === "hi";

  useEffect(() => {
    let active = true;

    async function checkUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        router.replace("/login");
      }
    }

    checkUser();

    return () => {
      active = false;
    };
  }, [router]);

  const selectedToolDetails = tools.find(
    (tool) => tool.id === selectedTool
  );
  const formattedContent = generatedContent
  // Correct escaped Markdown characters
  .replace(/\\([#*_`~])/g, "$1")
  // Correct escaped mathematical delimiters
  .replace(/\\\\\[/g, "$$")
  .replace(/\\\\\]/g, "$$")
  .replace(/\\\[/g, "$$")
  .replace(/\\\]/g, "$$")
  .replace(/\\\\\(/g, "$")
  .replace(/\\\\\)/g, "$")
  .replace(/\\\(/g, "$")
  .replace(/\\\)/g, "$")
  // Convert HTML line breaks into readable spacing
  .replace(/<br\s*\/?>/gi, " ");
  async function sendChat(text?: string) {
    const message = (text ?? chatInput).trim();

    if (!message || chatSending) return;

    const updated: ChatMessage[] = [
      ...chatMessages,
      { role: "user", content: message },
    ];

    setChatMessages(updated);
    setChatInput("");
    setChatSending(true);

    try {
      const response = await fetch(
        "https://teacher-growth-hub-api-njxg.onrender.com/chat",
        {
          method: "POST",
          headers: await authHeaders(),
          body: JSON.stringify({
            // the server accepts at most 2000 characters per message
            messages: updated.map((m) => ({
              role: m.role,
              content: m.content.slice(0, 2000),
            })),
            language,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(errorText(data.detail, "Chat failed."));
      }

      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            data.reply ||
            (hi ? "उत्तर तैयार नहीं हो सका।" : "I couldn't generate a response."),
        },
      ]);
    } catch (error) {
      console.error("AI chat error:", error);

      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: hi
            ? "उत्तर नहीं मिल सका। कृपया दोबारा प्रयास करें।"
            : "Unable to get a response. Please try again.",
        },
      ]);
    } finally {
      setChatSending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!schoolClass.trim() || !subject.trim() || !topic.trim()) {
      setNotice(
        hi
          ? "कृपया कक्षा, विषय और विषय-वस्तु भरें।"
          : "Please enter your class, subject and topic."
      );
      return;
    }

    setNotice("");
    setGenerationError("");
    setGeneratedContent("");
    setIsGenerating(true);

    try {
      const response = await fetch("https://teacher-growth-hub-api-njxg.onrender.com/generate", {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({
          tool: selectedToolDetails?.title || "Teaching Assistance",
          class_level: schoolClass,
          subject: subject,
          topic: topic,
          details: additionalDetails,
          language: language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(errorText(data.detail, "AI generation failed."));
      }

      setGeneratedContent(data.result || "");
      requestAnimationFrame(() => {
        responseRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    });
    } catch (error) {
      console.error("AI generation error:", error);

      setGenerationError(
        hi
          ? "सामग्री तैयार नहीं हो सकी। कृपया दोबारा प्रयास करें।"
          : "Unable to generate content. Please try again."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <DashboardShell
      language={language}
      title={hi ? "AI शिक्षण सहायक" : "AI Teaching Assistant"}
      activePath="/ai-assistant"
    >
      <PageBanner
        eyebrow={
          hi ? "आपका व्यक्तिगत शिक्षण साथी" : "YOUR PERSONAL TEACHING COMPANION"
        }
        title={
          hi
            ? "अपने शिक्षण के लिए नई संभावनाएँ खोजें"
            : "Make Everyday Teaching Easier"
        }
        text={
          hi
            ? "पाठ योजनाएँ बनाएँ, नए विचार खोजें और अपनी कक्षा की चुनौतियों के लिए उपयोगी समाधान तैयार करें।"
            : "Prepare teaching resources, explore new ideas and find practical support for your classroom."
        }
      />

      {/* CHAT WITH THE ASSISTANT */}
      <section className="mt-9">
        <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D3E6EA] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
              <Icon name="sparkles" className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-[#081849]">
                {hi ? "सहायक से बातचीत करें" : "Chat with your assistant"}
              </h2>
              <p className="text-xs text-[#51607F]">
                {hi
                  ? "शिक्षण से जुड़ा कोई भी सवाल पूछें।"
                  : "Ask anything about your teaching."}
              </p>
            </div>
          </div>

          <div
            ref={chatScrollRef}
            className="h-80 overflow-y-auto p-5 space-y-4 bg-[#F7FBFC]"
          >
            {chatMessages.length === 0 && (
              <div>
                <p className="text-sm text-[#51607F] mb-3">
                  {hi ? "शुरू करने के लिए कोई सवाल चुनें:" : "Try asking:"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(hi
                    ? [
                        "शांत कक्षा के लिए कुछ सुझाव दीजिए",
                        "कमज़ोर विद्यार्थियों की मदद कैसे करें?",
                        "एक रोचक शुरुआती गतिविधि बताइए",
                      ]
                    : [
                        "Give me tips for managing a noisy class",
                        "How can I support weak learners?",
                        "Suggest a quick starter activity",
                      ]
                  ).map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => sendChat(question)}
                      className="text-left text-xs px-3 py-2 rounded-lg bg-white border border-[#D3E6EA] text-[#081849] hover:border-[#262671] transition"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatMessages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {message.role === "user" ? (
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#262671] text-white px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed">
                    {message.content}
                  </div>
                ) : (
                  <div className="max-w-[92%] rounded-2xl rounded-bl-sm bg-white border border-[#D3E6EA] text-[#081849] px-4 py-3 text-sm leading-relaxed [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_strong]:font-bold">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            ))}

            {chatSending && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#D3E6EA] rounded-xl px-4 py-3 text-sm text-[#51607F]">
                  {hi ? "सोच रही हूँ..." : "Thinking..."}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChat();
            }}
            className="p-4 border-t border-[#D3E6EA] bg-white flex items-center gap-3"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              maxLength={2000}
              disabled={chatSending}
              placeholder={hi ? "अपना सवाल लिखें..." : "Type your question..."}
              className="flex-1 min-w-0 border border-[#D3E6EA] rounded-xl px-4 py-3 text-sm text-[#081849] outline-none focus:border-[#262671]"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatSending}
              className="shrink-0 bg-[#262671] text-white rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-40 hover:bg-[#181850]"
            >
              {hi ? "भेजें" : "Send"}
            </button>
          </form>
        </div>
      </section>

      {/* TEACHING TOOLS */}
      <section className="mt-9">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#081849]">
            {hi ? "आपको किस चीज़ में सहायता चाहिए?" : "What would you like help with?"}
          </h2>
          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "अपनी आवश्यकता के अनुसार एक टूल चुनें।"
              : "Choose a tool based on what you need today."}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {tools.map((tool) => {
            const isSelected = selectedTool === tool.id;

            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setSelectedTool(tool.id);
                  setNotice("");
                }}
                aria-pressed={isSelected}
                className={`text-left bg-white border rounded-xl shadow-sm p-5 transition-all hover:shadow-md ${
                  isSelected
                    ? "border-[#262671] ring-1 ring-[#262671]"
                    : "border-[#D3E6EA] hover:border-[#262671]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
                    <Icon name={tool.icon} className="w-6 h-6" />
                  </div>

                  {isSelected && (
                    <span className="text-xs font-semibold text-[#262671] bg-[#CFF1F5] px-2 py-1 rounded">
                      {hi ? "चयनित" : "Selected"}
                    </span>
                  )}
                </div>

                <h3 className="font-semibold text-[#081849] mt-4">
                  {hi ? tool.hindi : tool.title}
                </h3>

                <p className="text-xs text-[#51607F] leading-5 mt-2">
                  {hi ? tool.hindiDescription : tool.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* REQUEST FORM */}
      <section className="mt-10">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#081849]">
            {hi ? "अपनी आवश्यकता बताएँ" : "Tell Us What You Need"}
          </h2>
          <p className="text-sm text-[#51607F] mt-1">
            {hi
              ? "कुछ जानकारी दें ताकि सहायता आपकी कक्षा के अनुसार तैयार की जा सके।"
              : "Share a few details so the teaching support can match your classroom."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 md:p-7"
        >
          <div className="mb-6 pb-5 border-b border-[#D3E6EA]">
            <p className="text-xs font-semibold text-[#0A7FA6] uppercase tracking-wide mb-2">
              {hi ? "चयनित टूल" : "SELECTED TOOL"}
            </p>
            <h3 className="text-lg font-bold text-[#081849]">
              {hi
                ? selectedToolDetails?.hindi
                : selectedToolDetails?.title}
            </h3>
            <p className="text-sm text-[#51607F] mt-1">
              {hi
                ? selectedToolDetails?.hindiDescription
                : selectedToolDetails?.description}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="schoolClass"
                className="block text-sm font-semibold text-[#081849] mb-2"
              >
                {hi ? "कक्षा" : "Class"}
                <span className="text-red-500"> *</span>
              </label>

              <select
                id="schoolClass"
                value={schoolClass}
                onChange={(e) => setSchoolClass(e.target.value)}
                required
                className="w-full border border-[#B9DCE3] rounded-lg px-3 py-3 text-sm text-[#081849] bg-white focus:outline-none focus:ring-2 focus:ring-[#262671]"
              >
                <option value="">
                  {hi ? "कक्षा चुनें" : "Select class"}
                </option>
                {[
                  "Class 1",
                  "Class 2",
                  "Class 3",
                  "Class 4",
                  "Class 5",
                  "Class 6",
                  "Class 7",
                  "Class 8",
                  "Class 9",
                  "Class 10",
                  "Class 11",
                  "Class 12",
                ].map((item) => (
                  <option key={item} value={item}>
                    {hi
                      ? `कक्षा ${item.replace("Class ", "")}`
                      : item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="subject"
                className="block text-sm font-semibold text-[#081849] mb-2"
              >
                {hi ? "विषय" : "Subject"}
                <span className="text-red-500"> *</span>
              </label>

              <input
                id="subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={hi ? "जैसे गणित, विज्ञान..." : "e.g. Mathematics, Science..."}
                required
                className="w-full border border-[#B9DCE3] rounded-lg px-3 py-3 text-sm text-[#081849] bg-white focus:outline-none focus:ring-2 focus:ring-[#262671]"
              />
            </div>
          </div>

          <div className="mt-5">
            <label
              htmlFor="topic"
              className="block text-sm font-semibold text-[#081849] mb-2"
            >
              {hi ? "पाठ या विषय-वस्तु" : "Lesson or Topic"}
              <span className="text-red-500"> *</span>
            </label>

            <input
              id="topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                hi
                  ? "उदाहरण: भिन्न, जल चक्र, प्रकाश..."
                  : "e.g. Fractions, Water Cycle, Light..."
              }
              required
              className="w-full border border-[#B9DCE3] rounded-lg px-3 py-3 text-sm text-[#081849] bg-white focus:outline-none focus:ring-2 focus:ring-[#262671]"
            />
          </div>

          <div className="mt-5">
            <label
              htmlFor="additionalDetails"
              className="block text-sm font-semibold text-[#081849] mb-2"
            >
              {hi ? "अतिरिक्त जानकारी" : "Additional Details"}
              <span className="text-[#51607F] font-normal">
                {" "}
                ({hi ? "वैकल्पिक" : "Optional"})
              </span>
            </label>

            <textarea
              id="additionalDetails"
              rows={5}
              value={additionalDetails}
              onChange={(e) => setAdditionalDetails(e.target.value)}
              placeholder={
                hi
                  ? "अपनी कक्षा की आवश्यकताओं, विद्यार्थियों के स्तर या किसी विशेष चुनौती के बारे में बताएँ..."
                  : "Describe your classroom needs, students' learning levels or any specific challenge..."
              }
              className="w-full border border-[#B9DCE3] rounded-lg px-3 py-3 text-sm text-[#081849] bg-white resize-y focus:outline-none focus:ring-2 focus:ring-[#262671]"
            />
          </div>

          {notice && (
            <div
              role="status"
              className="mt-5 p-4 rounded-lg bg-[#EAF4F6] border border-[#B9DCE3] text-sm text-[#0A7FA6] leading-6"
            >
              {notice}
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#51607F]">
              {hi
                ? "* आवश्यक जानकारी"
                : "* Required information"}
            </p>
            <button
              type="submit"
              disabled={isGenerating}
              className="bg-[#262671] hover:bg-[#181850] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm px-6 py-3 rounded-lg transition-colors"
            >
              {isGenerating
                ? hi
                  ? "सामग्री तैयार हो रही है..."
                  : "Generating..."
                : hi
                  ? "सामग्री तैयार करें"
                  : "Generate Content"}
            </button>
          </div>
        </form>
      </section>

      {(isGenerating || generationError || generatedContent) && (
        <section
  ref={responseRef}
  id="ai-response"
  className="mt-8 scroll-mt-24 response-enter bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 md:p-7"
>
          <h2 className="text-xl font-bold text-[#081849] mb-4">
            {hi ? "आपकी तैयार सामग्री" : "Your Generated Content"}
          </h2>

          {isGenerating && (
            <p className="text-sm text-[#51607F]">
              {hi
                ? "कृपया प्रतीक्षा करें। AI आपकी सामग्री तैयार कर रहा है..."
                : "Please wait. AI is preparing your teaching material..."}
            </p>
          )}

          {generationError && (
            <p className="text-sm text-red-600">
              {generationError}
            </p>
          )}

          {generatedContent && (
  <div className="text-[15px] text-[#081849] leading-7">
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        h1: ({ children }) => (
          <h1 className="text-2xl font-bold text-[#262671] mt-7 mb-4">
            {children}
          </h1>
        ),
        h2: ({ children }) => (
          <h2 className="text-xl font-bold text-[#262671] mt-6 mb-3">
            {children}
          </h2>
        ),
        h3: ({ children }) => (
          <h3 className="text-lg font-semibold text-[#0A7FA6] mt-5 mb-2">
            {children}
          </h3>
        ),
        p: ({ children }) => (
          <p className="mb-4 leading-7 text-[#081849]">
            {children}
          </p>
        ),
        strong: ({ children }) => (
          <strong className="font-bold text-[#081849]">
            {children}
          </strong>
        ),
        ul: ({ children }) => (
          <ul className="list-disc pl-6 mb-4 space-y-2">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="list-decimal pl-6 mb-4 space-y-2">
            {children}
          </ol>
        ),
        li: ({ children }) => (
          <li className="pl-1 leading-7">
            {children}
          </li>
        ),
        table: ({ children }) => (
          <div className="overflow-x-auto my-5 rounded-lg border border-[#B9DCE3]">
            <table className="w-full text-sm border-collapse">
              {children}
            </table>
          </div>
        ),
        th: ({ children }) => (
          <th className="bg-[#EAF4F6] text-[#262671] font-bold text-left p-3 border border-[#B9DCE3]">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="p-3 border border-[#B9DCE3] align-top leading-6">
            {children}
          </td>
        ),
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-[#262671] pl-4 py-1 my-4 bg-[#F4FAFB]">
            {children}
          </blockquote>
        ),
        hr: () => (
          <hr className="my-6 border-[#D3E6EA]" />
        ),
        code: ({ children }) => (
          <code className="bg-[#EAF4F6] text-[#0A7FA6] px-1.5 py-0.5 rounded text-sm">
            {children}
          </code>
        ),
      }}
    >
      {formattedContent}
    </ReactMarkdown>
  </div>
)}
        </section>
      )}
    </DashboardShell>
  );
}

/* ---------- Dashboard layout ---------- */

const navItems = [
  { icon: "home" as const, en: "Home", hi: "होम", path: "/" },
  { icon: "book" as const, en: "Learn", hi: "सीखें", path: "/learn" },
  {
    icon: "sparkles" as const,
    en: "AI Teaching Assistant",
    hi: "AI शिक्षण सहायक",
    path: "/ai-assistant",
  },
  { icon: "video" as const, en: "Teacher Shorts", hi: "शिक्षक शॉर्ट्स", path: null },
  { icon: "users" as const, en: "Teacher Community", hi: "शिक्षक समुदाय", path: null },
  { icon: "bulb" as const, en: "Innovation Lab", hi: "इनोवेशन लैब", path: null },
  { icon: "growth" as const, en: "My Growth", hi: "मेरी प्रगति", path: "/my-growth" },
];

type ShellProps = {
  language: "en" | "hi";
  title: string;
  activePath: string;
  children: ReactNode;
};

function DashboardShell({
  language,
  title,
  activePath,
  children,
}: ShellProps) {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const hi = language === "hi";

  useEffect(() => {
    let active = true;

    async function loadName() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;

      const user = data.session.user;

      const { data: profile } = await supabase
        .from("teacher_profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (active) {
        setName(profile?.full_name || user.email || "Teacher");
      }
    }

    loadName();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/login");
  }

  return (
    <main className="font-sans min-h-screen bg-[#F4FAFB] text-[#081849]">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden lg:flex w-64 bg-white border-r border-[#D3E6EA] flex-col fixed inset-y-0 left-0 z-20">
          <div className="px-6 py-5 border-b border-[#D3E6EA]">
            <Image src="/peepul-logo.png" alt="Peepul" width={418} height={122} priority className="h-10 w-auto" />
            <p className="font-bold text-base text-[#081849] mt-3">
              {hi ? "शिक्षक विकास हब" : "Teacher Growth Hub"}
            </p>
            <p className="text-xs text-[#51607F]">
              {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
            </p>
          </div>

          <div className="px-3 py-5 flex-1 overflow-y-auto">
            <p className="text-xs uppercase tracking-wider text-[#081849] font-semibold px-3 mb-3">
              {hi ? "मुख्य मेनू" : "MAIN MENU"}
            </p>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = item.path === activePath;

                return (
                  <button
                    key={item.en}
                    type="button"
                    disabled={!item.path}
                    onClick={() => item.path && router.push(item.path)}
                    className={`w-full text-left flex items-center gap-2 px-2.5 py-3 rounded-xl text-[13px] text-[#081849] transition-colors ${
                      isActive
                        ? "bg-[#CFF1F5] border-l-4 border-[#262671] font-semibold"
                        : item.path
                          ? "hover:bg-[#CFF1F5]"
                          : "cursor-default"
                    }`}
                  >
                    <Icon
                      name={item.icon}
                      className="w-5 h-5 shrink-0 text-[#0A7FA6]"
                    />
                    <span className="flex-1">{hi ? item.hi : item.en}</span>

                    {!item.path && (
                      <span className="text-[10px] font-semibold rounded-full bg-[#EAF4F6] text-[#0A7FA6] px-1.5 py-0.5">
                        {hi ? "जल्द" : "Soon"}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {name && (
            <div className="p-4 border-t border-[#D3E6EA]">
              <div className="flex items-center gap-3 rounded-xl border border-[#D3E6EA] bg-[#F4FAFB] p-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#262671] to-[#25A4B5] text-white flex items-center justify-center font-bold">
                  {name.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate text-[#081849]" title={name}>
                    {name}
                  </p>
                  <p className="text-xs text-[#51607F]">
                    {hi ? "शिक्षक खाता" : "Teacher account"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title={hi ? "लॉगआउट" : "Logout"}
                  aria-label={hi ? "लॉगआउट" : "Logout"}
                  className="shrink-0 rounded-lg p-2 text-[#0A7FA6] hover:bg-[#CFF1F5] transition-colors"
                >
                  <Icon name="logout" />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* MAIN CONTENT */}
        <div className="flex-1 lg:ml-64 min-w-0">
          <header className="bg-white border-b border-[#D3E6EA] sticky top-0 z-10">
            <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">
              <div>
                <Image src="/peepul-logo.png" alt="Peepul" width={418} height={122} priority className="h-7 w-auto lg:hidden" />
                <h2 className="font-semibold text-lg text-[#081849]">{title}</h2>
              </div>

              <div className="flex items-center gap-3">

                {name && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="lg:hidden text-sm text-[#081849] hover:bg-[#CFF1F5] rounded-lg px-3 py-2"
                  >
                    {hi ? "लॉगआउट" : "Logout"}
                  </button>
                )}
              </div>
            </div>

            {/* MOBILE NAVIGATION */}
            <nav className="lg:hidden flex gap-2 overflow-x-auto px-5 pb-3">
              {navItems
                .filter((item) => item.path)
                .map((item) => (
                  <button
                    key={item.en}
                    type="button"
                    onClick={() => router.push(item.path!)}
                    className={`shrink-0 rounded-lg px-3 py-2 text-sm text-[#081849] border border-[#D3E6EA] ${
                      item.path === activePath
                        ? "bg-[#CFF1F5] font-semibold"
                        : "bg-white"
                    }`}
                  >
                    {hi ? item.hi : item.en}
                  </button>
                ))}
            </nav>
          </header>

          <div className="p-5 md:p-8 pb-24 max-w-7xl mx-auto">
            {children}

            <footer className="text-center text-xs text-[#081849] mt-9 pb-5">
              © Teacher Growth Hub | Learn. Apply. Explore. Grow.
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ---------- Page banner ---------- */

type BannerProps = {
  eyebrow: string;
  title: string;
  text: string;
};

function PageBanner({ eyebrow, title, text }: BannerProps) {
  return (
    <section className="rounded-2xl p-7 md:p-10 bg-gradient-to-r from-[#262671] via-[#0A7FA6] to-[#25A4B5] shadow-sm relative overflow-hidden text-white">
      <div className="relative z-10 max-w-2xl">
        <p className="text-white/80 text-sm font-semibold mb-3">{eyebrow}</p>
        <h1 className="text-3xl md:text-4xl font-bold mb-3 text-white">
          {title}
        </h1>
        <p className="text-white/90 text-sm md:text-base leading-relaxed">
          {text}
        </p>
      </div>

      <div className="absolute -right-10 -top-16 w-64 h-64 rounded-full border border-white/15 hidden sm:block" />
      <div className="absolute right-16 -bottom-24 w-56 h-56 rounded-full bg-white/5 hidden sm:block" />
    </section>
  );
}

/* ---------- Icons ---------- */

const iconPaths = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  book: "M4 5a2 2 0 012-2h13v15H6a2 2 0 00-2 2V5zm0 15a2 2 0 002 2h13v-4",
  sparkles: "M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6zM19 16v5M16.5 18.5h5",
  video: "M4 6h11v12H4zM15 10l6-3v10l-6-3",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 14a7 7 0 014 7",
  bulb: "M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V16h8v-1.3A7 7 0 0012 2z",
  growth: "M3 17l6-6 4 4 8-8M15 7h6v6",
  lesson: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  worksheet: "M9 4H6v17h12V4h-3M9 3h6v3H9zM9 12l2 2 4-4",
  chat: "M4 5h16v11H9l-5 4z",
  monitor: "M3 4h18v12H3zM8 20h8M12 16v4",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8",
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
};

function Icon({
  name,
  className = "w-5 h-5",
}: {
  name: keyof typeof iconPaths;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}