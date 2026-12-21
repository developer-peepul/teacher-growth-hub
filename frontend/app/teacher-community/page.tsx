
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";

type Comment = {
  id: string;
  teacher_id: string;
  content: string;
  created_at: string;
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

  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [teacherId, setTeacherId] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const hi = language === "hi";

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
        await loadPosts(data.user.id);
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

  async function createPost() {
    if (!content.trim()) return;

    setPosting(true);
    setError("");
    setMessage("");

    const { error: insertError } = await supabase
      .from("community_posts")
      .insert({
        teacher_id: teacherId,
        content: content.trim(),
        category,
      });

    if (insertError) {
      console.error(insertError);
      setError(hi ? "पोस्ट साझा नहीं हो सकी।" : "Could not publish your post.");
    } else {
      setContent("");
      setCategory(categories[0]);
      setMessage(hi ? "आपकी पोस्ट साझा कर दी गई!" : "Your post has been shared!");

      try {
        await loadPosts(teacherId);
      } catch (err) {
        console.error(err);
      }
    }

    setPosting(false);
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

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={
            hi
              ? "अपना सवाल, विचार या कक्षा का अनुभव लिखें..."
              : "Share a question, teaching idea or classroom experience..."
          }
          rows={4}
          maxLength={3000}
          className="w-full border border-[#D3E6EA] rounded-lg p-4 text-sm text-[#081849] outline-none focus:border-[#5F3475] resize-y"
        />

        <div className="flex flex-wrap justify-between items-center gap-3 mt-3">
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

          <button
            onClick={createPost}
            disabled={!content.trim() || posting}
            className="px-5 py-2.5 rounded-lg bg-[#213885] text-white text-sm font-semibold hover:bg-[#081849] disabled:opacity-50"
          >
            {posting
              ? hi ? "साझा हो रहा है..." : "Publishing..."
              : hi ? "पोस्ट साझा करें" : "Share Post"}
          </button>
        </div>

        <p className="text-xs text-[#8793A8] mt-2 text-right">
          {content.length}/3000
        </p>

        {message && (
          <p className="text-sm text-[#0A7FA6] mt-3">{message}</p>
        )}
        {error && (
          <p className="text-sm text-red-600 mt-3">{error}</p>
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

              return (
                <article
                  key={post.id}
                  className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-5 md:p-6"
                >
                  <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                    <div>
                      <p className="font-semibold text-[#081849]">
                        {post.teacher_id === teacherId
                          ? teacherName
                          : hi ? "शिक्षक" : "Teacher"}
                      </p>
                      <p className="text-xs text-[#8793A8] mt-1">
                        {new Date(post.created_at).toLocaleString(
                          hi ? "hi-IN" : "en-IN",
                          { dateStyle: "medium", timeStyle: "short" }
                        )}
                      </p>
                    </div>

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
                  </div>

                  <p className="text-sm text-[#081849] leading-7 whitespace-pre-wrap break-words">
                    {post.content}
                  </p>

                  <div className="flex flex-wrap items-center gap-5 mt-5 pt-4 border-t border-[#E6EFF1]">
                    <button
                      onClick={() => toggleLike(post)}
                      className={`text-sm font-semibold ${
                        liked ? "text-[#893172]" : "text-[#51607F]"
                      }`}
                    >
                      {liked ? "♥" : "♡"} {post.likes.length}{" "}
                      {hi ? "पसंद" : "Likes"}
                    </button>

                    <button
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
                                : hi ? "शिक्षक" : "Teacher"}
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
                            if (e.key === "Enter") addComment(post.id);
                          }}
                          placeholder={
                            hi ? "अपना कमेंट लिखें..." : "Write a comment..."
                          }
                          maxLength={1000}
                          className="flex-1 min-w-0 border border-[#D3E6EA] rounded-lg px-3 py-2 text-sm outline-none focus:border-[#5F3475]"
                        />
                        <button
                          onClick={() => addComment(post.id)}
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
