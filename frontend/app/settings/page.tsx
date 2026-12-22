"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import ChangePassword from "../../components/ChangePassword";
import DashboardShell from "../../components/DashboardShell";
import { supabase } from "../../lib/supabase";
import {
  setLanguage,
  setTheme,
  useLanguage,
  useTheme,
  type Language,
  type Theme,
} from "../../lib/preferences";

function Choice<T extends string>({
  title,
  description,
  value,
  options,
  onChange,
}: {
  title: string;
  description: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5">
      <legend className="sr-only">{title}</legend>

      <div>
        <p className="font-semibold text-[#081849]">{title}</p>
        <p className="text-sm text-[#51607F]">{description}</p>
      </div>

      <div className="flex shrink-0 gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`min-w-24 rounded-lg border px-4 py-2 text-sm font-semibold ${
              value === option.value
                ? "bg-[#262671] border-[#262671] text-white"
                : "bg-white border-[#B9DCE3] text-[#51607F] hover:bg-[#F0F7F9]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const language = useLanguage();
  const theme = useTheme();
  const hi = language === "hi";

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login");
    });
  }, [router]);

  return (
    <DashboardShell
      language={language}
      title={hi ? "सेटिंग्स" : "Settings"}
      activePath="/settings"
    >
      <section className="max-w-3xl bg-white border border-[#D3E6EA] rounded-xl divide-y divide-[#D3E6EA]">
        <Choice<Language>
          title={hi ? "भाषा" : "Language"}
          description={
            hi ? "पूरे ऐप की भाषा चुनें।" : "Choose the language for the whole app."
          }
          value={language}
          options={[
            { value: "en", label: "English" },
            { value: "hi", label: "हिन्दी" },
          ]}
          onChange={setLanguage}
        />

        <Choice<Theme>
          title={hi ? "थीम" : "Theme"}
          description={
            hi ? "लाइट या डार्क रूप चुनें।" : "Choose a light or dark appearance."
          }
          value={theme}
          options={[
            { value: "light", label: hi ? "लाइट" : "Light" },
            { value: "dark", label: hi ? "डार्क" : "Dark" },
          ]}
          onChange={setTheme}
        />
      </section>

      <p className="mt-3 text-xs text-[#51607F]">
        {hi
          ? "भाषा और थीम इस डिवाइस पर सहेजी जाती हैं।"
          : "Language and theme are saved on this device."}
      </p>

      <h2 className="mt-8 mb-3 text-lg font-bold text-[#081849]">
        {hi ? "खाता" : "Account"}
      </h2>

      <section className="max-w-3xl bg-white border border-[#D3E6EA] rounded-xl divide-y divide-[#D3E6EA]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5">
          <div>
            <h3 className="font-semibold text-[#081849]">
              {hi ? "प्रोफ़ाइल" : "Profile"}
            </h3>
            <p className="text-sm text-[#51607F]">
              {hi
                ? "अपना नाम, कक्षाएँ, विषय और रुचियाँ बदलें।"
                : "Update your name, classes, subjects and interests."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/profile-setup?edit=1")}
            className="shrink-0 border border-[#B9DCE3] bg-white text-[#262671] hover:bg-[#F0F7F9] rounded-lg px-4 py-2 text-sm font-semibold"
          >
            {hi ? "प्रोफ़ाइल संपादित करें" : "Edit profile"}
          </button>
        </div>

        <ChangePassword hi={hi} />
      </section>
    </DashboardShell>
  );
}
