"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
} from "docx";

import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../lib/api";
import { cleanGeneratedContent, formatMathContent } from "../../lib/markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";
import Icon, { type IconName } from "../../components/Icon";
import { useLanguage } from "../../lib/preferences";
type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type Tool = {
  id: string;
  icon: IconName;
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


export default function AIAssistantPage() {
  return (
    <Suspense>
      <AIAssistant />
    </Suspense>
  );
}

// Turns the rendered resource into Word blocks, keeping tables and nested lists.
function toWordBlocks(element: Element): (Paragraph | Table)[] {
  return Array.from(element.children).flatMap((child): (Paragraph | Table)[] => {
    const tag = child.tagName.toLowerCase();
    const text = child.textContent?.trim() || "";

    if (tag === "table") {
      const rows = Array.from(child.querySelectorAll("tr")).map(
        (row) =>
          new TableRow({
            children: Array.from(row.children).map(
              (cell) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: cell.textContent?.trim() || "",
                          bold: cell.tagName === "TH",
                        }),
                      ],
                    }),
                  ],
                })
            ),
          })
      );
      return rows.length
        ? [new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } })]
        : [];
    }

    if (tag === "ul" || tag === "ol") {
      return Array.from(child.querySelectorAll("li")).map((item) => {
        // A nested list gets its own lines, so leave it out of the parent's.
        const own = item.cloneNode(true) as Element;
        own.querySelectorAll("ul, ol").forEach((list) => list.remove());

        let level = -1;
        for (let node = item.parentElement; node && node !== element; node = node.parentElement) {
          if (node.tagName === "UL" || node.tagName === "OL") level += 1;
        }

        return new Paragraph({
          text: own.textContent?.trim() || "",
          bullet: { level: Math.max(0, level) },
        });
      });
    }

    // Wrappers, such as the scrolling box around a table.
    if (tag === "div" || tag === "blockquote") return toWordBlocks(child);

    if (!text) return [];

    if (tag === "h1" || tag === "h2" || tag === "h3") {
      return [
        new Paragraph({
          text,
          heading:
            tag === "h1"
              ? HeadingLevel.HEADING_1
              : tag === "h2"
                ? HeadingLevel.HEADING_2
                : HeadingLevel.HEADING_3,
        }),
      ];
    }

    return [new Paragraph({ children: [new TextRun(text)] })];
  });
}

