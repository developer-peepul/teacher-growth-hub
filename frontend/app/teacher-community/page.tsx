
"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";
import { useLanguage } from "../../lib/preferences";

type Comment = {
  id: string;
  teacher_id: string;
  content: string;
  created_at: string;
};

type Innovation = {
  id: string;
  title: string;
  challenge: string;
  solution: string;
  implementation_plan: string | null;
  experiment_notes: string | null;
  outcome: string | null;
  next_steps: string | null;
  plan_completed: boolean;
  experiment_completed: boolean;
  community_post_id: string | null;
};

type CommunityPost = {
  id: string;
  teacher_id: string;
  content: string;
  category: string;
  created_at: string;
  comments: Comment[];
  likes: string[];
};

const categories = [
  "Teaching Ideas",
  "Classroom Challenges",
  "Questions",
  "Success Stories",
];

export default function TeacherCommunityPage() {
  const router = useRouter();

  const language = useLanguage();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [innovations, setInnovations] = useState<Innovation[]>([]);
  const [sharedInnovations, setSharedInnovations] = useState<Innovation[]>([]);
  const [teacherId, setTeacherId] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [shareInnovationMode, setShareInnovationMode] = useState(false);
  const [selectedInnovationId, setSelectedInnovationId] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const [expandedInnovation, setExpandedInnovation] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const hi = language === "hi";

  const selectedInnovation = innovations.find(
    (item) => item.id === selectedInnovationId
  );


  async function loadPosts(userId: string) {
    const { data, error: postsError } = await supabase
      .from("community_posts")
      .select("id, teacher_id, content, category, created_at")
      .order("created_at", { ascending: false });

    if (postsError) throw postsError;

    const postData = data ?? [];
    const postIds = postData.map((post) => post.id);

    if (postIds.length === 0) {
      setPosts([]);
      setSharedInnovations([]);
      return;
    }

    const [commentsResult, likesResult] = await Promise.all([
      supabase
        .from("community_comments")
        .select("id, post_id, teacher_id, content, created_at")
        .in("post_id", postIds)
        .order("created_at", { ascending: true }),

      supabase
        .from("community_likes")
        .select("post_id, teacher_id")
        .in("post_id", postIds),
    ]);

    if (commentsResult.error) throw commentsResult.error;
    if (likesResult.error) throw likesResult.error;

    const { data: sharedData, error: sharedError } = await supabase
      .from("teacher_innovations")
      .select(
        "id, title, challenge, solution, implementation_plan, experiment_notes, outcome, next_steps, plan_completed, experiment_completed, community_post_id"
      )
      .in("community_post_id", postIds)
      .eq("plan_completed", true)
      .eq("experiment_completed", true);

    if (sharedError) throw sharedError;

    setSharedInnovations((sharedData ?? []) as Innovation[]);

    setPosts(
      postData.map((post) => ({
        ...post,
        comments: (commentsResult.data ?? [])
          .filter((item) => item.post_id === post.id)
          .map((item) => ({
            id: item.id,
            teacher_id: item.teacher_id,
            content: item.content,
            created_at: item.created_at,
          })),
        likes: (likesResult.data ?? [])
          .filter((item) => item.post_id === post.id)
          .map((item) => item.teacher_id),
      }))
    );
  }

  async function loadCompletedInnovations(userId: string) {
    const { data, error } = await supabase
      .from("teacher_innovations")
      .select(
        "id, title, challenge, solution, implementation_plan, experiment_notes, outcome, next_steps, plan_completed, experiment_completed, community_post_id"
      )
      .eq("teacher_id", userId)
      .eq("plan_completed", true)
      .eq("experiment_completed", true)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    setInnovations((data ?? []) as Innovation[]);
  }

  useEffect(() => {
    let active = true;

    async function initialize() {
      const { data, error: authError } = await supabase.auth.getUser();

      if (authError || !data.user) {
        router.replace("/login");
        return;
      }

      if (!active) return;

      setTeacherId(data.user.id);

      const { data: profile } = await supabase
        .from("teacher_profiles")
        .select("full_name")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!active) return;

      setTeacherName(profile?.full_name || "Teacher");

      try {
        await Promise.all([
          loadPosts(data.user.id),
          loadCompletedInnovations(data.user.id),
        ]);

        const params = new URLSearchParams(window.location.search);
        const shareInnovationId = params.get("shareInnovation");

        if (shareInnovationId && active) {
          setShareInnovationMode(true);
          setCategory("Teaching Ideas");
          setSelectedInnovationId(shareInnovationId);
        }
      } catch (err) {
        console.error("Community loading error:", err);
        if (active) {
          setError(
            hi
              ? "कम्युनिटी पोस्ट लोड नहीं हो सकीं। कृपया दोबारा प्रयास करें।"
              : "Could not load community posts. Please try again."
          );
        }
      }

      if (active) setLoading(false);
    }

    initialize();

    return () => {
      active = false;
    };
  }, [router, hi]);

  function getInnovationPostContent(item: Innovation) {
    return [
      item.title,
      "",
      "Classroom Challenge",
      item.challenge,
      "",
      "Proposed Solution",
      item.solution,
      "",
      "Implementation Plan",
      item.implementation_plan || "Not provided",
      "",
      "Experiment Notes",
      item.experiment_notes || "Not provided",
      "",
      "Observed Outcome",
      item.outcome || "Not provided",
      "",
      "Next Steps",
      item.next_steps || "Not provided",
    ].join("\n");
  }

  async function createPost() {
    const personalMessage = content.trim();

    if (shareInnovationMode && !selectedInnovation) {
      setError(
        hi
          ? "कृपया साझा करने के लिए पूरा किया गया प्रोजेक्ट चुनें।"
          : "Please select a completed innovation to share."
      );
      return;
    }

    if (!shareInnovationMode && !personalMessage) return;

    if (shareInnovationMode && !selectedInnovation) return;

    setPosting(true);
    setError("");
    setMessage("");

    try {
      if (shareInnovationMode && selectedInnovation) {
        const item = selectedInnovation;
        const postContent =
          personalMessage ||
          (hi
            ? `मैंने अपना इनोवेशन साझा किया है: ${item.title}`
            : `Shared an innovation: ${item.title}`);

        let postId = item.community_post_id;

        if (postId) {
          const { data: updated, error: updateError } = await supabase
            .from("community_posts")
            .update({
              content: postContent,
              category: "Teaching Ideas",
            })
            .eq("id", postId)
            .eq("teacher_id", teacherId)
            .select("id")
            .maybeSingle();

          if (updateError) throw updateError;

          // The linked post no longer exists, so publish a new one.
          if (!updated) postId = null;
        }

        const createdNewPost = !postId;

        if (!postId) {
          const { data, error: insertError } = await supabase
            .from("community_posts")
            .insert({
              teacher_id: teacherId,
              content: postContent,
              category: "Teaching Ideas",
            })
            .select("id")
            .single();

          if (insertError) throw insertError;

          postId = data.id;

          const { error: linkError } = await supabase
            .from("teacher_innovations")
            .update({ community_post_id: postId })
            .eq("id", item.id)
            .eq("teacher_id", teacherId);

          if (linkError) throw linkError;
        }

        setInnovations((previous) =>
          previous.map((project) =>
            project.id === item.id
              ? { ...project, community_post_id: postId }
              : project
          )
        );

        setMessage(
          hi
            ? "आपका इनोवेशन शिक्षक समुदाय में साझा कर दिया गया है!"
            : !createdNewPost
              ? "Your innovation post has been updated!"
              : "Your innovation has been shared with the community!"
        );
      } else {
        const { error: insertError } = await supabase
          .from("community_posts")
          .insert({
            teacher_id: teacherId,
            content: personalMessage,
            category,
          });

        if (insertError) throw insertError;

        setMessage(
          hi ? "आपकी पोस्ट साझा कर दी गई!" : "Your post has been shared!"
        );
      }

      setContent("");
      setCategory(categories[0]);
      setSelectedInnovationId("");
      setShareInnovationMode(false);

      await Promise.all([
        loadPosts(teacherId),
        loadCompletedInnovations(teacherId),
      ]);
    } catch (err) {
      console.error("Publishing community post error:", err);
      setError(
        err instanceof Error
          ? err.message
          : hi
            ? "पोस्ट साझा नहीं हो सकी। कृपया दोबारा प्रयास करें।"
            : "Could not publish your post. Please try again."
      );
    } finally {
      setPosting(false);
    }
  }

  async function deletePost(post: CommunityPost) {
    if (post.teacher_id !== teacherId || deletingPostId) return;

    const confirmed = window.confirm(
      hi
        ? "क्या आप वाकई इस पोस्ट को हटाना चाहते हैं? आपका मूल इनोवेशन प्रोजेक्ट Innovation Lab में सुरक्षित रहेगा।"
        : "Are you sure you want to delete this post? Your original innovation project will remain safe in Innovation Lab."
    );

    if (!confirmed) return;

    setDeletingPostId(post.id);
    setError("");
    setMessage("");

    try {
      // Delete only the community post. The original innovation is preserved.
      const { data: deletedPost, error: deleteError } = await supabase
        .from("community_posts")
        .delete()
        .eq("id", post.id)
        .eq("teacher_id", teacherId)
        .select("id")
        .maybeSingle();

      if (deleteError) throw deleteError;

      if (!deletedPost) {
        throw new Error(
          hi
            ? "पोस्ट हटाई नहीं जा सकी। कृपया दोबारा प्रयास करें।"
            : "The post could not be deleted. Please try again."
        );
      }

      // Unlink the innovation so it can be shared again later. Matched by
      // post id, because a project with an unmarked step is not in the list.
      {
        const { error: unlinkError } = await supabase
          .from("teacher_innovations")
          .update({ community_post_id: null })
          .eq("community_post_id", post.id)
          .eq("teacher_id", teacherId);

        if (unlinkError) {
          console.error("Innovation unlinking error:", unlinkError);

          await Promise.all([
            loadPosts(teacherId),
            loadCompletedInnovations(teacherId),
          ]);

          setError(
            hi
              ? "पोस्ट हटा दी गई है, लेकिन प्रोजेक्ट का लिंक अपडेट नहीं हो सका। कृपया सहायता लें।"
              : "The post was deleted, but the project link could not be reset. Please contact support."
          );
          return;
        }
      }

      setPosts((previous) => previous.filter((item) => item.id !== post.id));
      setSharedInnovations((previous) =>
        previous.filter((item) => item.community_post_id !== post.id)
      );
      setInnovations((previous) =>
        previous.map((item) =>
          item.community_post_id === post.id
            ? { ...item, community_post_id: null }
            : item
        )
      );

      setExpandedPost(null);
      setExpandedInnovation(null);

      setMessage(
        hi
          ? "पोस्ट हटा दी गई है। आपका मूल इनोवेशन प्रोजेक्ट सुरक्षित है।"
          : "Post deleted. Your original innovation project is safe in Innovation Lab."
      );
    } catch (err) {
      console.error("Deleting community post error:", err);
      setError(
        err instanceof Error
          ? err.message
          : hi
            ? "पोस्ट हटाई नहीं जा सकी। कृपया दोबारा प्रयास करें।"
            : "Could not delete the post. Please try again."
      );
    } finally {
      setDeletingPostId(null);
    }
  }

  // Stops a double tap from sending the same like or comment twice.
  const pending = useRef(new Set<string>());

  async function once(key: string, action: () => Promise<void>) {
    if (pending.current.has(key)) return;
    pending.current.add(key);
    try {
      await action();
    } finally {
      pending.current.delete(key);
    }
  }

  async function toggleLike(post: CommunityPost) {
    const alreadyLiked = post.likes.includes(teacherId);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("community_likes")
        .delete()
        .eq("post_id", post.id)
        .eq("teacher_id", teacherId);

      if (error) {
        setError(hi ? "लाइक हटाया नहीं जा सका।" : "Could not remove like.");
        return;
      }
    } else {
      const { error } = await supabase
        .from("community_likes")
        .insert({
          post_id: post.id,
          teacher_id: teacherId,
        });

      if (error) {
        setError(hi ? "लाइक नहीं किया जा सका।" : "Could not like this post.");
        return;
      }
    }

    await loadPosts(teacherId);
  }

  async function addComment(postId: string) {
    const comment = commentDrafts[postId]?.trim();

    if (!comment) return;

    const { error } = await supabase
      .from("community_comments")
      .insert({
        post_id: postId,
        teacher_id: teacherId,
        content: comment,
      });

    if (error) {
      setError(hi ? "कमेंट साझा नहीं हो सका।" : "Could not add your comment.");
      return;
    }

    setCommentDrafts((previous) => ({
      ...previous,
      [postId]: "",
    }));

    await loadPosts(teacherId);
  }

  const visiblePosts =
    selectedCategory === "All"
      ? posts
      : posts.filter((post) => post.category === selectedCategory);

  function getLinkedInnovation(postId: string) {
    return sharedInnovations.find(
      (item) => item.community_post_id === postId
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F4FAFB] text-[#081849]">
        {hi ? "कम्युनिटी लोड हो रही है..." : "Loading community..."}
      </main>
    );
  }

  return (
    <DashboardShell
      language={language}
      title={hi ? "शिक्षक समुदाय" : "Teacher Community"}
      activePath="/teacher-community"
    >
      <PageBanner
        eyebrow={hi ? "शिक्षकों का साझा मंच" : "A SPACE FOR TEACHERS"}
        title={hi ? "शिक्षक समुदाय" : "Teacher Community"}
        text={
          hi
            ? "अपने अनुभव साझा करें, सवाल पूछें और दूसरे शिक्षकों से सीखें।"
            : "Share experiences, ask questions and learn from fellow teachers across India."
        }
      />

      <section className="mt-8 bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 md:p-6">
        <h2 className="text-lg font-bold text-[#081849] mb-1">
          {hi ? "समुदाय के साथ साझा करें" : "Share with the Community"}
        </h2>

        <p className="text-sm text-[#51607F] mb-4">
          {hi
            ? `नमस्ते ${teacherName}, आपके विचार और अनुभव महत्वपूर्ण हैं।`
            : `Hello ${teacherName}, your ideas and experiences matter.`}
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => {
              setShareInnovationMode(false);
              setSelectedInnovationId("");
              setError("");
              setMessage("");
            }}
            aria-pressed={!shareInnovationMode}
            className={`rounded-lg px-4 py-2 text-sm font-semibold border ${
              !shareInnovationMode
                ? "bg-[#262671] text-white border-[#262671]"
                : "bg-white text-[#51607F] border-[#D3E6EA]"
            }`}
          >
            {hi ? "सामान्य पोस्ट" : "Write a Post"}
          </button>

          <button
            type="button"
            onClick={() => {
              setShareInnovationMode(true);
              setCategory("Teaching Ideas");
              setError("");
              setMessage("");
            }}
            aria-pressed={shareInnovationMode}
            className={`rounded-lg px-4 py-2 text-sm font-semibold border ${
              shareInnovationMode
                ? "bg-[#262671] text-white border-[#262671]"
                : "bg-white text-[#51607F] border-[#D3E6EA]"
            }`}
          >
            {hi ? "इनोवेशन साझा करें" : "Share an Innovation"}
          </button>
        </div>

        {shareInnovationMode && (
          <div className="mb-4 rounded-xl border border-[#B9DCE3] bg-[#F7FBFC] p-4">
            <label
              htmlFor="completed-innovation"
              className="block text-sm font-semibold text-[#081849] mb-2"
            >
              {hi ? "पूरा किया गया इनोवेशन चुनें" : "Choose a completed innovation"}
            </label>

            {innovations.length === 0 ? (
              <p className="text-sm text-[#51607F]">
                {hi
                  ? "अभी कोई पूरा किया गया इनोवेशन उपलब्ध नहीं है। साझा करने से पहले अपने प्रोजेक्ट के तीनों चरण पूरे करें।"
                  : "You don't have any completed innovations yet. Complete all three project steps before sharing."}
              </p>
            ) : (
              <select
                id="completed-innovation"
                value={selectedInnovationId}
                onChange={(e) => setSelectedInnovationId(e.target.value)}
                className="w-full border border-[#D3E6EA] rounded-lg px-3 py-3 text-sm text-[#081849] bg-white"
              >
                <option value="">
                  {hi ? "एक प्रोजेक्ट चुनें..." : "Select a project..."}
                </option>
                {innovations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                    {item.community_post_id
                      ? hi
                        ? " (पहले साझा किया गया)"
                        : " (Already shared)"
                      : ""}
                  </option>
                ))}
              </select>
            )}

            {selectedInnovation && (
              <div className="mt-4 rounded-lg border border-[#D3E6EA] bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#0A7FA6] mb-1">
                  {hi ? "आपका इनोवेशन" : "Your Innovation"}
                </p>
                <h3 className="font-bold text-[#081849]">
                  {selectedInnovation.title}
                </h3>

                <p className="text-xs font-semibold text-[#081849] mt-3 mb-1">
                  {hi ? "कक्षा की चुनौती" : "Classroom Challenge"}
                </p>
                <p className="text-sm text-[#51607F] whitespace-pre-wrap">
                  {selectedInnovation.challenge}
                </p>

                <p className="text-xs font-semibold text-[#081849] mt-3 mb-1">
                  {hi ? "प्रस्तावित समाधान" : "Proposed Solution"}
                </p>
                <p className="text-sm text-[#51607F] whitespace-pre-wrap">
                  {selectedInnovation.solution}
                </p>

                <p className="text-xs text-[#0A7FA6] mt-3">
                  {hi ? "तीनों चरण पूरे हुए" : "All three steps completed"}
                </p>

                {selectedInnovation.community_post_id && (
                  <p className="text-xs text-[#0A7FA6] mt-2">
                    {hi
                      ? "यह प्रोजेक्ट पहले साझा किया जा चुका है। प्रकाशित करने से मौजूदा पोस्ट अपडेट होगी।"
                      : "This project has already been shared. Publishing will update its existing post."}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <label
          htmlFor="community-post-content"
          className="block text-sm font-semibold text-[#081849] mb-2"
        >
          {shareInnovationMode
            ? hi
              ? "अपना संदेश जोड़ें (वैकल्पिक)"
              : "Add a message (optional)"
            : hi
              ? "आप क्या साझा करना चाहते हैं?"
              : "What would you like to share?"}
        </label>

        <textarea
          id="community-post-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={
            shareInnovationMode
              ? hi
                ? "अपने इनोवेशन के बारे में समुदाय को कुछ बताएं..."
                : "Tell the community a little about your innovation..."
              : hi
                ? "अपना सवाल, विचार या कक्षा का अनुभव लिखें..."
                : "Share a question, teaching idea or classroom experience..."
          }
          rows={4}
          maxLength={3000}
          className="w-full border border-[#D3E6EA] rounded-lg p-4 text-sm text-[#081849] outline-none focus:border-[#5F3475] resize-y"
        />

        <div className="flex flex-wrap justify-between items-center gap-3 mt-3">
          {!shareInnovationMode ? (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="border border-[#D3E6EA] rounded-lg px-3 py-2 text-sm text-[#081849] bg-white"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {hi
                    ? item === "Teaching Ideas"
                      ? "शिक्षण के विचार"
                      : item === "Classroom Challenges"
                        ? "कक्षा की चुनौतियाँ"
                        : item === "Questions"
                          ? "प्रश्न"
                          : "सफलता की कहानियाँ"
                    : item}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-[#718096]">
              {hi ? "श्रेणी: शिक्षण के विचार" : "Category: Teaching Ideas"}
            </span>
          )}

          <button
            type="button"
            onClick={createPost}
            disabled={
              posting ||
              (shareInnovationMode
                ? !selectedInnovation
                : !content.trim())
            }
            className="px-5 py-2.5 rounded-lg bg-[#213885] text-white text-sm font-semibold hover:bg-[#081849] disabled:opacity-50"
          >
            {posting
              ? hi
                ? "साझा हो रहा है..."
                : "Publishing..."
              : shareInnovationMode
                ? hi
                  ? "इनोवेशन साझा करें"
                  : "Share Innovation"
                : hi
                  ? "पोस्ट साझा करें"
                  : "Share Post"}
          </button>
        </div>

        <p className="text-xs text-[#8793A8] mt-2 text-right">
          {content.length}/3000
        </p>

        {message && (
          <p role="status" className="text-sm text-[#0A7FA6] mt-3">
            {message}
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600 mt-3">
            {error}
          </p>
        )}
      </section>

      <section className="mt-9">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#081849]">
              {hi ? "कम्युनिटी फीड" : "Community Feed"}
            </h2>
            <p className="text-sm text-[#51607F] mt-1">
              {hi
                ? "दूसरे शिक्षकों के विचार और अनुभव जानें।"
                : "Explore ideas and experiences shared by teachers."}
            </p>
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-[#D3E6EA] rounded-lg px-3 py-2 text-sm bg-white text-[#081849]"
          >
            <option value="All">{hi ? "सभी पोस्ट" : "All Posts"}</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {hi
                  ? item === "Teaching Ideas"
                    ? "शिक्षण के विचार"
                    : item === "Classroom Challenges"
                      ? "कक्षा की चुनौतियाँ"
                      : item === "Questions"
                        ? "प्रश्न"
                        : "सफलता की कहानियाँ"
                  : item}
              </option>
            ))}
          </select>
        </div>

        {visiblePosts.length === 0 ? (
          <div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8 text-center">
            <h3 className="font-bold text-[#081849] mb-2">
              {hi ? "अभी कोई पोस्ट नहीं है।" : "No posts yet."}
            </h3>
            <p className="text-sm text-[#51607F]">
              {hi
                ? "समुदाय में पहली पोस्ट साझा करें!"
                : "Be the first to share something with the community!"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visiblePosts.map((post) => {
              const liked = post.likes.includes(teacherId);
              const innovation = getLinkedInnovation(post.id);
              const isOwnPost = post.teacher_id === teacherId;
              const isDeleting = deletingPostId === post.id;

              return (
                <article
                  key={post.id}
                  className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 md:p-6"
                >
                  <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                    <div>
                      <p className="font-semibold text-[#081849]">
                        {isOwnPost
                          ? teacherName
                          : hi
                            ? "शिक्षक"
                            : "Teacher"}
                      </p>
                      <p className="text-xs text-[#8793A8] mt-1">
                        {new Date(post.created_at).toLocaleString(
                          hi ? "hi-IN" : "en-IN",
                          { dateStyle: "medium", timeStyle: "short" }
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#5F3475] bg-[#F5F0F8] rounded-full px-3 py-1.5">
                        {hi
                          ? post.category === "Teaching Ideas"
                            ? "शिक्षण के विचार"
                            : post.category === "Classroom Challenges"
                              ? "कक्षा की चुनौतियाँ"
                              : post.category === "Questions"
                                ? "प्रश्न"
                                : "सफलता की कहानियाँ"
                          : post.category}
                      </span>

                      {isOwnPost && (
                        <button
                          type="button"
                          onClick={() => deletePost(post)}
                          disabled={isDeleting || deletingPostId !== null}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          aria-label={hi ? "पोस्ट हटाएं" : "Delete post"}
                          title={hi ? "पोस्ट हटाएं" : "Delete post"}
                        >
                          {isDeleting ? (
                            hi ? "हटाया जा रहा है..." : "Deleting..."
                          ) : (
                            <>
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-4 w-4"
                                aria-hidden="true"
                              >
                                <path d="M3 6h18" />
                                <path d="M8 6V4h8v2" />
                                <path d="m19 6-1 14H6L5 6" />
                                <path d="M10 11v5M14 11v5" />
                              </svg>
                              {hi ? "हटाएं" : "Delete"}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {post.content && (
                    <p className="text-sm text-[#081849] leading-7 whitespace-pre-wrap break-words mb-4">
                      {post.content}
                    </p>
                  )}

                  {innovation && (
                    <div className="rounded-xl border border-[#B9DCE3] bg-[#F7FBFC] overflow-hidden">
                      <div className="h-1.5 bg-gradient-to-r from-[#262671] to-[#0A7FA6]" />
                      <div className="p-4 md:p-5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#0A7FA6] mb-2">
                          {hi ? "साझा किया गया इनोवेशन" : "Shared Innovation"}
                        </p>

                        <h3 className="text-lg font-bold text-[#081849]">
                          {innovation.title}
                        </h3>

                        <p className="text-xs font-semibold text-[#081849] mt-4 mb-1">
                          {hi ? "कक्षा की चुनौती" : "Classroom Challenge"}
                        </p>
                        <p className="text-sm text-[#51607F] whitespace-pre-wrap">
                          {innovation.challenge}
                        </p>

                        <p className="text-xs font-semibold text-[#081849] mt-3 mb-1">
                          {hi ? "प्रस्तावित समाधान" : "Proposed Solution"}
                        </p>
                        <p className="text-sm text-[#51607F] whitespace-pre-wrap">
                          {innovation.solution}
                        </p>

                        <p className="text-xs text-[#0A7FA6] mt-3">
                          {hi
                            ? "प्रोजेक्ट के तीनों चरण पूरे"
                            : "All three project steps completed"}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedInnovation(
                              expandedInnovation === post.id ? null : post.id
                            )
                          }
                          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#262671] hover:bg-[#181850] text-white px-4 py-2.5 text-sm font-semibold"
                        >
                          {expandedInnovation === post.id
                            ? hi
                              ? "कम विवरण देखें"
                              : "Show Less"
                            : hi
                              ? "पूरा इनोवेशन देखें"
                              : "View Innovation"}
                          <span aria-hidden="true">
                            {expandedInnovation === post.id ? "↑" : "↓"}
                          </span>
                        </button>

                        {expandedInnovation === post.id && (
                          <div className="mt-4 pt-4 border-t border-[#D3E6EA] space-y-4">
                            {[
                              {
                                label: hi
                                  ? "कार्यान्वयन योजना"
                                  : "Implementation Plan",
                                value: innovation.implementation_plan,
                              },
                              {
                                label: hi
                                  ? "प्रयोग के नोट्स"
                                  : "Experiment Notes",
                                value: innovation.experiment_notes,
                              },
                              {
                                label: hi
                                  ? "परिणाम और सीख"
                                  : "Outcome and Learning",
                                value: innovation.outcome,
                              },
                              {
                                label: hi ? "अगले कदम" : "Next Steps",
                                value: innovation.next_steps,
                              },
                            ].map((section) => (
                              <div key={section.label}>
                                <p className="text-xs font-semibold text-[#081849] mb-1">
                                  {section.label}
                                </p>
                                <p className="text-sm text-[#51607F] whitespace-pre-wrap">
                                  {section.value?.trim() ||
                                    (hi ? "उपलब्ध नहीं" : "Not provided")}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-5 mt-5 pt-4 border-t border-[#E6EFF1]">
                    <button
                      type="button"
                      onClick={() => once(`like:${post.id}`, () => toggleLike(post))}
                      className={`text-sm font-semibold ${
                        liked ? "text-[#893172]" : "text-[#51607F]"
                      }`}
                    >
                      {liked ? "♥" : "♡"} {post.likes.length}{" "}
                      {hi ? "पसंद" : "Likes"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPost(
                          expandedPost === post.id ? null : post.id
                        )
                      }
                      className="text-sm font-semibold text-[#51607F]"
                    >
                      {hi ? "कमेंट" : "Comments"} ({post.comments.length})
                    </button>
                  </div>

                  {expandedPost === post.id && (
                    <div className="mt-4 pt-4 border-t border-[#E6EFF1]">
                      <div className="space-y-3 mb-4">
                        {post.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="bg-[#F4FAFB] rounded-lg p-3"
                          >
                            <p className="text-xs font-semibold text-[#51607F] mb-1">
                              {comment.teacher_id === teacherId
                                ? teacherName
                                : hi
                                  ? "शिक्षक"
                                  : "Teacher"}
                            </p>
                            <p className="text-sm text-[#081849] whitespace-pre-wrap">
                              {comment.content}
                            </p>
                          </div>
                        ))}

                        {post.comments.length === 0 && (
                          <p className="text-sm text-[#8793A8]">
                            {hi
                              ? "अभी कोई कमेंट नहीं है।"
                              : "No comments yet."}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          value={commentDrafts[post.id] || ""}
                          onChange={(e) =>
                            setCommentDrafts((previous) => ({
                              ...previous,
                              [post.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            // Enter also confirms Hindi keyboard suggestions.
                            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                              once(`comment:${post.id}`, () => addComment(post.id));
                            }
                          }}
                          placeholder={
                            hi ? "अपना कमेंट लिखें..." : "Write a comment..."
                          }
                          maxLength={1000}
                          className="flex-1 min-w-0 border border-[#D3E6EA] rounded-lg px-3 py-2 text-sm outline-none focus:border-[#5F3475]"
                        />
                        <button
                          type="button"
                          onClick={() => once(`comment:${post.id}`, () => addComment(post.id))}
                          disabled={!(commentDrafts[post.id] || "").trim()}
                          className="px-4 py-2 bg-[#5F3475] text-white rounded-lg text-sm font-semibold disabled:opacity-50"
                        >
                          {hi ? "भेजें" : "Comment"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
