// FILE: frontend/app/login/page.tsx

"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

type Mode = "login" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [language, setLanguage] = useState<"en" | "hi">("en");

  useEffect(() => {
    if (localStorage.getItem("language") === "hi") setLanguage("hi");
  }, []);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const hi = language === "hi";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (mode === "signup") {
      if (!name.trim()) {
        setMessage(hi ? "अपना नाम दर्ज करें।" : "Please enter your name.");
        return;
      }

      if (password !== confirmPassword) {
        setMessage(hi ? "दोनों पासवर्ड मेल नहीं खाते।" : "Passwords do not match.");
        return;
      }

      if (password.length < 6) {
        setMessage(
          hi
            ? "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"
            : "Password must be at least 6 characters."
        );
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage(
            hi
              ? "आपका खाता बन गया है। डैशबोर्ड खुल रहा है..."
              : "Your account has been created. Opening your dashboard..."
          );
          window.location.href = "/";
        } else {
          setMessage(
            hi
              ? "पंजीकरण सफल! अपना ईमेल खोलें और सत्यापन लिंक पर क्लिक करें। फिर लॉगिन करें।"
              : "Registration successful! Check your email and click the verification link. Then log in."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        window.location.href = "/";
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : hi
            ? "कुछ गलत हुआ। कृपया दोबारा प्रयास करें।"
            : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-[#E4DFE8] rounded-xl p-3.5 bg-white text-[#081849] placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#213885]";

  return (
    <main className="font-sans min-h-screen grid lg:grid-cols-2 bg-[#F7F5FA] text-[#081849]">
      {/* Brand panel, shown on larger screens */}
      <section className="hidden lg:flex flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-[#213885] via-[#5F3475] to-[#893172] text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full border border-white/15" />
        <div className="absolute -left-20 -bottom-28 w-80 h-80 rounded-full bg-white/5" />

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center text-base font-bold">
            TG
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#081849]">
              {hi ? "शिक्षक विकास हब" : "Teacher Growth Hub"}
            </h1>
            <p className="text-xs text-[#5B5876]">
              {hi ? "सीखें • लागू करें • आगे बढ़ें" : "Learn • Apply • Grow"}
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight text-white mb-4">
            {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
          </h2>
          <p className="text-white/85 leading-relaxed mb-8">
            {hi
              ? "सीखें, कक्षा में लागू करें और एक शिक्षक के रूप में आगे बढ़ें।"
              : "Learn new ideas, apply them in your classroom and grow as a teacher."}
          </p>

          <ul className="space-y-3 text-sm text-white/90">
            {(hi
              ? ["व्यावहारिक शिक्षण पाठ्यक्रम", "अपनी प्रगति पर नज़र रखें", "अपने कक्षा अनुभव सहेजें"]
              : ["Practical courses for teachers", "Track your learning progress", "Record your classroom reflections"]
            ).map((point) => (
              <li key={point} className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center text-xs">✓</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/70">© Teacher Growth Hub</p>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-md bg-white border border-[#E4DFE8] rounded-2xl shadow-sm p-7 md:p-9">
        {/* Brand and language */}
        <div className="flex justify-between items-center mb-8">

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center text-base font-bold">
              TG
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#081849]">
                {hi ? "शिक्षक विकास हब" : "Teacher Growth Hub"}
              </h1>
              <p className="text-xs text-[#5B5876]">
                {hi ? "सीखें • लागू करें • आगे बढ़ें" : "Learn • Apply • Grow"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
        const next = hi ? "en" : "hi";
        localStorage.setItem("language", next);
        setLanguage(next);
      }}
            className="text-sm border border-[#D5CDE0] rounded-lg px-3 py-2 text-[#081849] bg-[#ECDFD2] hover:bg-[#E4D3C4]"
          >
            {hi ? "English" : "हिन्दी"}
          </button>
        </div>

        {/* Heading */}
        <div className="mb-7">
          <h2 className="text-2xl font-bold text-[#081849] mb-2">
            {mode === "login"
              ? hi ? "वापसी पर स्वागत है" : "Welcome Back"
              : hi ? "अपना खाता बनाएँ" : "Create Your Account"}
          </h2>

          <p className="text-sm text-[#5B5876]">
            {mode === "login"
              ? hi
                ? "अपने शिक्षक खाते में लॉगिन करें।"
                : "Sign in to your teacher account."
              : hi
                ? "शिक्षक विकास हब से जुड़ें।"
                : "Join Teacher Growth Hub."}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">

          {mode === "signup" && (
            <div>
              <label className="block text-sm font-semibold text-[#081849] mb-2">
                {hi ? "पूरा नाम" : "Full Name"}
              </label>

              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                placeholder={hi ? "अपना नाम लिखें" : "Enter your name"}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#081849] mb-2">
              {hi ? "ईमेल पता" : "Email Address"}
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="teacher@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#081849] mb-2">
              {hi ? "पासवर्ड" : "Password"}
            </label>

            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder={hi ? "कम से कम 6 अक्षर" : "At least 6 characters"}
            />
          </div>

          {mode === "signup" && (
            <div>
              <label className="block text-sm font-semibold text-[#081849] mb-2">
                {hi ? "पासवर्ड की पुष्टि करें" : "Confirm Password"}
              </label>

              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
                placeholder={hi ? "पासवर्ड दोबारा लिखें" : "Confirm your password"}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#893172] border border-[#893172] text-white hover:bg-[#5F3475] rounded-lg p-3.5 text-sm font-medium disabled:opacity-50 transition"
          >
            {loading
              ? hi
                ? "कृपया प्रतीक्षा करें..."
                : "Please wait..."
              : mode === "login"
                ? hi ? "लॉगिन करें" : "Login"
                : hi ? "खाता बनाएँ" : "Create Account"}
          </button>
        </form>

        {/* Message */}
        {message && (
          <div className="mt-5 p-4 rounded-xl bg-[#ECDFD2] border border-[#893172] text-[#5B5876] text-sm break-words">
            {message}
          </div>
        )}

        {/* Switch mode */}
        <div className="mt-7 text-center text-sm text-[#5B5876]">
          {mode === "login" ? (
            <>
              {hi ? "नए शिक्षक हैं?" : "New teacher?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setMessage("");
                }}
                className="font-bold text-[#081849] underline decoration-[#893172] decoration-2 underline-offset-4"
              >
                {hi ? "पंजीकरण करें" : "Register"}
              </button>
            </>
          ) : (
            <>
              {hi ? "पहले से खाता है?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMessage("");
                }}
                className="font-bold text-[#081849] underline decoration-[#893172] decoration-2 underline-offset-4"
              >
                {hi ? "लॉगिन करें" : "Login"}
              </button>
            </>
          )}
        </div>
        </div>
      </section>
    </main>
  );
}