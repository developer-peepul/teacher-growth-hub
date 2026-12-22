"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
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
  plan_completed: boolean;
  experiment_completed: boolean;
  created_at: string;
  updated_at?: string | null;
  community_post_id?: string | null;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  addedToProject?: boolean;
};

// The fields a teacher edits; names match the database columns.
type Draft = Pick<
  Innovation,
  | "title"
  | "challenge"
  | "solution"
  | "status"
  | "plan_completed"
  | "experiment_completed"
> & {
  implementation_plan: string;
  experiment_notes: string;
  outcome: string;
  next_steps: string;
};

type Notice = { type: "success" | "error"; text: string };

const emptyDraft: Draft = {
  title: "",
  challenge: "",
  solution: "",
  status: "idea",
  implementation_plan: "",
  experiment_notes: "",
  outcome: "",
  next_steps: "",
  plan_completed: false,
  experiment_completed: false,
};

// The /chat API rejects any message longer than this.
const MAX_MESSAGE_LENGTH = 2000;
// The API keeps the last 12 messages; three are used for the mentor brief.
const HISTORY_LIMIT = 9;

function clip(text: string, max: number) {
  const characters = Array.from(text.trim());
  return characters.length > max
    ? `${characters.slice(0, max - 1).join("")}…`
    : characters.join("");
}

function toDraft(project: Innovation): Draft {
  return {
    title: project.title || "",
    challenge: project.challenge || "",
    solution: project.solution || "",
    status: project.status || "idea",
    implementation_plan: project.implementation_plan || "",
    experiment_notes: project.experiment_notes || "",
    outcome: project.outcome || "",
    next_steps: project.next_steps || "",
    plan_completed: project.plan_completed || false,
    experiment_completed: project.experiment_completed || false,
  };
}

function trimDraft(draft: Draft): Draft {
  return {
    title: draft.title.trim(),
    challenge: draft.challenge.trim(),
    solution: draft.solution.trim(),
    status: draft.status,
    implementation_plan: draft.implementation_plan.trim(),
    experiment_notes: draft.experiment_notes.trim(),
    outcome: draft.outcome.trim(),
    next_steps: draft.next_steps.trim(),
    plan_completed: draft.plan_completed,
    experiment_completed: draft.experiment_completed,
  };
}

function isSameDraft(a: Draft, b: Draft) {
  const first = trimDraft(a);
  const second = trimDraft(b);
  return (Object.keys(first) as (keyof Draft)[]).every(
    (key) => first[key] === second[key]
  );
}

function isComplete(draft: Draft) {
  return Boolean(
    draft.title.trim() && draft.challenge.trim() && draft.solution.trim()
  );
}

function getNextProjectStep(
  project: Innovation
): "plan" | "experiment" | null {
  const projectDraft = toDraft(project);

  if (!isComplete(projectDraft)) {
    return null;
  }

  if (!projectDraft.plan_completed) {
    return "plan";
  }

  if (!projectDraft.experiment_completed) {
    return "experiment";
  }

  return null;
}

// Unsaved work is backed up in this browser tab, so that the Back button or a
// reload does not lose it.
const backupKey = (teacherId: string) => `gv-innovation-draft:${teacherId}`;

type Backup = { id: string | null; draft: Draft; tab: InnovationTab };

function readBackup(teacherId: string): Backup | null {
  try {
    const backup = JSON.parse(
      sessionStorage.getItem(backupKey(teacherId)) || "null"
    );
    return backup?.draft ? (backup as Backup) : null;
  } catch {
    return null;
  }
}

function writeBackup(teacherId: string, backup: Backup | null) {
  try {
    if (backup) {
      sessionStorage.setItem(backupKey(teacherId), JSON.stringify(backup));
    } else {
      sessionStorage.removeItem(backupKey(teacherId));
    }
  } catch {
    // Storage can be unavailable; the page still works without a backup.
  }
}

// Completing a step moves the stage forward, never backward.
function advanceStage(current: ProjectStatus, reached: ProjectStatus) {
  return stages.indexOf(current) < stages.indexOf(reached) ? reached : current;
}

const statusStyles: Record<ProjectStatus, string> = {
  idea: "bg-slate-100 text-slate-700",
  planning: "bg-[#EDEDF8] text-[#262671]",
  ready_to_try: "bg-[#EAF4F6] text-[#086987]",
  testing: "bg-amber-50 text-amber-800",
  improved: "bg-emerald-50 text-emerald-800",
};

