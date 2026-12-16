
"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type Tool = {
  id: string;
  title: string;
  hindi: string;
  icon: string;
};

const API_URL = "https://teacher-growth-hub-api-njxg.onrender.com";

// Every AI request carries the teacher's login token.
async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function errorText(detail: unknown, fallback: string) {
  return typeof detail === "string" && detail ? detail : fallback;
}

// Normalize mathematical expressions returned by the AI.
function formatMathContent(content: string) {
  // Convert standard LaTeX display delimiters: \[ ... \]
  const standardMath = content.replace(
    /\\\[\s*([\s\S]*?)\s*\\\]/g,
    (_, formula) => `\n$$\n${formula.trim()}\n$$\n`
  );

  // Convert standalone square-bracket equations: [ ... ]
  return standardMath.replace(
    /^[ \t]*\[\s*([\s\S]*?)\s*\][ \t]*$/gm,
    (match, formula) => {
      const trimmed = formula.trim();

      const looksLikeMath =
        /\\[a-zA-Z]+|[\^_=]|[+\-*\/]/.test(trimmed);

      return looksLikeMath
        ? `\n$$\n${trimmed}\n$$\n`
        : match;
    }
  );
}

const tools: Tool[] = [
  { id: "lesson", title: "Create Lesson Plan", hindi: "पाठ योजना बनाएँ", icon: "book" },
  { id: "worksheet", title: "Worksheets & Quizzes", hindi: "वर्कशीट और क्विज़", icon: "file" },
  { id: "activities", title: "Classroom Activities", hindi: "कक्षा गतिविधियाँ", icon: "target" },
  { id: "concept", title: "Explain Difficult Concepts", hindi: "कठिन विषय समझाएँ", icon: "light" },
  { id: "challenge", title: "Solve Teaching Challenges", hindi: "शिक्षण समस्याएँ हल करें", icon: "users" },
  { id: "resources", title: "Teaching Resources", hindi: "शिक्षण संसाधन", icon: "sparkles" },
];

const iconPaths: Record<string, string> = {
  sparkles: "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z",
  book: "M4 5a2 2 0 012-2h13v17H6a2 2 0 00-2 2V5zM4 20a2 2 0 012-2h13",
  file: "M7 3h8l4 4v14H7zM15 3v5h4M10 13h6M10 17h6",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z",
  light: "M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V16h8v-1.3A7 7 0 0012 2z",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7",
  close: "M18 6L6 18M6 6l12 12",
  send: "M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z",
  minus: "M5 12h14",
  back: "M15 18l-6-6 6-6",
};

function Icon({
  name,
  className = "w-5 h-5",
}: {
  name: string;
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
      className={className}
      aria-hidden="true"
    >
      <path d={iconPaths[name] || iconPaths.sparkles} />
    </svg>
  );
}

