
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { API_URL, authHeaders, errorText } from "../../lib/api";
import DashboardShell from "../../components/DashboardShell";
import Icon from "../../components/Icon";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ProjectStatus =
  | "idea"
  | "planning"
  | "ready_to_try"
  | "testing"
  | "improved";

type InnovationTab =
  | "projects"
  | "discover"
  | "develop"
  | "plan"
  | "experiment";

type Innovation = {
  id: string;
  title: string;
  challenge: string;
  solution: string;
  status: ProjectStatus;
  implementation_plan: string | null;
  experiment_notes: string | null;
  outcome: string | null;
  next_steps: string | null;
  created_at: string;
  updated_at?: string | null;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const stages: ProjectStatus[] = [
  "idea",
  "planning",
  "ready_to_try",
  "testing",
  "improved",
];

const mentorInstructions = `
You are the AI Innovation Mentor inside Gyaan Vriksh, a professional
teacher innovation platform.

Your role is to help teachers develop THEIR OWN classroom innovation ideas.

Principles:
1. Preserve the teacher's original idea and intention.
2. Help identify strengths, gaps and opportunities.
3. Suggest realistic, affordable and practical improvements.
4. Consider classroom size, available resources and diverse student needs.
5. Help create clear, step-by-step implementation plans.
6. Suggest ways to observe and assess student learning.
7. Help teachers reflect on classroom experiments and improve their ideas.
8. Ask clarifying questions when necessary.
9. Be encouraging, constructive and specific.
10. Respond in the language requested by the teacher.

The teacher makes the final decisions.
Never claim an idea has been tested or proven unless the teacher provides
evidence. Distinguish suggestions from actual classroom observations.
`;

const translations: Record<string, string> = {
  idea: "विचार",
  planning: "योजना बनाना",
  ready_to_try: "प्रयोग के लिए तैयार",
  testing: "प्रयोग जारी है",
  improved: "सुधारा गया",
};

function getStatusLabel(status: ProjectStatus, hi: boolean) {
  if (hi) return translations[status] || "विचार";

  const labels: Record<ProjectStatus, string> = {
    idea: "Idea",
    planning: "Planning",
    ready_to_try: "Ready to Try",
    testing: "Testing",
    improved: "Improved",
  };

  return labels[status];
}

export default function InnovationLabPage() {
  const router = useRouter();

  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [innovations, setInnovations] = useState<Innovation[]>([]);
  const [loading, setLoading] = useState(true);

  // My Projects is the default landing page.
  const [activeTab, setActiveTab] =
    useState<InnovationTab>("projects");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [challenge, setChallenge] = useState("");
  const [solution, setSolution] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("idea");
  const [implementationPlan, setImplementationPlan] = useState("");
  const [experimentNotes, setExperimentNotes] = useState("");
  const [outcome, setOutcome] = useState("");
  const [nextSteps, setNextSteps] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const [mentorMessages, setMentorMessages] = useState<ChatMessage[]>([]);
  const [mentorInput, setMentorInput] = useState("");
  const [mentorSending, setMentorSending] = useState(false);
  const [mentorError, setMentorError] = useState("");

  const hi = language === "hi";

  // Later stages are available only for a saved, complete project.
  const canContinueProject = Boolean(
    editingId &&
      title.trim() &&
      challenge.trim() &&
      solution.trim()
  );

  useEffect(() => {
    if (
      !canContinueProject &&
      (activeTab === "plan" || activeTab === "experiment")
    ) {
      setActiveTab("develop");
    }
  }, [canContinueProject, activeTab]);

  useEffect(() => {
    async function loadPage() {
      const savedLanguage = localStorage.getItem("gv-language");

      if (savedLanguage === "hi" || savedLanguage === "en") {
        setLanguage(savedLanguage);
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
        .order("updated_at", { ascending: false });

      if (!error && data) {
        setInnovations(data as Innovation[]);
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
    document.documentElement.lang = next;
    window.dispatchEvent(new Event("language-change"));
  }

  function resetWorkspace() {
    setEditingId(null);
    setTitle("");
    setChallenge("");
    setSolution("");
    setStatus("idea");
    setImplementationPlan("");
    setExperimentNotes("");
    setOutcome("");
    setNextSteps("");
    setMentorMessages([]);
    setMentorInput("");
    setMentorError("");
    setMessage("");
  }

  function startNewProject() {
    resetWorkspace();
    setActiveTab("develop");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openProject(project: Innovation) {
    setEditingId(project.id);
    setTitle(project.title);
    setChallenge(project.challenge);
    setSolution(project.solution || "");
    setStatus(project.status || "idea");
    setImplementationPlan(project.implementation_plan || "");
    setExperimentNotes(project.experiment_notes || "");
    setOutcome(project.outcome || "");
    setNextSteps(project.next_steps || "");
    setMentorMessages([]);
    setMentorInput("");
    setMentorError("");
    setMessage("");

    setActiveTab("develop");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goToExperiment(project: Innovation) {
    openProject(project);
    setActiveTab("experiment");
  }

  async function goToMyProjects() {
    const saved = await saveInnovation();

    if (saved) {
      setMessage("");
      setActiveTab("projects");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function getProjectContext() {
    return `
Current classroom innovation project:

Title: ${title}
Classroom challenge: ${challenge}
Original solution or idea: ${solution || "Not yet defined"}
Project stage: ${status}
Implementation plan: ${implementationPlan || "Not yet prepared"}
Classroom experiment notes: ${experimentNotes || "No experiment recorded yet"}
Observed outcome: ${outcome || "No outcome recorded yet"}
Next steps: ${nextSteps || "Not yet decided"}

Please use this project context when advising the teacher.
Do not assume that an experiment has taken place unless it is recorded above.
`;
  }

  async function sendMentorMessage(
    text?: string,
    resetConversation = false
  ) {
    const messageText = (text ?? mentorInput).trim();

    if (!messageText || mentorSending) return;

    const baseMessages = resetConversation ? [] : mentorMessages;

    const updated: ChatMessage[] = [
      ...baseMessages,
      { role: "user", content: messageText },
    ];

    setMentorMessages(updated);
    setMentorInput("");
    setMentorError("");
    setMentorSending(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: await authHeaders({ required: true }),
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content:
                mentorInstructions +
                "\n\n" +
                getProjectContext(),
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
        error instanceof Error
          ? error.message
          : hi
            ? "AI से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।"
            : "Unable to connect to the AI Mentor. Please try again."
      );
    } finally {
      setMentorSending(false);
    }
  }

  function startMentor() {
    if (!title.trim() || !challenge.trim()) {
      setMentorError(
        hi
          ? "पहले अपने विचार का नाम और कक्षा की चुनौती लिखें।"
          : "Please enter your project title and classroom challenge first."
      );
      return;
    }

    const prompt = `
Please review my classroom innovation project.

${getProjectContext()}

Help me with the most useful next step for this project.
Preserve my original idea and ask questions if more information is needed.
Respond in ${hi ? "Hindi" : "English"}.
`;

    sendMentorMessage(prompt, true);
  }

  function useMentorResponse(content: string) {
    // Preserve the teacher's original idea instead of replacing it.
    setSolution((previous) =>
      previous.trim()
        ? `${previous.trim()}\n\nAI Mentor suggestion:\n${content}`
        : content
    );

    setMessage(
      hi
        ? "AI का सुझाव आपके विचार में जोड़ दिया गया है। आप इसे संपादित कर सकते हैं।"
        : "The AI suggestion has been added to your idea. You can edit it."
    );

    setActiveTab("develop");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveInnovation(returnToProjects = false) {
    if (
      !teacherId ||
      !title.trim() ||
      !challenge.trim() ||
      !solution.trim()
    ) {
      setMessage(
        hi
          ? "कृपया प्रोजेक्ट का नाम, कक्षा की चुनौती और अपना समाधान भरें।"
          : "Please complete the project title, classroom challenge and proposed solution."
      );
      setActiveTab("develop");
      return false;
    }

    setSaving(true);
    setMessage("");

    const projectData = {
      teacher_id: teacherId,
      title: title.trim(),
      challenge: challenge.trim(),
      solution: solution.trim(),
      status,
      implementation_plan: implementationPlan.trim(),
      experiment_notes: experimentNotes.trim(),
      outcome: outcome.trim(),
      next_steps: nextSteps.trim(),
      updated_at: new Date().toISOString(),
    };

    try {
      if (editingId) {
        const { data, error } = await supabase
          .from("teacher_innovations")
          .update(projectData)
          .eq("id", editingId)
          .eq("teacher_id", teacherId)
          .select()
          .single();

        if (error) throw error;

        setInnovations((previous) =>
          previous
            .map((item) =>
              item.id === editingId ? (data as Innovation) : item
            )
            .sort(
              (a, b) =>
                new Date(b.updated_at || b.created_at).getTime() -
                new Date(a.updated_at || a.created_at).getTime()
            )
        );
      } else {
        const { data, error } = await supabase
          .from("teacher_innovations")
          .insert(projectData)
          .select()
          .single();

        if (error) throw error;

        setEditingId(data.id);
        setInnovations((previous) => [
          data as Innovation,
          ...previous,
        ]);
      }

      setMessage(
        hi ? "प्रोजेक्ट सफलतापूर्वक सहेज लिया गया!" : "Project saved successfully!"
      );

      // Saving the idea returns the teacher to My Projects.
      if (returnToProjects) {
        setActiveTab("projects");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return true;
    } catch (error) {
      console.error("Saving innovation error:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : hi
            ? "प्रोजेक्ट सहेजा नहीं जा सका।"
            : "Could not save the project."
      );
          return false;
    } finally {
      setSaving(false);
    }
  }

  async function deleteInnovation(id: string) {
    if (
      !window.confirm(
        hi
          ? "क्या आप इस प्रोजेक्ट को हमेशा के लिए हटाना चाहते हैं? यह कार्रवाई वापस नहीं की जा सकती।"
          : "Are you sure you want to permanently delete this project? This action cannot be undone."
      )
    ) {
      return;
    }

    if (!teacherId) return;

    setDeletingId(id);

    const { error } = await supabase
      .from("teacher_innovations")
      .delete()
      .eq("id", id)
      .eq("teacher_id", teacherId);

    if (error) {
      window.alert(error.message);
      setDeletingId(null);
      return;
    }

    setInnovations((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (editingId === id) {
      resetWorkspace();
      setActiveTab("projects");
    }

    setDeletingId(null);
  }
  
  const inputClass =
    "w-full border border-[#B9DCE3] rounded-xl p-3 text-sm text-[#081849] outline-none focus:border-[#0A7FA6] bg-white";

  const labelClass =
    "block text-sm font-semibold text-[#081849] mb-2";

  const mentorPanel = (
    (mentorMessages.length > 0 || mentorSending || mentorError) && (
      <section
        id="innovation-mentor"
        className="bg-white border border-[#D3E6EA] rounded-2xl overflow-hidden"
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
                ? "अपने प्रोजेक्ट पर बातचीत जारी रखें।"
                : "Continue the conversation about your project."}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4 bg-[#F7FBFC] max-h-[550px] overflow-y-auto">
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

                  <button
                    type="button"
                    onClick={() => useMentorResponse(item.content)}
                    className="mt-3 text-xs font-semibold text-[#0A7FA6] hover:underline"
                  >
                    {hi
                      ? "इस सुझाव को अपने विचार में जोड़ें"
                      : "Add this suggestion to my idea"}
                  </button>
                </div>
              )}
            </div>
          ))}

          {mentorSending && (
            <div className="bg-white border border-[#D3E6EA] rounded-xl px-4 py-3 text-sm text-[#51607F]">
              {hi
                ? "AI आपके प्रोजेक्ट पर काम कर रहा है..."
                : "AI is thinking about your project..."}
            </div>
          )}

          {mentorError && (
            <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 p-3 text-sm">
              {mentorError}
            </div>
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
                ? "अपने प्रोजेक्ट के बारे में अगला सवाल पूछें..."
                : "Ask a follow-up question about your project..."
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
    )
  );

  const discoveryThemes = [
    {
      title: hi ? "सीखने के लिए बेहतर कक्षा" : "Engaging Classrooms",
      description: hi
        ? "ऐसा वातावरण जहाँ बच्चे सक्रिय रूप से सीखें।"
        : "Create spaces where children actively participate.",
      image:
        "https://www.peepulindia.org/wp-content/uploads/2025/09/Extra1-8.jpg",
    },
    {
      title: hi ? "शिक्षक और विद्यार्थी" : "Teacher-Supported Learning",
      description: hi
        ? "हर बच्चे की सीखने की यात्रा में सहयोग।"
        : "Support every child's learning journey.",
      image:
        "https://www.peepulindia.org/wp-content/uploads/2025/09/Scroll1-2-scaled.jpg",
    },
    {
      title: hi ? "सहयोग से सीखना" : "Collaborative Learning",
      description: hi
        ? "बच्चों को मिलकर सीखने और खोजने के अवसर दें।"
        : "Give children opportunities to learn together.",
      image:
        "https://www.peepulindia.org/wp-content/uploads/2025/09/Scroll2-2.jpg",
    },
    {
      title: hi ? "करके सीखना" : "Learning by Doing",
      description: hi
        ? "गतिविधियों के माध्यम से अवधारणाओं को समझें।"
        : "Help children understand concepts through activities.",
      image:
        "https://www.peepulindia.org/wp-content/uploads/2025/09/Scroll3-1-scaled.jpg",
    },
  ];

  function openWorkspaceTab(tab: InnovationTab) {
    if (
      (tab === "plan" || tab === "experiment") &&
      !canContinueProject
    ) {
      return;
    }

    setMessage("");
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={toggleLanguage}
      title={hi ? "इनोवेशन लैब" : "Innovation Lab"}
      activePath="/innovation-lab"
    >
      <div className="space-y-6">

        {/* PAGE INTRODUCTION */}

        <section className="rounded-2xl bg-gradient-to-r from-[#262671] to-[#0A7FA6] p-6 md:p-8 text-white">
          <p className="text-xs font-semibold tracking-wider text-[#CFF1F5] mb-2">
            {hi ? "सोचें। प्रयोग करें। सुधारें।" : "THINK. EXPERIMENT. IMPROVE."}
          </p>

          <h1 className="text-2xl md:text-3xl font-bold mb-2">
            {hi
              ? "अपने शिक्षण विचारों को नवाचार में बदलें"
              : "Turn Your Teaching Ideas into Innovations"}
          </h1>

          <p className="text-sm text-white/90 max-w-2xl">
            {hi
              ? "अपना प्रोजेक्ट शुरू करें, उसे सहेजें और अपनी सुविधानुसार आगे बढ़ाएं।"
              : "Start a project, save your work and return whenever you are ready to take it further."}
          </p>
        </section>

        {/* MAIN NAVIGATION */}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab("projects");
              setMessage("");
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === "projects"
                ? "bg-[#262671] text-white"
                : "bg-white border border-[#D3E6EA] text-[#51607F] hover:bg-[#F0F7F9]"
            }`}
          >
            <Icon name="folder" className="w-4 h-4" />
            {hi ? "मेरे प्रोजेक्ट" : "My Projects"}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("discover");
              setMessage("");
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === "discover"
                ? "bg-[#262671] text-white"
                : "bg-white border border-[#D3E6EA] text-[#51607F] hover:bg-[#F0F7F9]"
            }`}
          >
            <Icon name="compass" className="w-4 h-4" />
            {hi ? "खोजें और जानें" : "Discover & Explore"}
          </button>
        </div>

        {/* MY PROJECTS: DEFAULT LANDING PAGE */}

        {activeTab === "projects" && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                  {hi ? "आपकी नवाचार यात्रा" : "YOUR INNOVATION JOURNEY"}
                </p>

                <h2 className="text-xl font-bold text-[#081849]">
                  {hi ? "मेरे प्रोजेक्ट" : "My Projects"}
                </h2>

                <p className="text-sm text-[#51607F] mt-1">
                  {hi
                    ? "नया प्रोजेक्ट शुरू करें या पहले से सहेजे गए प्रोजेक्ट पर काम जारी रखें।"
                    : "Start a new project or reopen one of your saved projects."}
                </p>
              </div>

              <button
                type="button"
                onClick={startNewProject}
                className="inline-flex items-center justify-center gap-2 bg-[#262671] hover:bg-[#181850] text-white rounded-xl px-5 py-3 text-sm font-semibold transition-colors"
              >
                <Icon name="plus" className="w-4 h-4" />
                {hi ? "नया प्रोजेक्ट शुरू करें" : "Start a New Project"}
              </button>
            </div>

            {loading ? (
              <div className="bg-white border border-[#D3E6EA] rounded-xl p-8 text-center">
                <p className="text-sm text-[#51607F]">
                  {hi ? "आपके प्रोजेक्ट लोड हो रहे हैं..." : "Loading your projects..."}
                </p>
              </div>
            ) : innovations.length === 0 ? (
              <div className="bg-white border border-dashed border-[#B9DCE3] rounded-2xl p-8 md:p-12 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center mx-auto mb-4">
                  <Icon name="folder-plus" className="w-7 h-7" />
                </div>

                <h3 className="font-bold text-lg text-[#081849]">
                  {hi ? "अभी कोई प्रोजेक्ट नहीं है" : "You haven't created a project yet"}
                </h3>

                <p className="text-sm text-[#51607F] mt-2 max-w-md mx-auto">
                  {hi
                    ? "अपनी कक्षा की किसी चुनौती को चुनें और अपना पहला नवाचार प्रोजेक्ट शुरू करें।"
                    : "Choose a classroom challenge and start developing your first innovation project."}
                </p>

                <button
                  type="button"
                  onClick={startNewProject}
                  className="mt-5 inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] text-white rounded-xl px-5 py-3 text-sm font-semibold"
                >
                  <Icon name="plus" className="w-4 h-4" />
                  {hi ? "अपना पहला प्रोजेक्ट बनाएं" : "Create Your First Project"}
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {innovations.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white border border-[#D3E6EA] rounded-2xl p-5 flex flex-col"
                  >
                    <div className="flex justify-between items-start gap-3 mb-3">
                      <h3 className="font-bold text-[#081849] text-base break-words">
                        {item.title}
                      </h3>

                      <span className="shrink-0 rounded-full bg-[#EAF4F6] text-[#0A7FA6] px-3 py-1 text-xs font-semibold">
                        {getStatusLabel(item.status || "idea", hi)}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                      {hi ? "कक्षा की चुनौती" : "CLASSROOM CHALLENGE"}
                    </p>

                    <p className="text-sm text-[#51607F] mb-4 whitespace-pre-wrap line-clamp-3">
                      {item.challenge}
                    </p>

                    <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                      {hi ? "प्रस्तावित समाधान" : "PROPOSED SOLUTION"}
                    </p>

                    <p className="text-sm text-[#51607F] whitespace-pre-wrap line-clamp-3">
                      {item.solution ||
                        (hi
                          ? "अभी समाधान विकसित किया जा रहा है।"
                          : "No proposed solution added yet.")}
                    </p>

                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between border-t border-[#E5EBEF] pt-3 mb-3">
                        <span className="text-xs text-[#718096]">
                          {hi ? "अंतिम बार अपडेट:" : "Last updated:"}{" "}
                          {new Date(
                            item.updated_at || item.created_at
                          ).toLocaleDateString(
                            hi ? "hi-IN" : "en-IN"
                          )}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => openProject(item)}
                          className="inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] text-white rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors"
                        >
                          <Icon name="folder-open" className="w-4 h-4" />
                          {hi ? "खोलें और संपादित करें" : "Open & Edit"}
                        </button>
                          <button
                          type="button"
                          onClick={() => goToExperiment(item)}
                          disabled={saving}
                          className="inline-flex items-center gap-2 bg-[#0A7FA6] hover:bg-[#086987] disabled:opacity-50 text-white rounded-xl px-6 py-3 text-sm font-semibold"
                        >
                          {hi ? "अगला: प्रयोग और चिंतन" : "Next: Experiment & Reflect"}
                          <Icon name="arrow-right" className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => deleteInnovation(item.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#893172] hover:text-[#6E245B] disabled:opacity-50"
                        >
                          <Icon name="trash-2" className="w-4 h-4" />
                          {deletingId === item.id
                            ? hi ? "हटाया जा रहा है..." : "Deleting..."
                            : hi ? "हटाएं" : "Delete"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* DISCOVER & EXPLORE */}

        {activeTab === "discover" && (
          <section className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                {hi ? "नई संभावनाएँ खोजें" : "FIND INSPIRATION"}
              </p>

              <h2 className="text-xl font-bold text-[#081849]">
                {hi ? "कक्षा में नवाचार के विचार" : "Explore Innovation Ideas"}
              </h2>

              <p className="text-sm text-[#51607F] mt-1">
                {hi
                  ? "इन विषयों से प्रेरणा लें और अपनी कक्षा के लिए एक नया प्रोजेक्ट शुरू करें।"
                  : "Explore these themes for inspiration and start a project for your classroom."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {discoveryThemes.map((item) => (
                <article
                  key={item.title}
                  className="group overflow-hidden rounded-xl border border-[#E5EBEF] bg-white hover:shadow-md transition-shadow"
                >
                  <div className="overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-40 object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>

                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-[#081849]">
                      {item.title}
                    </h3>

                    <p className="text-xs text-[#718096] mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="rounded-2xl border border-[#D3E6EA] bg-[#F7FBFC] p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-[#081849]">
                  {hi ? "क्या आपके पास पहले से कोई विचार है?" : "Have an idea of your own?"}
                </h3>

                <p className="text-sm text-[#51607F] mt-1">
                  {hi
                    ? "अपनी कक्षा की चुनौती और उसका समाधान एक नए प्रोजेक्ट में लिखें।"
                    : "Start a project to describe your classroom challenge and proposed solution."}
                </p>
              </div>

              <button
                type="button"
                onClick={startNewProject}
                className="shrink-0 bg-[#262671] hover:bg-[#181850] text-white rounded-xl px-5 py-3 text-sm font-semibold"
              >
                {hi ? "नया प्रोजेक्ट शुरू करें" : "Start a New Project"}
              </button>
            </div>
          </section>
        )}

        {/* PROJECT WORKSPACE */}

        {(activeTab === "develop" ||
          activeTab === "plan" ||
          activeTab === "experiment") && (
          <section className="space-y-5">

            {/* WORKSPACE HEADER */}

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("projects");
                    setMessage("");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A7FA6] hover:underline mb-3"
                >
                  <Icon name="arrow-left" className="w-3.5 h-3.5" />
                  {hi ? "मेरे प्रोजेक्ट पर वापस जाएं" : "Back to My Projects"}
                </button>

                <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                  {editingId
                    ? hi ? "सहेजा गया प्रोजेक्ट" : "SAVED PROJECT"
                    : hi ? "नया प्रोजेक्ट" : "NEW PROJECT"}
                </p>

                <h2 className="text-xl font-bold text-[#081849]">
                  {activeTab === "develop"
                    ? editingId
                      ? hi ? "प्रोजेक्ट संपादित करें" : "Edit Your Project"
                      : hi ? "नया प्रोजेक्ट बनाएं" : "Create a New Project"
                    : activeTab === "plan"
                      ? hi ? "योजना और क्रियान्वयन" : "Plan & Implement"
                      : hi ? "प्रयोग और चिंतन" : "Experiment & Reflect"}
                </h2>

                <p className="text-sm text-[#51607F] mt-1">
                  {activeTab === "develop"
                    ? hi
                      ? "अपनी कक्षा की चुनौती और प्रस्तावित समाधान दर्ज करें।"
                      : "Describe your classroom challenge and proposed solution."
                    : activeTab === "plan"
                      ? hi
                        ? "अपने समाधान को व्यावहारिक चरणों में बदलें।"
                        : "Turn your proposed solution into practical classroom steps."
                      : hi
                        ? "अपने प्रयोग के अनुभव और सीख दर्ज करें।"
                        : "Record your classroom experience and what you learned."}
                </p>
              </div>

              {editingId && (
                <span className="rounded-full bg-[#EAF4F6] text-[#0A7FA6] px-3 py-1.5 text-xs font-semibold">
                  {getStatusLabel(status, hi)}
                </span>
              )}
            </div>

            {/* WORKSPACE STAGE NAVIGATION */}

            <div className="bg-white border border-[#D3E6EA] rounded-2xl p-2">
              <div className="flex gap-2 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => openWorkspaceTab("develop")}
                  className={`shrink-0 rounded-xl px-4 py-3 text-sm font-semibold ${
                    activeTab === "develop"
                      ? "bg-[#262671] text-white"
                      : "text-[#51607F] hover:bg-[#F0F7F9]"
                  }`}
                >
                  {hi ? "01. विचार विकसित करें" : "01. Develop an Idea"}
                </button>

                {editingId && (
                  <>
                    <button
                      type="button"
                      disabled={!canContinueProject}
                      onClick={() => openWorkspaceTab("plan")}
                      className={`shrink-0 rounded-xl px-4 py-3 text-sm font-semibold ${
                        activeTab === "plan"
                          ? "bg-[#262671] text-white"
                          : "text-[#51607F] hover:bg-[#F0F7F9] disabled:opacity-40 disabled:cursor-not-allowed"
                      }`}
                    >
                      {hi ? "02. योजना बनाएं" : "02. Plan & Implement"}
                    </button>

                    <button
                      type="button"
                      disabled={!canContinueProject}
                      onClick={() => openWorkspaceTab("experiment")}
                      className={`shrink-0 rounded-xl px-4 py-3 text-sm font-semibold ${
                        activeTab === "experiment"
                          ? "bg-[#262671] text-white"
                          : "text-[#51607F] hover:bg-[#F0F7F9] disabled:opacity-40 disabled:cursor-not-allowed"
                      }`}
                    >
                      {hi ? "03. प्रयोग और चिंतन" : "03. Experiment & Reflect"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* DEVELOP AN IDEA */}

            {activeTab === "develop" && (
              <>
                <section className="bg-white border border-[#D3E6EA] rounded-2xl p-5 md:p-7 space-y-5">
                  <div>
                    <label className={labelClass}>
                      {hi ? "प्रोजेक्ट का नाम" : "Project Title"}
                    </label>

                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        hi
                          ? "अपने प्रोजेक्ट का नाम लिखें"
                          : "Give your project a clear name"
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      {hi ? "कक्षा की चुनौती" : "Classroom Challenge"}
                    </label>

                    <textarea
                      value={challenge}
                      onChange={(e) => setChallenge(e.target.value)}
                      rows={3}
                      placeholder={
                        hi
                          ? "आपकी कक्षा में कौन-सी समस्या या चुनौती है?"
                          : "What problem or challenge are you trying to address?"
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      {hi ? "प्रस्तावित समाधान" : "Proposed Solution"}
                    </label>

                    <textarea
                      value={solution}
                      onChange={(e) => setSolution(e.target.value)}
                      rows={5}
                      placeholder={
                        hi
                          ? "आप इस चुनौती का समाधान कैसे करना चाहते हैं?"
                          : "Describe your proposed solution. It is okay if it is still taking shape."
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="rounded-xl border border-[#D3E6EA] bg-[#F7FBFC] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#E5F3F5] text-[#0A7FA6] flex items-center justify-center">
                          <Icon name="sparkles" className="w-5 h-5" />
                        </div>

                        <div>
                          <h3 className="font-bold text-[#081849]">
                            {hi ? "AI इनोवेशन मेंटर" : "AI Innovation Mentor"}
                          </h3>

                          <p className="text-xs text-[#51607F]">
                            {hi
                              ? "अपने विचार को बेहतर बनाने के लिए मार्गदर्शन प्राप्त करें।"
                              : "Get guidance to strengthen your classroom idea."}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={startMentor}
                        disabled={mentorSending}
                        className="bg-[#262671] hover:bg-[#181850] disabled:opacity-50 text-white rounded-xl px-4 py-2.5 text-sm font-semibold"
                      >
                        {mentorSending
                          ? hi ? "सोच रहा है..." : "Thinking..."
                          : hi ? "मेंटर से बात करें" : "Ask Your Mentor"}
                      </button>
                    </div>
                  </div>

                  {message && (
                    <p className="text-sm text-[#0A7FA6]">{message}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => saveInnovation(true)}
                      disabled={saving}
                      className="inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] disabled:opacity-50 text-white rounded-xl px-6 py-3 text-sm font-semibold"
                    >
                      <Icon name="save" className="w-4 h-4" />
                      {saving
                        ? hi ? "सहेजा जा रहा है..." : "Saving..."
                        : editingId
                          ? hi ? "बदलाव सहेजें" : "Save Changes"
                          : hi ? "प्रोजेक्ट सहेजें" : "Save Project"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("projects");
                        setMessage("");
                      }}
                      className="text-sm font-semibold text-[#51607F] hover:text-[#081849]"
                    >
                      {hi ? "रद्द करें" : "Cancel"}
                    </button>
                  </div>
                </section>

                {mentorPanel}
              </>
            )}

            {/* PLAN & IMPLEMENT */}

            {activeTab === "plan" && canContinueProject && (
              <>
                <section className="bg-white border border-[#D3E6EA] rounded-2xl p-5 md:p-7 space-y-5">
                  <div className="bg-[#F7FBFC] rounded-xl p-4 border border-[#D3E6EA]">
                    <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                      {hi ? "आपका प्रोजेक्ट" : "YOUR PROJECT"}
                    </p>

                    <h3 className="font-bold text-[#081849]">{title}</h3>

                    <p className="text-sm text-[#51607F] mt-1 whitespace-pre-wrap">
                      {challenge}
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>
                      {hi ? "कार्यान्वयन योजना" : "Implementation Plan"}
                    </label>

                    <p className="text-xs text-[#51607F] mb-2">
                      {hi
                        ? "चरण, आवश्यक सामग्री और कक्षा में लागू करने का तरीका लिखें।"
                        : "Describe the steps, resources required and how you will implement the idea."}
                    </p>

                    <textarea
                      value={implementationPlan}
                      onChange={(e) => setImplementationPlan(e.target.value)}
                      rows={7}
                      placeholder={
                        hi
                          ? "1. पहला चरण...\n2. आवश्यक सामग्री...\n3. कक्षा में लागू करने का तरीका..."
                          : "1. First step...\n2. Materials and resources needed...\n3. How you will introduce it in class..."
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      {hi ? "प्रोजेक्ट की वर्तमान स्थिति" : "Current Project Stage"}
                    </label>

                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as ProjectStatus)
                      }
                      className={inputClass}
                    >
                      {stages.map((stage) => (
                        <option key={stage} value={stage}>
                          {getStatusLabel(stage, hi)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {message && (
                    <p className="text-sm text-[#0A7FA6]">{message}</p>
                  )}

                  <button
                    type="button"
                    onClick={() => saveInnovation(false)}
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] disabled:opacity-50 text-white rounded-xl px-6 py-3 text-sm font-semibold"
                  >
                    <Icon name="save" className="w-4 h-4" />
                    {saving
                      ? hi ? "सहेजा जा रहा है..." : "Saving..."
                      : hi ? "योजना सहेजें" : "Save Plan"}
                  </button>
                </section>

                {mentorPanel}
              </>
            )}

            {/* EXPERIMENT & REFLECT */}

            {activeTab === "experiment" && canContinueProject && (
              <>
                <section className="bg-white border border-[#D3E6EA] rounded-2xl p-5 md:p-7 space-y-5">
                  <div className="bg-[#F7FBFC] rounded-xl p-4 border border-[#D3E6EA]">
                    <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                      {hi ? "आपका प्रोजेक्ट" : "YOUR PROJECT"}
                    </p>

                    <h3 className="font-bold text-[#081849]">{title}</h3>

                    <p className="text-sm text-[#51607F] mt-1">
                      {hi ? "वर्तमान स्थिति: " : "Current stage: "}
                      {getStatusLabel(status, hi)}
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>
                      {hi ? "प्रयोग के नोट्स" : "Experiment Notes"}
                    </label>

                    <p className="text-xs text-[#51607F] mb-2">
                      {hi
                        ? "आपने कक्षा में क्या किया? विद्यार्थियों ने कैसी प्रतिक्रिया दी?"
                        : "What did you try? How did students respond? What did you observe?"}
                    </p>

                    <textarea
                      value={experimentNotes}
                      onChange={(e) => setExperimentNotes(e.target.value)}
                      rows={4}
                      placeholder={
                        hi
                          ? "कक्षा में किए गए प्रयोग और विद्यार्थियों की प्रतिक्रियाएं लिखें..."
                          : "Record what you tried and how students responded..."
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      {hi ? "परिणाम और सीख" : "Outcome and Learning"}
                    </label>

                    <textarea
                      value={outcome}
                      onChange={(e) => setOutcome(e.target.value)}
                      rows={4}
                      placeholder={
                        hi
                          ? "क्या अच्छा रहा? क्या कठिनाई आई? आपने क्या सीखा?"
                          : "What worked? What was difficult? What did you learn?"
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      {hi ? "अगले कदम" : "Next Steps"}
                    </label>

                    <textarea
                      value={nextSteps}
                      onChange={(e) => setNextSteps(e.target.value)}
                      rows={3}
                      placeholder={
                        hi
                          ? "अब आप क्या बदलेंगे या आगे क्या करेंगे?"
                          : "What will you change, improve or try next?"
                      }
                      className={inputClass}
                    />
                  </div>

                  {message && (
                    <p className="text-sm text-[#0A7FA6]">{message}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => saveInnovation(false)}
                      disabled={saving}
                      className="inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] disabled:opacity-50 text-white rounded-xl px-6 py-3 text-sm font-semibold"
                    >
                      <Icon name="save" className="w-4 h-4" />
                      {saving
                        ? hi ? "सहेजा जा रहा है..." : "Saving..."
                        : hi ? "अनुभव सहेजें" : "Save Reflection"}
                    </button>
                    <button
                      type="button"
                      onClick={goToMyProjects}
                      disabled={saving}
                      className="inline-flex items-center gap-2 bg-[#262671] hover:bg-[#1D1D5C] disabled:opacity-50 text-white rounded-xl px-6 py-3 text-sm font-semibold"
                    >
                      {hi ? "अगला: मेरी परियोजनाएँ" : "Next: My Projects"}
                      <Icon name="arrow-right" className="w-4 h-4" />
                    </button>
                  </div>
                </section>

                {mentorPanel}
              </>
            )}
          </section>
        )}
      </div>
    </DashboardShell>
  );
}
