"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

export default function ChangePassword({ hi }: { hi: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  function clearFields() {
    setCurrent("");
    setNext("");
    setRepeat("");
  }

  // Next.js can keep this page in memory; never keep passwords with it.
  useEffect(
    () => () => {
      clearFields();
      setNotice(null);
    },
    []
  );

  const fail = (en: string, hin: string) =>
    setNotice({ ok: false, text: hi ? hin : en });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setNotice(null);

    if (next.length < 6) {
      return fail(
        "The new password must be at least 6 characters.",
        "नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"
      );
    }
    if (next !== repeat) {
      return fail("The new passwords do not match.", "नए पासवर्ड मेल नहीं खाते।");
    }
    if (next === current) {
      return fail(
        "Choose a password different from your current one.",
        "मौजूदा पासवर्ड से अलग पासवर्ड चुनें।"
      );
    }

    setSaving(true);

    try {
      const { data } = await supabase.auth.getSession();
      const email = data.session?.user.email;

      if (!email) {
        return fail("Please log in again.", "कृपया दोबारा लॉगिन करें।");
      }

      // Confirm it is really the account owner before changing anything.
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: current,
      });

      if (signInError) {
        return signInError.code === "invalid_credentials"
          ? fail("Your current password is not correct.", "मौजूदा पासवर्ड सही नहीं है।")
          : fail(
              "Could not check your password. Please try again.",
              "पासवर्ड जाँचा नहीं जा सका। कृपया दोबारा प्रयास करें।"
            );
      }

      const { error } = await supabase.auth.updateUser({ password: next });

      if (error) {
        console.error("Password change error:", error.message);
        return fail(
          `Could not change your password: ${error.message}`,
          "पासवर्ड बदला नहीं जा सका। कृपया दोबारा प्रयास करें।"
        );
      }

      clearFields();
      setNotice({
        ok: true,
        text: hi ? "आपका पासवर्ड बदल दिया गया है।" : "Your password has been changed.",
      });
    } catch (error) {
      console.error("Password change error:", error);
      fail(
        "Could not change your password. Please try again.",
        "पासवर्ड बदला नहीं जा सका। कृपया दोबारा प्रयास करें।"
      );
    } finally {
      setSaving(false);
    }
  }

  const fields = [
    {
      id: "current-password",
      label: hi ? "मौजूदा पासवर्ड" : "Current password",
      value: current,
      onChange: setCurrent,
      autoComplete: "current-password",
    },
    {
      id: "new-password",
      label: hi ? "नया पासवर्ड" : "New password",
      value: next,
      onChange: setNext,
      autoComplete: "new-password",
    },
    {
      id: "repeat-password",
      label: hi ? "नया पासवर्ड दोबारा लिखें" : "Repeat new password",
      value: repeat,
      onChange: setRepeat,
      autoComplete: "new-password",
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="p-5 space-y-3">
      <div>
        <h3 className="font-semibold text-[#081849]">
          {hi ? "पासवर्ड बदलें" : "Change password"}
        </h3>
        <p className="text-sm text-[#51607F]">
          {hi ? "कम से कम 6 अक्षर।" : "At least 6 characters."}
        </p>
      </div>

      {fields.map((field) => (
        <div key={field.id} className="max-w-sm">
          <label
            htmlFor={field.id}
            className="block text-sm font-medium text-[#081849] mb-1"
          >
            {field.label}
          </label>
          <input
            id={field.id}
            type="password"
            required
            autoComplete={field.autoComplete}
            value={field.value}
            onChange={(e) => {
              field.onChange(e.target.value);
              setNotice(null);
            }}
            className="w-full border border-[#D3E6EA] rounded-lg px-3 py-2.5 bg-white text-sm text-[#081849] outline-none focus:border-[#262671]"
          />
        </div>
      ))}

      {notice && (
        <p
          role={notice.ok ? "status" : "alert"}
          className={`text-sm ${notice.ok ? "text-green-700" : "text-red-600"}`}
        >
          {notice.text}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="bg-[#262671] hover:bg-[#181850] disabled:opacity-60 text-white rounded-lg px-4 py-2.5 text-sm font-semibold"
      >
        {saving
          ? hi ? "बदला जा रहा है..." : "Changing..."
          : hi ? "पासवर्ड बदलें" : "Change password"}
      </button>
    </form>
  );
}