export default function AIChatWidget({
  language = "en",
  openTrigger = 0,
}: {
  language?: "en" | "hi";
  openTrigger?: number;
}) {
  const hi = language === "hi";

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);

  const [schoolClass, setSchoolClass] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [details, setDetails] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, selectedTool]);

  useEffect(() => {
    if (openTrigger > 0) {
      setIsOpen(true);
      setIsMinimized(false);
    }
  }, [openTrigger]);

  async function sendMessage() {
    const text = input.trim();

    if (!text || sending) return;

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", content: text },
    ];

    setMessages(updatedMessages);
    setInput("");
    setSending(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content.slice(0, 2000),
          })),
          language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(errorText(data.detail, "Unable to get a response."));
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply || "I couldn't generate a response.",
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function generateResource() {
    if (
      !selectedTool ||
      !schoolClass ||
      !subject.trim() ||
      !topic.trim() ||
      sending
    ) {
      return;
    }

    const tool = selectedTool;

    const requestMessage =
      `${tool.title}\nClass: ${schoolClass}\nSubject: ${subject}\nTopic: ${topic}` +
      (details.trim() ? `\nAdditional details: ${details}` : "");

    setMessages((previous) => [
      ...previous,
      { role: "user", content: requestMessage },
    ]);

    setSending(true);
    setSelectedTool(null);
    setSchoolClass("");
    setSubject("");
    setTopic("");
    setDetails("");

    try {
      const response = await fetch(`${API_URL}/generate`, {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({
          tool: tool.title,
          class_level: schoolClass,
          subject,
          topic,
          details,
          language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          errorText(data.detail, "Unable to generate the resource.")
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.result || "No response was generated.",
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function startTool(tool: Tool) {
    setSelectedTool(tool);
    setSchoolClass("");
    setSubject("");
    setTopic("");
    setDetails("");

    setTimeout(() => inputRef.current?.blur(), 0);
  }

  return (
    <>
      {/* FLOATING AI BUTTON */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setIsMinimized(false);
        }}
        aria-label={hi ? "AI सहायक खोलें" : "Open AI Assistant"}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-[#262671] to-[#0A7FA6] text-white shadow-xl flex items-center justify-center hover:scale-105 transition-transform ${
          isOpen && !isMinimized ? "hidden" : ""
        }`}
      >
        <Icon name="sparkles" className="w-7 h-7" />
      </button>

      {/* CHAT WINDOW */}
      {isOpen && !isMinimized && (
        <section className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-[390px] h-[min(650px,calc(100vh-2.5rem))] bg-white rounded-2xl shadow-2xl border border-[#D3E6EA] flex flex-col overflow-hidden">

          {/* HEADER */}
          <div className="bg-gradient-to-r from-[#262671] to-[#0A7FA6] px-4 py-4 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <Icon name="sparkles" className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold text-sm">
                  AI Teaching Assistant
                </p>
                <p className="text-xs text-white/80">
                  {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                aria-label="Minimize chat"
                className="p-2 rounded-lg hover:bg-white/15"
              >
                <Icon name="minus" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="p-2 rounded-lg hover:bg-white/15"
              >
                <Icon name="close" />
              </button>
            </div>
          </div>

          {/* MESSAGES */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F7FBFC]">
            {messages.length === 0 && (
              <div className="pt-3">
                <h2 className="text-xl font-bold text-[#081849]">
                  {hi
                    ? "मैं आपकी कैसे मदद कर सकती हूँ?"
                    : "How may I help you?"}
                </h2>
                <p className="text-sm text-[#51607F] mt-2">
                  {hi
                    ? "शिक्षण से जुड़े किसी भी सवाल या काम के लिए मुझसे पूछें।"
                    : "Ask me anything or choose a teaching tool to get started."}
                </p>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] min-w-0 rounded-2xl px-4 py-3 text-sm leading-relaxed break-words ${
                    message.role === "user"
                      ? "bg-[#262671] text-white rounded-br-sm whitespace-pre-wrap"
                      : "bg-white border border-[#D3E6EA] text-[#081849] rounded-bl-sm"
                  }`}
                >
                  {message.role === "user" ? (
                    message.content
                  ) : (
                    <div className="w-full min-w-0">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm, remarkMath]}
                      rehypePlugins={[rehypeKatex]}
                      components={{
                        h1: ({ children }) => (
                          <h1 className="text-lg font-bold mt-3 mb-2">
                            {children}
                          </h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="text-base font-bold mt-3 mb-2">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="text-sm font-bold mt-3 mb-1">
                            {children}
                          </h3>
                        ),
                        p: ({ children }) => (
                          <p className="mb-2 last:mb-0">{children}</p>
                        ),
                        strong: ({ children }) => (
                          <strong className="font-bold">{children}</strong>
                        ),
                        ul: ({ children }) => (
                          <ul className="list-disc pl-5 mb-2 space-y-1">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal pl-5 mb-2 space-y-1">
                            {children}
                          </ol>
                        ),
                        li: ({ children }) => <li>{children}</li>,
                        blockquote: ({ children }) => (
                          <blockquote className="border-l-4 border-[#0A7FA6] pl-3 my-2 text-[#51607F]">
                            {children}
                          </blockquote>
                        ),
                        table: ({ children }) => (
                          <div className="overflow-x-auto w-full my-3">
                            <table className="w-full text-xs border-collapse">
                              {children}
                            </table>
                          </div>
                        ),
                        th: ({ children }) => (
                          <th className="border border-[#D3E6EA] bg-[#F0F8FA] px-2 py-2 text-left font-bold">
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td className="border border-[#D3E6EA] px-2 py-2 align-top">
                            {children}
                          </td>
                        ),
                        code: ({ children }) => (
                          <code className="bg-[#F0F4F8] text-[#893172] rounded px-1 py-0.5 text-xs">
                            {children}
                          </code>
                        ),
                        pre: ({ children }) => (
                          <pre className="bg-[#F0F4F8] rounded-lg p-3 my-2 overflow-x-auto text-xs">
                            {children}
                          </pre>
                        ),
                        hr: () => <hr className="my-3 border-[#D3E6EA]" />,
                      }}
                    >
                      {formatMathContent(message.content)}
                    </ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#D3E6EA] rounded-xl px-4 py-3 text-sm text-[#51607F]">
                  {hi ? "सोच रही हूँ..." : "Thinking..."}
                </div>
              </div>
            )}

            {/* QUICK TOOL FORM */}
            {selectedTool && (
              <div className="bg-white border border-[#B9DCE3] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm text-[#081849]">
                    {hi ? selectedTool.hindi : selectedTool.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedTool(null)}
                    className="text-[#51607F] p-1"
                  >
                    <Icon name="close" className="w-4 h-4" />
                  </button>
                </div>

                <select
                  value={schoolClass}
                  onChange={(e) => setSchoolClass(e.target.value)}
                  className="w-full border border-[#D3E6EA] rounded-lg px-3 py-2.5 text-sm text-[#081849] bg-white"
                >
                  <option value="">
                    {hi ? "कक्षा चुनें" : "Select class"}
                  </option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={`Class ${i + 1}`}>
                      {hi ? `कक्षा ${i + 1}` : `Class ${i + 1}`}
                    </option>
                  ))}
                </select>

                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={
                    hi ? "विषय (जैसे गणित)" : "Subject (e.g. Mathematics)"
                  }
                  className="w-full border border-[#D3E6EA] rounded-lg px-3 py-2.5 text-sm text-[#081849] outline-none focus:border-[#0A7FA6]"
                />

                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={hi ? "विषय / टॉपिक" : "Topic"}
                  className="w-full border border-[#D3E6EA] rounded-lg px-3 py-2.5 text-sm text-[#081849] outline-none focus:border-[#0A7FA6]"
                />

                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={
                    hi ? "अन्य जानकारी (वैकल्पिक)" : "Additional details (optional)"
                  }
                  rows={2}
                  className="w-full border border-[#D3E6EA] rounded-lg px-3 py-2.5 text-sm text-[#081849] outline-none focus:border-[#0A7FA6] resize-none"
                />

                <button
                  type="button"
                  onClick={generateResource}
                  disabled={
                    !schoolClass ||
                    !subject.trim() ||
                    !topic.trim() ||
                    sending
                  }
                  className="w-full bg-[#262671] text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50 hover:bg-[#181850]"
                >
                  {hi ? "तैयार करें" : "Generate"}
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* QUICK ACTION ICONS */}
          <div className="border-t border-[#D3E6EA] px-3 pt-3 pb-2 bg-white shrink-0">
            <p className="text-[11px] text-[#51607F] mb-2 font-medium">
              {hi ? "शिक्षण टूल" : "TEACHING TOOLS"}
            </p>

            <div className="grid grid-cols-6 gap-2">
              {tools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  title={hi ? tool.hindi : tool.title}
                  aria-label={hi ? tool.hindi : tool.title}
                  onClick={() => startTool(tool)}
                  className={`h-10 rounded-lg flex items-center justify-center border transition ${
                    selectedTool?.id === tool.id
                      ? "bg-[#CFF1F5] border-[#0A7FA6] text-[#262671]"
                      : "bg-[#F4FAFB] border-[#D3E6EA] text-[#0A7FA6] hover:bg-[#CFF1F5]"
                  }`}
                >
                  <Icon name={tool.icon} className="w-5 h-5" />
                </button>
              ))}
            </div>
          </div>

          {/* CHAT INPUT */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-[#D3E6EA] bg-white flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={hi ? "अपना संदेश लिखें..." : "Ask your question..."}
              className="flex-1 min-w-0 border border-[#D3E6EA] rounded-xl px-3 py-3 text-sm text-[#081849] outline-none focus:border-[#0A7FA6]"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label={hi ? "भेजें" : "Send"}
              className="w-11 h-11 shrink-0 rounded-xl bg-[#262671] text-white flex items-center justify-center disabled:opacity-40 hover:bg-[#181850]"
            >
              <Icon name="send" className="w-5 h-5" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
