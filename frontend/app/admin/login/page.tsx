"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "../../../lib/supabase";
import { API_URL } from "../../../lib/api";
import { useLanguage } from "../../../lib/preferences";

export default function AdminLoginPage() {
  const router = useRouter();
  const hi = useLanguage() === "hi";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) {
        setError(hi ? "ईमेल या पासवर्ड गलत है।" : loginError.message);
        return;
      }
      // The backend decides who is an administrator.
      const response = await fetch(`${API_URL}/admin/homework`, {
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      if (!response.ok) {
        await supabase.auth.signOut();
        setError(
          response.status === 403
            ? hi ? "यह एडमिन खाता नहीं है।" : "This is not an admin account."
            : hi ? "सर्वर से जुड़ नहीं सके। थोड़ी देर बाद प्रयास करें।" : "The server could not be reached. Try again in a minute."
        );
        return;
      }
      router.replace("/admin");
    } catch {
      setError(hi ? "सर्वर से जुड़ नहीं सके। थोड़ी देर बाद प्रयास करें।" : "The server could not be reached. Try again in a minute.");
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 w-full p-3 rounded-lg border border-[#D3E6EA] bg-white text-sm font-normal";

  return (
    <main className="font-sans min-h-screen bg-[#F4FAFB] text-[#081849] flex items-center justify-center p-5">
      <form onSubmit={login} className="w-full max-w-sm bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8">
        <Image src="/peepul-logo.png" alt="Peepul" width={418} height={122} priority className="h-10 w-auto mb-5" />
        <h1 className="text-xl font-bold mb-5">{hi ? "एडमिन लॉगिन" : "Admin login"}</h1>
        <label className="block text-sm font-semibold mb-4">
          {hi ? "ईमेल" : "Email"}
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </label>
        <label className="block text-sm font-semibold mb-4">
          {hi ? "पासवर्ड" : "Password"}
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </label>
        {error && <p role="alert" className="text-sm text-red-600 mb-3">{error}</p>}
        <button disabled={busy} className="w-full py-2.5 rounded-lg bg-[#262671] text-white text-sm font-semibold disabled:opacity-50">
          {busy ? (hi ? "लॉगिन हो रहा है..." : "Signing in...") : hi ? "लॉगिन करें" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