function AIAssistant() {
  const router = useRouter();

  const language = useLanguage();

  // The dashboard's quick actions choose a tool with ?tool=. A tool picked
  // here stays selected until that address changes.
  const wantedTool = useSearchParams().get("tool");
  const [pickedTool, setPickedTool] = useState<{ from: string | null; id: string } | null>(null);
  const selectedTool =
    pickedTool && pickedTool.from === wantedTool
      ? pickedTool.id
      : tools.find((tool) => tool.id === wantedTool)?.id ?? "lesson";
  const [schoolClass, setSchoolClass] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [notice, setNotice] = useState("");
  const [generatedContent, setGeneratedContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingResource, setIsSavingResource] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [generationError, setGenerationError] = useState("");
  const responseRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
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
    const formattedContent = cleanGeneratedContent(generatedContent);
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
        `${API_URL}/chat`,
        {
          method: "POST",
          headers: await authHeaders({ required: true }),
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
  async function downloadPDF() {
  const element = contentRef.current;

  if (!element) return;

  const html2pdf = (await import("html2pdf.js")).default;

  const options = {
    margin: 12,
    filename: "Teacher-Growth-Hub-Teaching-Resource.pdf",
    image: { type: "jpeg" as const, quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      // The PDF is always light, even when the app is in dark mode.
      onclone: (page: globalThis.Document) => page.documentElement.classList.remove("dark"),
    },
    jsPDF: {
      unit: "mm",
      format: "a4",
      orientation: "portrait" as const,
    },
    pagebreak: { mode: ["css", "legacy"] },
  };

  html2pdf().set(options).from(element).save();
}
async function downloadWord() {
  const element = contentRef.current;

  if (!element) return;

  // Equations hold several copies of their text; keep only the source.
  const copy = element.cloneNode(true) as HTMLElement;
  copy.querySelectorAll(".katex").forEach((math) => {
    math.replaceWith(math.querySelector("annotation")?.textContent ?? "");
  });
  const blocks = toWordBlocks(copy);

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: blocks,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Teacher-Growth-Hub-Teaching-Resource.docx";
  link.click();

  URL.revokeObjectURL(url);
}
async function saveResource() {
  if (!generatedContent.trim()) return;

  setIsSavingResource(true);
  setSaveMessage("");

  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      throw new Error("Please log in again.");
    }

    const resourceTitle =
      `${selectedToolDetails?.title || "Teaching Resource"} - ${topic}`;

    const { error } = await supabase
      .from("saved_resources")
      .insert({
        teacher_id: authData.user.id,
        title: resourceTitle,
        resource_type: selectedToolDetails?.title || "Teaching Resource",
        content: generatedContent,
      });

    if (error) throw error;

    setSaveMessage(
      hi ? "सामग्री सफलतापूर्वक सहेजी गई!" : "Resource saved successfully!"
    );
  } catch (error) {
    console.error("Save resource error:", error);

    setSaveMessage(
      hi ? "सामग्री सहेजी नहीं जा सकी। पुनः प्रयास करें।" :
      "Could not save resource. Please try again."
    );
  } finally {
    setIsSavingResource(false);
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
    setSaveMessage("");
    setIsGenerating(true);

    try {
      const response = await fetch(`${API_URL}/generate`, {
        method: "POST",
        headers: await authHeaders({ required: true }),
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
    requestAnimationFrame(() => {
        responseRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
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
      showChatWidget={false}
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
                  <div className="max-w-[92%] min-w-0 overflow-x-auto break-words rounded-2xl rounded-bl-sm bg-white border border-[#D3E6EA] text-[#081849] px-4 py-3 text-sm leading-relaxed [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_strong]:font-bold [&_table]:border-collapse [&_th]:border [&_th]:border-[#D3E6EA] [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:border-[#D3E6EA] [&_td]:px-2 [&_td]:py-1">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm, remarkMath]}
                      rehypePlugins={[rehypeKatex]}
                    >
                      {formatMathContent(message.content)}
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
                  setPickedTool({ from: wantedTool, id: tool.id });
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
        <div><div
              ref={contentRef}
              className="text-[15px] text-[#081849] leading-7"
            >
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
            </div><div className="flex flex-wrap gap-3 mt-6">
  <button
    type="button"
    onClick={downloadPDF}
    className="px-5 py-2.5 rounded-lg bg-[#213885] text-white font-semibold text-sm hover:bg-[#081849] transition"
  >
    {hi ? "PDF डाउनलोड करें" : "Download PDF"}
  </button>

  <button
    type="button"
    onClick={downloadWord}
    className="px-5 py-2.5 rounded-lg border border-[#5F3475] text-[#5F3475] font-semibold text-sm hover:bg-[#F5F0F8] transition"
  >
    {hi ? "Word डाउनलोड करें" : "Download Word"}
  </button>

  <button
    type="button"
    onClick={saveResource}
    disabled={isSavingResource}
    className="px-5 py-2.5 rounded-lg bg-[#5F3475] text-white font-semibold text-sm hover:bg-[#43235A] transition disabled:opacity-50"
  >
    {isSavingResource
      ? hi ? "सहेजा जा रहा है..." : "Saving..."
      : hi ? "सहेजें" : "Save Resource"}
  </button>
</div>

{saveMessage && (
  <p className="text-sm mt-3 text-[#0A7FA6]">
    {saveMessage}
  </p>
)}
              </div>
)}
        </section>
      )}
    </DashboardShell>
  );
}