async function fetchInnovations(teacherId: string) {
  return supabase
    .from("teacher_innovations")
    .select("*")
    .eq("teacher_id", teacherId)
    .order("updated_at", { ascending: false });
}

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
  const [loadFailed, setLoadFailed] = useState(false);

  // My Projects is the default landing page.
  const [activeTab, setActiveTab] =
    useState<InnovationTab>("projects");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  // What is currently stored in the database for the open project.
  const [savedDraft, setSavedDraft] = useState<Draft>(emptyDraft);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [mentorMessages, setMentorMessages] = useState<ChatMessage[]>([]);
  const [mentorInput, setMentorInput] = useState("");
  const [mentorSending, setMentorSending] = useState(false);
  const [mentorError, setMentorError] = useState("");

  // Changes whenever another project is opened, so that a slow save or mentor
  // reply can never land in the wrong project.
  const workspaceRef = useRef(0);

  const hi = language === "hi";
  const dirty = !isSameDraft(draft, savedDraft);

  // Later stages are available only for a saved, complete project.
  const canContinueProject = Boolean(editingId) && isComplete(savedDraft);

  // Lists the projects and reopens any work that was left unsaved.
  function showLoaded(id: string, projects: Innovation[]) {
    setInnovations(projects);

    const backup = readBackup(id);
    if (!backup) return;

    const project = projects.find((item) => item.id === backup.id);
    // The project was deleted since the backup was made.
    if (backup.id && !project) return;

    const restored = { ...emptyDraft, ...backup.draft };
    const saved = project ? toDraft(project) : emptyDraft;
    if (isSameDraft(restored, saved)) return;

    setEditingId(backup.id);
    setDraft(restored);
    setSavedDraft(saved);
    setActiveTab(backup.tab);
    setNotice({
      type: "success",
      text:
        localStorage.getItem("language") === "hi"
          ? "आपके वे बदलाव वापस आ गए हैं जो सहेजे नहीं गए थे।"
          : "We restored the changes you had not saved.",
    });
  }

  // Use the same saved language as the other pages, and pick up changes made
  // elsewhere.
  useEffect(() => {
    const sync = () => {
      const next = localStorage.getItem("language") === "hi" ? "hi" : "en";
      setLanguage(next);
      document.documentElement.lang = next;
    };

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

  useEffect(() => {
    async function loadPage() {
      const { data: sessionData } = await supabase.auth.getSession();

      if (!sessionData.session) {
        router.replace("/login");
        return;
      }

      const id = sessionData.session.user.id;
      setTeacherId(id);

      const { data, error } = await fetchInnovations(id);

      if (error) {
        console.error("Loading innovations error:", error);
        setLoadFailed(true);
      } else {
        showLoaded(id, (data ?? []) as Innovation[]);
      }

      setLoading(false);
    }

    loadPage();
  }, [router]);

  // Warn before closing or reloading the tab with unsaved work.
  useEffect(() => {
    if (!dirty) return;

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function retryLoading() {
    if (!teacherId) return;

    setLoading(true);
    setLoadFailed(false);

    const { data, error } = await fetchInnovations(teacherId);

    if (error) {
      console.error("Loading innovations error:", error);
      setLoadFailed(true);
    } else {
      showLoaded(teacherId, (data ?? []) as Innovation[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (!teacherId || loading || loadFailed) return;

    writeBackup(
      teacherId,
      dirty ? { id: editingId, draft, tab: activeTab } : null
    );
  }, [teacherId, loading, loadFailed, dirty, editingId, draft, activeTab]);

  function toggleLanguage() {
    const next = hi ? "en" : "hi";
    setLanguage(next);
    localStorage.setItem("language", next);
    document.documentElement.lang = next;
    window.dispatchEvent(new Event("language-change"));
  }

  function updateDraft<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => {
      const updated = { ...previous, [key]: value };

      // Editing a completed plan means it needs to be completed again.
      if (key === "implementation_plan") {
        updated.plan_completed = false;
      }

      // Changing what happened means the reflection needs to be completed again.
      // Next steps can be refined without undoing it.
      if (key === "experiment_notes" || key === "outcome") {
        updated.experiment_completed = false;
      }

      return updated;
    });

    setNotice(null);
  }

  function confirmDiscard() {
    return (
      !dirty ||
      window.confirm(
        hi
          ? "आपके कुछ बदलाव सहेजे नहीं गए हैं। क्या आप उन्हें छोड़ना चाहते हैं?"
          : "You have unsaved changes. Discard them?"
      )
    );
  }

  function confirmLeavePage() {
    if (!confirmDiscard()) return false;

    // The teacher chose to discard. Clear the page too, because Next.js can
    // keep it in memory and show it again.
    if (dirty) {
      if (teacherId) writeBackup(teacherId, null);
      resetWorkspace(null, emptyDraft, emptyDraft);
      setActiveTab("projects");
    }
    return true;
  }

  function resetWorkspace(id: string | null, next: Draft, saved: Draft) {
    workspaceRef.current += 1;
    setEditingId(id);
    setDraft(next);
    setSavedDraft(saved);
    setMentorMessages([]);
    setMentorInput("");
    setMentorError("");
    setMentorSending(false);
    setNotice(null);
  }

  function showTab(tab: InnovationTab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Leaves the workspace for My Projects or Discover.
  function leaveWorkspace(tab: "projects" | "discover") {
    if (!confirmDiscard()) return;

    resetWorkspace(null, emptyDraft, emptyDraft);
    showTab(tab);
  }

  function startNewProject(title = "") {
    if (!confirmDiscard()) return;

    resetWorkspace(null, { ...emptyDraft, title }, emptyDraft);
    showTab("develop");
  }

  // Open a saved project only after protecting any unsaved work in the
  // currently open project. The destination stage is always passed explicitly.
  function openProject(project: Innovation, tab: InnovationTab) {
    if (!confirmDiscard()) return;

    const projectDraft = toDraft(project);
    resetWorkspace(project.id, projectDraft, projectDraft);
    showTab(tab);
  }

  function openWorkspaceTab(tab: InnovationTab) {
    if (tab !== "develop" && !canContinueProject) return;

    setNotice(null);
    showTab(tab);
  }

  function completeStep(step: "plan" | "experiment") {
    setDraft((previous) =>
      step === "plan"
        ? {
            ...previous,
            plan_completed: true,
            status: advanceStage(previous.status, "ready_to_try"),
          }
        : {
            ...previous,
            experiment_completed: true,
            status: advanceStage(previous.status, "improved"),
          }
    );
    setNotice(null);
  }

  // Each part stays under the API's per-message limit.
  function getProjectContext() {
    const or = (value: string, max: number, fallback: string) =>
      clip(value, max) || fallback;

    return [
      `Current classroom innovation project (long entries are shortened):

Title: ${or(draft.title, 150, "Not yet named")}
Classroom challenge: ${or(draft.challenge, 700, "Not yet described")}
Original solution or idea: ${or(draft.solution, 950, "Not yet defined")}
Project stage: ${draft.status}`,
      `Implementation plan: ${or(draft.implementation_plan, 650, "Not yet prepared")}
Classroom experiment notes: ${or(draft.experiment_notes, 450, "No experiment recorded yet")}
Observed outcome: ${or(draft.outcome, 400, "No outcome recorded yet")}
Next steps: ${or(draft.next_steps, 250, "Not yet decided")}

Do not assume that an experiment has taken place unless it is recorded above.`,
    ];
  }

  async function sendMentorMessage(text: string) {
    const messageText = text.trim();

    if (!messageText || mentorSending) return;

    const workspace = workspaceRef.current;
    const history = mentorMessages;
    const updated: ChatMessage[] = [
      ...history,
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
            ...[mentorInstructions, ...getProjectContext()].map((content) => ({
              role: "user",
              content,
            })),
            ...updated.slice(-HISTORY_LIMIT).map((item) => ({
              role: item.role,
              content: item.content.slice(0, MAX_MESSAGE_LENGTH),
            })),
          ],
          language,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          errorText(
            data.detail,
            hi
              ? "AI मेंटर उत्तर नहीं दे सका। कृपया पुनः प्रयास करें।"
              : "The AI Mentor could not reply. Please try again."
          )
        );
      }

      if (!data.reply) {
        throw new Error(
          hi
            ? "उत्तर तैयार नहीं हो सका। कृपया पुनः प्रयास करें।"
            : "I couldn't generate a response. Please try again."
        );
      }

      if (workspace !== workspaceRef.current) return;

      setMentorMessages([
        ...updated,
        { role: "assistant", content: data.reply },
      ]);
    } catch (error) {
      console.error("Innovation Mentor error:", error);

      if (workspace !== workspaceRef.current) return;

      // Give the teacher their question back so they can send it again.
      setMentorMessages(history);
      setMentorInput(messageText);
      setMentorError(
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : hi
            ? "AI से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।"
            : "Unable to connect to the AI Mentor. Please try again."
      );
    } finally {
      if (workspace === workspaceRef.current) setMentorSending(false);
    }
  }

  function startMentor() {
    if (!draft.title.trim() || !draft.challenge.trim()) {
      setMentorError(
        hi
          ? "पहले अपने विचार का नाम और कक्षा की चुनौती लिखें।"
          : "Please enter your project title and classroom challenge first."
      );
      return;
    }

    const questions = {
      plan: hi
        ? "मेरी कार्यान्वयन योजना को बेहतर बनाने में मदद करें।"
        : "Help me improve my implementation plan.",
      experiment: hi
        ? "मेरे प्रयोग पर विचार करने और अगले कदम तय करने में मदद करें।"
        : "Help me reflect on my experiment and decide what to do next.",
      other: hi
        ? "मेरे प्रोजेक्ट को देखें और सबसे उपयोगी अगला कदम सुझाएं।"
        : "Review my project and suggest the most useful next step.",
    };

    sendMentorMessage(
      activeTab === "plan" || activeTab === "experiment"
        ? questions[activeTab]
        : questions.other
    );
  }

  // Adds a suggestion to the field that belongs to the open stage, without
  // replacing what the teacher wrote.
  function addMentorSuggestion(index: number) {
    const field =
      activeTab === "plan"
        ? "implementation_plan"
        : activeTab === "experiment"
          ? "next_steps"
          : "solution";
    const heading = hi ? "AI मेंटर का सुझाव:" : "AI Mentor suggestion:";
    const addition = `${heading}\n${mentorMessages[index].content}`;
    const current = draft[field].trim();

    updateDraft(field, current ? `${current}\n\n${addition}` : addition);
    setMentorMessages((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, addedToProject: true } : item
      )
    );
    setNotice({
      type: "success",
      text: hi
        ? "सुझाव जोड़ दिया गया है। इसे संपादित करें और सहेजें।"
        : "Suggestion added. Edit it as you like, then save.",
    });
  }

  async function saveInnovation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!teacherId || saving) return;

    if (!isComplete(draft)) {
      setNotice({
        type: "error",
        text: hi
          ? "कृपया प्रोजेक्ट का नाम, कक्षा की चुनौती और अपना समाधान भरें।"
          : "Please complete the project title, classroom challenge and proposed solution.",
      });
      return;
    }

    setSaving(true);
    setNotice(null);

    const workspace = workspaceRef.current;
    const projectData = {
      ...trimDraft(draft),
      teacher_id: teacherId,
      updated_at: new Date().toISOString(),
    };
    const table = supabase.from("teacher_innovations");

    const { data, error } = await (editingId
      ? table
          .update(projectData)
          .eq("id", editingId)
          .eq("teacher_id", teacherId)
      : table.insert(projectData)
    )
      .select()
      .single();

    setSaving(false);

    if (error) {
      console.error("Saving innovation error:", error);

      if (workspace === workspaceRef.current) {
        setNotice({
          type: "error",
          text: hi
            ? "प्रोजेक्ट सहेजा नहीं जा सका। कृपया पुनः प्रयास करें।"
            : "Could not save the project. Please try again.",
        });
      }
      return;
    }

    const saved = data as Innovation;

    // The most recently saved project goes to the top of the list.
    setInnovations((previous) => [
      saved,
      ...previous.filter((item) => item.id !== saved.id),
    ]);

    if (workspace !== workspaceRef.current) return;

    setEditingId(saved.id);
    setSavedDraft(toDraft(saved));
    setNotice({
      type: "success",
      text: hi
        ? "प्रोजेक्ट सफलतापूर्वक सहेज लिया गया!"
        : "Project saved successfully!",
    });
  }

  async function deleteInnovation(id: string) {
    if (
      !teacherId ||
      !window.confirm(
        hi
          ? "क्या आप इस प्रोजेक्ट को हमेशा के लिए हटाना चाहते हैं? यह कार्रवाई वापस नहीं की जा सकती।"
          : "Are you sure you want to permanently delete this project? This action cannot be undone."
      )
    ) {
      return;
    }

    setDeletingId(id);
    setNotice(null);

    const { error } = await supabase
      .from("teacher_innovations")
      .delete()
      .eq("id", id)
      .eq("teacher_id", teacherId);

    setDeletingId(null);

    if (error) {
      console.error("Deleting innovation error:", error);
      setNotice({
        type: "error",
        text: hi
          ? "प्रोजेक्ट हटाया नहीं जा सका। कृपया पुनः प्रयास करें।"
          : "Could not delete the project. Please try again.",
      });
      return;
    }

    setInnovations((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  // Sharing now opens Teacher Community. The teacher can add a personal
  // message, preview the innovation and publish it from the community composer.
  function shareInnovation(item: Innovation) {
    const complete =
      isComplete(toDraft(item)) &&
      item.plan_completed &&
      item.experiment_completed;

    if (!complete) {
      setNotice({
        type: "error",
        text: hi
          ? "साझा करने से पहले तीनों चरण पूरे करें।"
          : "Complete all three steps before sharing your project.",
      });
      return;
    }

    router.push(
      `/teacher-community?shareInnovation=${encodeURIComponent(item.id)}`
    );
  }

  const inputClass =
    "w-full border border-[#B9DCE3] rounded-xl p-3 text-sm text-[#081849] outline-none focus:border-[#0A7FA6] focus:ring-2 focus:ring-[#CFF1F5] bg-white";

  const labelClass =
    "block text-sm font-semibold text-[#081849] mb-2";

  const noticeBanner = notice && (
    <p
      role={notice.type === "error" ? "alert" : "status"}
      className={`rounded-lg border p-3 text-sm ${
        notice.type === "error"
          ? "bg-red-50 border-red-200 text-red-700"
          : "bg-[#EAF4F6] border-[#B9DCE3] text-[#081849]"
      }`}
    >
      {notice.text}
    </p>
  );

  const mentorPanel = (
    <section
      id="innovation-mentor"
      className="bg-white border border-[#D3E6EA] rounded-xl overflow-hidden"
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
              ? "अपने विचार को बेहतर बनाने के लिए मार्गदर्शन प्राप्त करें।"
              : "Get guidance to strengthen your classroom idea."}
          </p>
        </div>

        <button
          type="button"
          onClick={startMentor}
          disabled={mentorSending}
          className="ml-auto shrink-0 bg-[#262671] hover:bg-[#181850] disabled:opacity-50 text-white rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          {hi ? "मेंटर से पूछें" : "Ask Your Mentor"}
        </button>
      </div>

      {(mentorMessages.length > 0 || mentorSending || mentorError) && (
        <div
          aria-live="polite"
          className="p-5 space-y-4 bg-[#F7FBFC] max-h-[550px] overflow-y-auto"
        >
          {mentorMessages.map((item, index) => (
            <div
              key={index}
              className={`flex ${
                item.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {item.role === "user" ? (
                <div className="max-w-[90%] rounded-2xl rounded-br-sm bg-[#262671] text-white px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words">
                  {item.content}
                </div>
              ) : (
                <div className="max-w-[95%] min-w-0 break-words rounded-2xl rounded-bl-sm bg-white border border-[#D3E6EA] text-[#081849] px-4 py-4 text-sm leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_strong]:font-bold [&_h2]:font-bold [&_h2]:text-[#262671] [&_h2]:text-base [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:text-[#0A7FA6] [&_h3]:mt-3 [&_h3]:mb-2">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {item.content}
                  </ReactMarkdown>

                  <button
                    type="button"
                    onClick={() => addMentorSuggestion(index)}
                    disabled={item.addedToProject}
                    className="mt-3 text-xs font-semibold text-[#0A7FA6] hover:underline disabled:no-underline disabled:opacity-60"
                  >
                    {item.addedToProject
                      ? hi
                        ? "जोड़ दिया गया"
                        : "Added"
                      : activeTab === "plan"
                        ? hi
                          ? "इस सुझाव को योजना में जोड़ें"
                          : "Add to my plan"
                        : activeTab === "experiment"
                          ? hi
                            ? "इस सुझाव को अगले कदमों में जोड़ें"
                            : "Add to my next steps"
                          : hi
                            ? "इस सुझाव को अपने विचार में जोड़ें"
                            : "Add to my idea"}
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
      )}

      <form
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          sendMentorMessage(mentorInput);
        }}
        className="p-4 border-t border-[#D3E6EA] bg-white flex items-center gap-3"
      >
        <input
          value={mentorInput}
          onChange={(e) => setMentorInput(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={mentorSending}
          aria-label={hi ? "मेंटर के लिए सवाल" : "Question for the mentor"}
          placeholder={
            hi
              ? "अपने प्रोजेक्ट के बारे में सवाल पूछें..."
              : "Ask a question about your project..."
          }
          className="flex-1 min-w-0 border border-[#D3E6EA] rounded-xl px-4 py-3 text-sm text-[#081849] outline-none focus:border-[#262671]"
        />

        <button
          type="submit"
          disabled={!mentorInput.trim() || mentorSending}
          className="shrink-0 bg-[#262671] text-white rounded-lg px-5 py-3 text-sm font-semibold disabled:opacity-40 hover:bg-[#181850]"
        >
          {hi ? "भेजें" : "Send"}
        </button>
      </form>
    </section>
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

  const workspaceSteps = [
    {
      tab: "develop",
      done: canContinueProject,
      label: hi ? "विचार विकसित करें" : "Develop an Idea",
    },
    {
      tab: "plan",
      done: draft.plan_completed,
      label: hi ? "योजना बनाएं" : "Plan & Implement",
    },
    {
      tab: "experiment",
      done: draft.experiment_completed,
      label: hi ? "प्रयोग और चिंतन" : "Experiment & Reflect",
    },
  ] as const;

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={toggleLanguage}
      title={hi ? "इनोवेशन लैब" : "Innovation Lab"}
      activePath="/innovation-lab"
      onBeforeLeave={confirmLeavePage}
      // The workspace has its own mentor, and the floating button covers it.
      showChatWidget={activeTab === "projects" || activeTab === "discover"}
    >
      <div className="space-y-6">

        {/* PAGE INTRODUCTION */}

        <section className="rounded-2xl bg-gradient-to-r from-[#262671] to-[#0A7FA6] p-6 md:p-8 text-white">
          <div>
            <p className="text-xs font-semibold text-[#CFF1F5] mb-2">
              {hi ? "सोचें। प्रयोग करें। सुधारें।" : "Think. Experiment. Improve."}
            </p>

            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">
              {hi
                ? "अपने शिक्षण विचारों को नवाचार में बदलें"
                : "Turn your teaching ideas into innovations"}
            </h1>

            <p className="text-sm text-white/85 max-w-xl leading-relaxed">
              {hi
                ? "अपना प्रोजेक्ट शुरू करें, उसे सहेजें और अपनी सुविधानुसार आगे बढ़ाएं।"
                : "Start a project, save your work and return whenever you are ready to take it further."}
            </p>
          </div>
        </section>

        {/* MAIN NAVIGATION */}

        <nav className="flex gap-6 border-b border-[#D3E6EA]">
          {(
            [
              {
                tab: "projects",
                icon: "folder",
                en: "My Projects",
                hin: "मेरे प्रोजेक्ट",
              },
              {
                tab: "discover",
                icon: "compass",
                en: "Discover & Explore",
                hin: "खोजें और जानें",
              },
            ] as const
          ).map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => leaveWorkspace(item.tab)}
              aria-pressed={activeTab === item.tab}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold ${
                activeTab === item.tab
                  ? "border-[#262671] text-[#262671]"
                  : "border-transparent text-[#51607F] hover:text-[#081849]"
              }`}
            >
              <Icon name={item.icon} className="w-4 h-4" />
              {hi ? item.hin : item.en}
            </button>
          ))}
        </nav>

        {/* MY PROJECTS: DEFAULT LANDING PAGE */}

        {activeTab === "projects" && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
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
                onClick={() => startNewProject()}
                className="inline-flex items-center justify-center gap-2 bg-[#262671] hover:bg-[#181850] text-white rounded-lg px-5 py-3 text-sm font-semibold transition-colors"
              >
                <Icon name="plus" className="w-4 h-4" />
                {hi ? "नया प्रोजेक्ट शुरू करें" : "Start a New Project"}
              </button>
            </div>

            {noticeBanner}

            {loading ? (
              <div className="bg-white border border-[#D3E6EA] rounded-xl p-8 text-center">
                <p className="text-sm text-[#51607F]">
                  {hi
                    ? "आपके प्रोजेक्ट लोड हो रहे हैं..."
                    : "Loading your projects..."}
                </p>
              </div>
            ) : loadFailed ? (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl p-8 text-center"
              >
                <p className="text-sm text-red-700">
                  {hi
                    ? "आपके प्रोजेक्ट लोड नहीं हो सके। वे हटाए नहीं गए हैं।"
                    : "We couldn't load your projects. They have not been deleted."}
                </p>
                <button
                  type="button"
                  onClick={retryLoading}
                  className="mt-4 bg-[#262671] hover:bg-[#181850] text-white rounded-lg px-5 py-3 text-sm font-semibold"
                >
                  {hi ? "पुनः प्रयास करें" : "Try Again"}
                </button>
              </div>
            ) : innovations.length === 0 ? (
              <div className="bg-white border border-dashed border-[#B9DCE3] rounded-2xl p-8 md:p-12 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center mx-auto mb-4">
                  <Icon name="folder-plus" className="w-7 h-7" />
                </div>

                <h3 className="font-bold text-lg text-[#081849]">
                  {hi
                    ? "अभी कोई प्रोजेक्ट नहीं है"
                    : "You haven't created a project yet"}
                </h3>

                <p className="text-sm text-[#51607F] mt-2 max-w-md mx-auto">
                  {hi
                    ? "अपनी कक्षा की किसी चुनौती को चुनें और अपना पहला नवाचार प्रोजेक्ट शुरू करें।"
                    : "Choose a classroom challenge and start developing your first innovation project."}
                </p>

                <button
                  type="button"
                  onClick={() => startNewProject()}
                  className="mt-5 inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] text-white rounded-lg px-5 py-3 text-sm font-semibold"
                >
                  <Icon name="plus" className="w-4 h-4" />
                  {hi ? "अपना पहला प्रोजेक्ट बनाएं" : "Create Your First Project"}
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {innovations.map((item) => {
                  const project = toDraft(item);
                  const nextStep = getNextProjectStep(item);
                  const stepsDone = [
                    isComplete(project),
                    project.plan_completed,
                    project.experiment_completed,
                  ];
                  const doneCount = stepsDone.filter(Boolean).length;

                  return (
                    <article
                      key={item.id}
                      className="bg-white border border-[#D3E6EA] rounded-xl flex flex-col hover:border-[#B9DCE3] hover:shadow-md transition-shadow"
                    >
                      <div className="p-5 flex-1">
                        <div className="flex justify-between items-start gap-3">
                          <h3 className="min-w-0 font-bold text-[#081849] text-base break-words">
                            {item.title}
                          </h3>

                          <span
                            className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${statusStyles[project.status]}`}
                          >
                            {getStatusLabel(project.status, hi)}
                          </span>
                        </div>

                        <p className="text-xs text-[#718096] mt-1">
                          {hi ? "अंतिम बार अपडेट:" : "Last updated:"}{" "}
                          {new Date(
                            item.updated_at || item.created_at
                          ).toLocaleDateString(hi ? "hi-IN" : "en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>

                        <p className="text-xs font-semibold text-[#081849] mt-4 mb-1">
                          {hi ? "कक्षा की चुनौती" : "Classroom challenge"}
                        </p>
                        <p className="text-sm text-[#51607F] leading-relaxed whitespace-pre-wrap break-words line-clamp-2">
                          {item.challenge}
                        </p>

                        <p className="text-xs font-semibold text-[#081849] mt-3 mb-1">
                          {hi ? "प्रस्तावित समाधान" : "Proposed solution"}
                        </p>
                        <p className="text-sm text-[#51607F] leading-relaxed whitespace-pre-wrap break-words line-clamp-2">
                          {item.solution ||
                            (hi
                              ? "अभी समाधान विकसित किया जा रहा है।"
                              : "No proposed solution added yet.")}
                        </p>

                        <div className="mt-4 flex items-center gap-3">
                          <div
                            aria-hidden="true"
                            className="flex flex-1 gap-1"
                          >
                            {stepsDone.map((done, index) => (
                              <span
                                key={index}
                                className={`h-1.5 flex-1 rounded-full ${
                                  done ? "bg-[#0A7FA6]" : "bg-[#E5EBEF]"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-[#51607F]">
                            {doneCount === 3
                              ? hi
                                ? "सभी चरण पूरे हुए"
                                : "All Steps Completed"
                              : hi
                                ? `3 में से ${doneCount} चरण`
                                : `${doneCount} of 3 steps`}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-[#E5EBEF] px-5 py-3">
                        {nextStep && (
                          <button
                            type="button"
                            onClick={() => openProject(item, nextStep)}
                            className="inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] text-white rounded-lg px-3.5 py-2 text-xs font-semibold"
                          >
                            {nextStep === "plan"
                              ? hi
                                ? "योजना और क्रियान्वयन"
                                : "Continue: Plan & Implement"
                              : hi
                                ? "प्रयोग और चिंतन"
                                : "Continue: Experiment & Reflect"}
                            <Icon name="arrow-right" className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openProject(item, "develop")}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#B9DCE3] bg-white hover:bg-[#F0F7F9] text-[#262671] px-3.5 py-2 text-xs font-semibold"
                        >
                          <Icon name="folder-open" className="w-4 h-4" />
                          {hi ? "खोलें और संपादित करें" : "Open & Edit"}
                        </button>

                        {doneCount === 3 && (
                          <button
                            type="button"
                            onClick={() => shareInnovation(item)}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#B9DCE3] bg-white hover:bg-[#F0F7F9] text-[#0A7FA6] px-3.5 py-2 text-xs font-semibold"
                          >
                            <Icon name="users" className="w-4 h-4" />
                            {item.community_post_id
                              ? hi
                                ? "पोस्ट संपादित करें"
                                : "Edit Community Post"
                              : hi
                                ? "समुदाय में साझा करें"
                                : "Share with Community"}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => deleteInnovation(item.id)}
                          aria-label={hi ? "हटाएं" : "Delete"}
                          title={hi ? "हटाएं" : "Delete"}
                          className="ml-auto rounded-lg p-2 text-[#718096] hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Icon name="trash-2" className="w-4 h-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* DISCOVER & EXPLORE */}

        {activeTab === "discover" && (
          <section className="space-y-5">
            <div>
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
                    <Image
                      src={item.image}
                      alt=""
                      width={640}
                      height={320}
                      sizes="(min-width: 640px) 50vw, 100vw"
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

                    <button
                      type="button"
                      onClick={() => startNewProject(item.title)}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0A7FA6] hover:underline"
                    >
                      {hi
                        ? "इस विषय पर प्रोजेक्ट शुरू करें"
                        : "Start a project on this"}
                      <Icon name="arrow-right" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="rounded-2xl border border-[#D3E6EA] bg-[#F7FBFC] p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-[#081849]">
                  {hi
                    ? "क्या आपके पास पहले से कोई विचार है?"
                    : "Have an idea of your own?"}
                </h3>

                <p className="text-sm text-[#51607F] mt-1">
                  {hi
                    ? "अपनी कक्षा की चुनौती और उसका समाधान एक नए प्रोजेक्ट में लिखें।"
                    : "Start a project to describe your classroom challenge and proposed solution."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => startNewProject()}
                className="shrink-0 bg-[#262671] hover:bg-[#181850] text-white rounded-lg px-5 py-3 text-sm font-semibold"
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
                  onClick={() => leaveWorkspace("projects")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A7FA6] hover:underline mb-3"
                >
                  <Icon name="arrow-left" className="w-3.5 h-3.5" />
                  {hi ? "मेरे प्रोजेक्ट पर वापस जाएं" : "Back to My Projects"}
                </button>

                <h2 className="text-xl font-bold text-[#081849]">
                  {activeTab === "develop"
                    ? editingId
                      ? hi
                        ? "प्रोजेक्ट संपादित करें"
                        : "Edit Your Project"
                      : hi
                        ? "नया प्रोजेक्ट बनाएं"
                        : "Create a New Project"
                    : activeTab === "plan"
                      ? hi
                        ? "योजना और क्रियान्वयन"
                        : "Plan & Implement"
                      : hi
                        ? "प्रयोग और चिंतन"
                        : "Experiment & Reflect"}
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

              <div className="flex flex-col items-end gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#51607F]">
                  {hi ? "स्थिति" : "Stage"}
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      updateDraft("status", e.target.value as ProjectStatus)
                    }
                    className="rounded-lg border border-[#B9DCE3] bg-white px-3 py-2 text-xs text-[#081849]"
                  >
                    {stages.map((stage) => (
                      <option key={stage} value={stage}>
                        {getStatusLabel(stage, hi)}
                      </option>
                    ))}
                  </select>
                </label>

                {dirty && (
                  <span className="text-xs font-semibold text-[#893172]">
                    {hi ? "बदलाव सहेजे नहीं गए" : "Unsaved changes"}
                  </span>
                )}
              </div>
            </div>

            {/* WORKSPACE STAGE NAVIGATION */}

            <div className="bg-white border border-[#D3E6EA] rounded-xl p-2">
              <ol className="grid sm:grid-cols-3 gap-1">
                {workspaceSteps.map((step, index) => (
                  <li key={step.tab}>
                    <button
                      type="button"
                      disabled={
                        step.tab !== "develop" && !canContinueProject
                      }
                      onClick={() => openWorkspaceTab(step.tab)}
                      aria-current={
                        activeTab === step.tab ? "step" : undefined
                      }
                      className={`w-full flex items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed ${
                        activeTab === step.tab
                          ? "bg-[#EDEDF8] text-[#262671]"
                          : "text-[#51607F] enabled:hover:bg-[#F0F7F9]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs ${
                          activeTab === step.tab
                            ? "bg-[#262671] text-white"
                            : step.done
                              ? "bg-[#0A7FA6] text-white"
                              : "border border-[#B9DCE3] bg-white"
                        }`}
                      >
                        {step.done && activeTab !== step.tab
                          ? "✓"
                          : index + 1}
                      </span>
                      {step.label}
                    </button>
                  </li>
                ))}
              </ol>

              {!canContinueProject && (
                <p className="px-3 pt-2 pb-1 text-xs text-[#51607F]">
                  {hi
                    ? "चरण 2 और 3 खोलने के लिए नाम, चुनौती और समाधान भरकर प्रोजेक्ट सहेजें।"
                    : "Save a title, challenge and solution to unlock steps 2 and 3."}
                </p>
              )}
            </div>

            {/* STAGE FORM */}

            <form
              onSubmit={saveInnovation}
              className="bg-white border border-[#D3E6EA] rounded-xl p-5 md:p-7 space-y-5"
            >
              {activeTab === "develop" ? (
                <>
                  <div>
                    <label htmlFor="project-title" className={labelClass}>
                      {hi ? "प्रोजेक्ट का नाम *" : "Project Title *"}
                    </label>

                    <input
                      id="project-title"
                      value={draft.title}
                      onChange={(e) => updateDraft("title", e.target.value)}
                      aria-required="true"
                      placeholder={
                        hi
                          ? "अपने प्रोजेक्ट का नाम लिखें"
                          : "Give your project a clear name"
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="project-challenge" className={labelClass}>
                      {hi ? "कक्षा की चुनौती *" : "Classroom Challenge *"}
                    </label>

                    <textarea
                      id="project-challenge"
                      value={draft.challenge}
                      onChange={(e) =>
                        updateDraft("challenge", e.target.value)
                      }
                      rows={3}
                      aria-required="true"
                      placeholder={
                        hi
                          ? "आपकी कक्षा में कौन-सी समस्या या चुनौती है?"
                          : "What problem or challenge are you trying to address?"
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="project-solution" className={labelClass}>
                      {hi ? "प्रस्तावित समाधान *" : "Proposed Solution *"}
                    </label>

                    <textarea
                      id="project-solution"
                      value={draft.solution}
                      onChange={(e) =>
                        updateDraft("solution", e.target.value)
                      }
                      rows={5}
                      aria-required="true"
                      placeholder={
                        hi
                          ? "आप इस चुनौती का समाधान कैसे करना चाहते हैं?"
                          : "Describe your proposed solution. It is okay if it is still taking shape."
                      }
                      className={inputClass}
                    />
                  </div>
                </>
              ) : (
                <div className="bg-[#F7FBFC] rounded-xl p-4 border border-[#D3E6EA]">
                  <p className="text-xs font-semibold text-[#0A7FA6] mb-1">
                    {hi ? "आपका प्रोजेक्ट" : "Your project"}
                  </p>
                  <h3 className="font-bold text-[#081849] break-words">
                    {draft.title}
                  </h3>
                  <p className="text-sm text-[#51607F] mt-1 whitespace-pre-wrap break-words">
                    {draft.challenge}
                  </p>
                </div>
              )}

              {activeTab === "plan" && (
                <>
                  <div>
                    <label htmlFor="project-plan" className={labelClass}>
                      {hi ? "कार्यान्वयन योजना" : "Implementation Plan"}
                    </label>

                    <p
                      id="project-plan-help"
                      className="text-xs text-[#51607F] mb-2"
                    >
                      {hi
                        ? "चरण, आवश्यक सामग्री और कक्षा में लागू करने का तरीका लिखें।"
                        : "Describe the steps, resources required and how you will implement the idea."}
                    </p>

                    <textarea
                      id="project-plan"
                      value={draft.implementation_plan}
                      onChange={(e) =>
                        updateDraft("implementation_plan", e.target.value)
                      }
                      rows={7}
                      aria-describedby="project-plan-help"
                      placeholder={
                        hi
                          ? "1. पहला चरण...\n2. आवश्यक सामग्री...\n3. कक्षा में लागू करने का तरीका..."
                          : "1. First step...\n2. Materials and resources needed...\n3. How you will introduce it in class..."
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="rounded-xl border border-[#D3E6EA] bg-[#F7FBFC] p-4">
                    <p className="text-sm font-semibold text-[#081849] mb-2">
                      {hi
                        ? "चरण 2 पूरा होने पर इसे चिह्नित करें"
                        : "When you finish this step, mark it as complete"}
                    </p>
                    <button
                      type="button"
                      disabled={!draft.implementation_plan.trim()}
                      onClick={() => completeStep("plan")}
                      className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                        draft.plan_completed
                          ? "bg-[#EAF4F6] text-[#0A7FA6] border border-[#B9DCE3]"
                          : "bg-[#0A7FA6] hover:bg-[#086987] text-white disabled:opacity-40"
                      }`}
                    >
                      {draft.plan_completed
                        ? hi
                          ? "चरण 2 पूरा हुआ"
                          : "Step 2 Completed"
                        : hi
                          ? "चरण 2 को पूरा चिह्नित करें"
                          : "Mark Step 2 as Complete"}
                    </button>
                    <p className="text-xs text-[#718096] mt-2">
                      {hi
                        ? "इस बदलाव को सहेजने के लिए नीचे योजना सहेजें पर क्लिक करें।"
                        : "Click Save Plan below to save your completion status."}
                    </p>
                  </div>
                </>
              )}

              {activeTab === "experiment" && (
                <>
                  <div>
                    <label htmlFor="project-notes" className={labelClass}>
                      {hi ? "प्रयोग के नोट्स" : "Experiment Notes"}
                    </label>

                    <p
                      id="project-notes-help"
                      className="text-xs text-[#51607F] mb-2"
                    >
                      {hi
                        ? "आपने कक्षा में क्या किया? विद्यार्थियों ने कैसी प्रतिक्रिया दी?"
                        : "What did you try? How did students respond? What did you observe?"}
                    </p>

                    <textarea
                      id="project-notes"
                      value={draft.experiment_notes}
                      onChange={(e) =>
                        updateDraft("experiment_notes", e.target.value)
                      }
                      rows={4}
                      aria-describedby="project-notes-help"
                      placeholder={
                        hi
                          ? "कक्षा में किए गए प्रयोग और विद्यार्थियों की प्रतिक्रियाएं लिखें..."
                          : "Record what you tried and how students responded..."
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="project-outcome" className={labelClass}>
                      {hi ? "परिणाम और सीख" : "Outcome and Learning"}
                    </label>

                    <textarea
                      id="project-outcome"
                      value={draft.outcome}
                      onChange={(e) => updateDraft("outcome", e.target.value)}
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
                    <label htmlFor="project-next" className={labelClass}>
                      {hi ? "अगले कदम" : "Next Steps"}
                    </label>

                    <textarea
                      id="project-next"
                      value={draft.next_steps}
                      onChange={(e) =>
                        updateDraft("next_steps", e.target.value)
                      }
                      rows={3}
                      placeholder={
                        hi
                          ? "अब आप क्या बदलेंगे या आगे क्या करेंगे?"
                          : "What will you change, improve or try next?"
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="rounded-xl border border-[#D3E6EA] bg-[#F7FBFC] p-4">
                    <p className="text-sm font-semibold text-[#081849] mb-2">
                      {hi
                        ? "चरण 3 पूरा होने पर इसे चिह्नित करें"
                        : "When you finish this step, mark it as complete"}
                    </p>
                    <button
                      type="button"
                      disabled={
                        !draft.experiment_notes.trim() || !draft.outcome.trim()
                      }
                      onClick={() => completeStep("experiment")}
                      className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                        draft.experiment_completed
                          ? "bg-[#EAF4F6] text-[#0A7FA6] border border-[#B9DCE3]"
                          : "bg-[#0A7FA6] hover:bg-[#086987] text-white disabled:opacity-40"
                      }`}
                    >
                      {draft.experiment_completed
                        ? hi
                          ? "चरण 3 पूरा हुआ"
                          : "Step 3 Completed"
                        : hi
                          ? "चरण 3 को पूरा चिह्नित करें"
                          : "Mark Step 3 as Complete"}
                    </button>
                    <p className="text-xs text-[#718096] mt-2">
                      {hi
                        ? "इस बदलाव को सहेजने के लिए नीचे अनुभव सहेजें पर क्लिक करें।"
                        : "Click Save Reflection below to save your completion status."}
                    </p>
                  </div>
                </>
              )}

              {noticeBanner}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving || !dirty}
                  className="inline-flex items-center gap-2 bg-[#262671] hover:bg-[#181850] disabled:opacity-50 text-white rounded-lg px-6 py-3 text-sm font-semibold"
                >
                  <Icon name="save" className="w-4 h-4" />
                  {saving
                    ? hi
                      ? "सहेजा जा रहा है..."
                      : "Saving..."
                    : editingId && !dirty
                      ? hi
                        ? "सहेजा गया"
                        : "Saved"
                      : activeTab === "plan"
                        ? hi
                          ? "योजना सहेजें"
                          : "Save Plan"
                        : activeTab === "experiment"
                          ? hi
                            ? "अनुभव सहेजें"
                            : "Save Reflection"
                          : editingId
                            ? hi
                              ? "बदलाव सहेजें"
                              : "Save Changes"
                            : hi
                              ? "प्रोजेक्ट सहेजें"
                              : "Save Project"}
                </button>

                {canContinueProject &&
                  !dirty &&
                  activeTab !== "experiment" && (
                    <button
                      type="button"
                      onClick={() =>
                        openWorkspaceTab(
                          activeTab === "develop" ? "plan" : "experiment"
                        )
                      }
                      className="inline-flex items-center gap-2 bg-[#0A7FA6] hover:bg-[#086987] text-white rounded-lg px-6 py-3 text-sm font-semibold"
                    >
                      {hi ? "अगला चरण" : "Next Step"}
                      <Icon name="arrow-right" className="w-4 h-4" />
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => leaveWorkspace("projects")}
                  className="text-sm font-semibold text-[#51607F] hover:text-[#081849]"
                >
                  {hi ? "मेरे प्रोजेक्ट" : "My Projects"}
                </button>
              </div>
            </form>

            {mentorPanel}
          </section>
        )}
      </div>
    </DashboardShell>
  );
}