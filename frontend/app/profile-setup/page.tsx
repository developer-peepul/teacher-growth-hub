// FILE: frontend/app/profile-setup/page.tsx


"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const indianStates = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const unionTerritories = [
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

const hindiLocations: Record<string, string> = {
  "Andhra Pradesh": "आंध्र प्रदेश",
  "Arunachal Pradesh": "अरुणाचल प्रदेश",
  "Assam": "असम",
  "Bihar": "बिहार",
  "Chhattisgarh": "छत्तीसगढ़",
  "Goa": "गोवा",
  "Gujarat": "गुजरात",
  "Haryana": "हरियाणा",
  "Himachal Pradesh": "हिमाचल प्रदेश",
  "Jharkhand": "झारखंड",
  "Karnataka": "कर्नाटक",
  "Kerala": "केरल",
  "Madhya Pradesh": "मध्य प्रदेश",
  "Maharashtra": "महाराष्ट्र",
  "Manipur": "मणिपुर",
  "Meghalaya": "मेघालय",
  "Mizoram": "मिज़ोरम",
  "Nagaland": "नागालैंड",
  "Odisha": "ओडिशा",
  "Punjab": "पंजाब",
  "Rajasthan": "राजस्थान",
  "Sikkim": "सिक्किम",
  "Tamil Nadu": "तमिलनाडु",
  "Telangana": "तेलंगाना",
  "Tripura": "त्रिपुरा",
  "Uttar Pradesh": "उत्तर प्रदेश",
  "Uttarakhand": "उत्तराखंड",
  "West Bengal": "पश्चिम बंगाल",
  "Andaman and Nicobar Islands": "अंडमान और निकोबार द्वीपसमूह",
  "Chandigarh": "चंडीगढ़",
  "Dadra and Nagar Haveli and Daman and Diu": "दादरा और नगर हवेली तथा दमन और दीव",
  "Delhi": "दिल्ली",
  "Jammu and Kashmir": "जम्मू और कश्मीर",
  "Ladakh": "लद्दाख",
  "Lakshadweep": "लक्षद्वीप",
  "Puducherry": "पुदुचेरी",
};

const interests = [
  "Activity-based learning",
  "Creative teaching methods",
  "AI and digital tools",
  "Experiential learning",
  "Classroom management",
  "Inclusive education",
  "Assessment and evaluation",
  "Subject knowledge improvement",
];

const challenges = [
  "Keeping students engaged",
  "Different student learning levels",
  "Explaining difficult concepts",
  "Managing large classrooms",
  "Limited teaching resources",
  "Assessing student understanding",
];

const classes = [
  "Pre-primary",
  "Class 1–2",
  "Class 3–5",
  "Class 6–8",
  "Class 9–10",
  "Class 11–12",
];

const subjects = [
  "Mathematics",
  "Science",
  "English",
  "Hindi",
  "Social Science",
  "Environmental Studies",
  "Computer Science",
  "Other",
];

const translations: Record<string, string> = {
  "Activity-based learning": "गतिविधि-आधारित शिक्षण",
  "Creative teaching methods": "रचनात्मक शिक्षण विधियाँ",
  "AI and digital tools": "एआई और डिजिटल उपकरण",
  "Experiential learning": "अनुभवात्मक शिक्षण",
  "Classroom management": "कक्षा प्रबंधन",
  "Inclusive education": "समावेशी शिक्षा",
  "Assessment and evaluation": "आकलन और मूल्यांकन",
  "Subject knowledge improvement": "विषय ज्ञान में सुधार",

  "Keeping students engaged": "विद्यार्थियों की रुचि बनाए रखना",
  "Different student learning levels": "विद्यार्थियों के सीखने के अलग-अलग स्तर",
  "Explaining difficult concepts": "कठिन अवधारणाओं को समझाना",
  "Managing large classrooms": "बड़ी कक्षाओं का प्रबंधन",
  "Limited teaching resources": "शिक्षण संसाधनों की कमी",
  "Assessing student understanding": "विद्यार्थियों की समझ का आकलन",

  "Pre-primary": "पूर्व-प्राथमिक",
  "Class 1–2": "कक्षा 1–2",
  "Class 3–5": "कक्षा 3–5",
  "Class 6–8": "कक्षा 6–8",
  "Class 9–10": "कक्षा 9–10",
  "Class 11–12": "कक्षा 11–12",

  "Mathematics": "गणित",
  "Science": "विज्ञान",
  "English": "अंग्रेज़ी",
  "Hindi": "हिंदी",
  "Social Science": "सामाजिक विज्ञान",
  "Environmental Studies": "पर्यावरण अध्ययन",
  "Computer Science": "कंप्यूटर विज्ञान",
  "Other": "अन्य",
};

export default function ProfileSetup() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [fullName, setFullName] = useState("");
  const [stateName, setStateName] = useState("");
  const [schoolType, setSchoolType] = useState("Government");
  const [experience, setExperience] = useState("0–2 years");

  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedChallenges, setSelectedChallenges] = useState<string[]>([]);

  const [language, setLanguage] = useState<"en" | "hi">("en");

  useEffect(() => {
    if (localStorage.getItem("language") === "hi") setLanguage("hi");
  }, []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const hi = language === "hi";

  const allLocations = [...indianStates, ...unionTerritories];

  function translate(value: string) {
    return hi ? translations[value] || value : value;
  }

  useEffect(() => {
    async function loadProfile() {
      const { data: authData, error: authError } =
        await supabase.auth.getSession();

      if (authError || !authData.session) {
        router.replace("/login");
        return;
      }

      const user = authData.session.user;
      setUserId(user.id);

      const { data: profile, error } = await supabase
        .from("teacher_profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) {
        console.error("Profile loading error:", error.message);
      }

      if (profile?.profile_completed) {
        router.replace("/");
        return;
      }

      setFullName(
        profile?.full_name ||
        user.user_metadata?.full_name ||
        ""
      );

      if (profile) {
        setStateName(profile.state || "");
        setSchoolType(profile.school_type || "Government");
        setExperience(profile.teaching_experience || "0–2 years");
        setSelectedClasses(profile.classes_taught || []);
        setSelectedSubjects(profile.subjects_taught || []);
        setSelectedInterests(profile.interests || []);
        setSelectedChallenges(profile.classroom_challenges || []);
      }

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  function toggleSelection(
    value: string,
    selected: string[],
    setSelected: (items: string[]) => void,
    limit?: number
  ) {
    if (selected.includes(value)) {
      setSelected(selected.filter((item) => item !== value));
      return;
    }

    if (limit && selected.length >= limit) {
      setMessage(
        hi
          ? `आप अधिकतम ${limit} विकल्प चुन सकते हैं।`
          : `You can select a maximum of ${limit} options.`
      );
      return;
    }

    setMessage("");
    setSelected([...selected, value]);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (
      !fullName.trim() ||
      !stateName ||
      selectedClasses.length === 0 ||
      selectedSubjects.length === 0 ||
      selectedInterests.length === 0 ||
      selectedChallenges.length === 0
    ) {
      setMessage(
        hi
          ? "कृपया सभी आवश्यक जानकारी भरें।"
          : "Please complete all required fields."
      );
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from("teacher_profiles")
      .update({
        full_name: fullName.trim(),
        state: stateName,
        school_type: schoolType,
        teaching_experience: experience,
        classes_taught: selectedClasses,
        subjects_taught: selectedSubjects,
        interests: selectedInterests,
        classroom_challenges: selectedChallenges,
        preferred_language: language,
        profile_completed: true,
      })
      .eq("id", userId);

    setSaving(false);

    if (error) {
      console.error("Profile save error:", error.message);
      setMessage(
        hi
          ? "प्रोफ़ाइल सेव नहीं हो सकी। कृपया दोबारा प्रयास करें।"
          : `Could not save your profile: ${error.message}`
      );
      return;
    }

    router.replace("/");
  }

  if (loading) {
    return (
      <main className="font-sans min-h-screen flex items-center justify-center bg-[#F7F5FA] text-[#081849]">
        {hi ? "लोड हो रहा है..." : "Loading..."}
      </main>
    );
  }

  const inputClass =
    "w-full border border-[#E4DFE8] rounded-lg px-4 py-3 bg-white text-[#081849] outline-none focus:ring-2 focus:ring-[#213885] focus:border-[#213885]";

  const optionClass =
    "flex items-center gap-3 border border-[#E4DFE8] rounded-lg p-3 cursor-pointer hover:bg-[#ECDFD2] transition-colors text-[#081849]";

  const checkboxClass =
    "w-4 h-4 accent-[#213885] shrink-0";

  return (
    <DashboardShell
      language={language}
      onToggleLanguage={() => {
        setLanguage(hi ? "en" : "hi");
        setMessage("");
      }}
      title={hi ? "शिक्षक प्रोफ़ाइल" : "Teacher Profile"}
      activePath="/profile-setup"
    >
      <div className="max-w-3xl mx-auto">
        <PageBanner
          eyebrow={hi ? "आइए आपको जानें" : "LET'S GET TO KNOW YOU"}
          title={hi ? "अपनी शिक्षक प्रोफ़ाइल बनाएँ" : "Set Up Your Teacher Profile"}
          text={
            hi
              ? "कुछ सवालों के जवाब दें ताकि हम आपकी ज़रूरतों और रुचियों के अनुसार सीखने का अनुभव बना सकें।"
              : "Answer a few questions so we can personalise your learning experience according to your teaching needs and interests."
          }
        />

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="mt-6 bg-white rounded-xl border border-[#E4DFE8] p-6 md:p-8 space-y-8"
        >

          {/* BASIC INFORMATION */}

          <section>
            <h3 className="font-bold text-lg mb-5 text-[#081849]">
              {hi ? "1. बुनियादी जानकारी" : "1. Basic Information"}
            </h3>

            <div className="space-y-4">

              <div>
                <label className="block text-sm font-medium mb-2 text-[#081849]">
                  {hi ? "पूरा नाम" : "Full Name"} *
                </label>

                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className={inputClass}
                  placeholder={hi ? "अपना नाम लिखें" : "Enter your full name"}
                />
              </div>

              {/* STATE AND UNION TERRITORY DROPDOWN */}

              <div>
                <label className="block text-sm font-medium mb-2 text-[#081849]">
                  {hi ? "राज्य / केंद्र शासित प्रदेश" : "State / Union Territory"} *
                </label>

                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  required
                  className={inputClass}
                >
                  <option value="">
                    {hi ? "अपना राज्य या केंद्र शासित प्रदेश चुनें" : "Select your state or union territory"}
                  </option>

                  <optgroup label={hi ? "राज्य" : "States"}>
                    {indianStates.map((state) => (
                      <option key={state} value={state}>
                        {hi ? hindiLocations[state] : state}
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label={hi ? "केंद्र शासित प्रदेश" : "Union Territories"}>
                    {unionTerritories.map((territory) => (
                      <option key={territory} value={territory}>
                        {hi ? hindiLocations[territory] : territory}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-[#081849]">
                  {hi ? "स्कूल का प्रकार" : "School Type"} *
                </label>

                <select
                  value={schoolType}
                  onChange={(e) => setSchoolType(e.target.value)}
                  className={inputClass}
                >
                  <option value="Government">{hi ? "सरकारी" : "Government"}</option>
                  <option value="Private">{hi ? "निजी" : "Private"}</option>
                  <option value="Aided">{hi ? "सहायता प्राप्त" : "Aided"}</option>
                  <option value="Other">{hi ? "अन्य" : "Other"}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-[#081849]">
                  {hi ? "शिक्षण का अनुभव" : "Teaching Experience"} *
                </label>

                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className={inputClass}
                >
                  <option value="0–2 years">{hi ? "0–2 वर्ष" : "0–2 years"}</option>
                  <option value="3–5 years">{hi ? "3–5 वर्ष" : "3–5 years"}</option>
                  <option value="6–10 years">{hi ? "6–10 वर्ष" : "6–10 years"}</option>
                  <option value="10+ years">{hi ? "10+ वर्ष" : "10+ years"}</option>
                </select>
              </div>

            </div>
          </section>

          <hr className="border-[#E4DFE8]" />

          {/* CLASSES */}

          <section>
            <h3 className="font-bold text-lg mb-2 text-[#081849]">
              {hi ? "2. आप किन कक्षाओं को पढ़ाते हैं?" : "2. Which classes do you teach?"}
            </h3>

            <p className="text-xs text-[#5B5876] mb-4">
              {hi ? "लागू होने वाले सभी विकल्प चुनें।" : "Select all that apply."}
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              {classes.map((item) => (
                <label key={item} className={optionClass}>
                  <input
                    type="checkbox"
                    checked={selectedClasses.includes(item)}
                    onChange={() =>
                      toggleSelection(item, selectedClasses, setSelectedClasses)
                    }
                    className={checkboxClass}
                  />
                  <span className="text-sm">{translate(item)}</span>
                </label>
              ))}
            </div>
          </section>

          <hr className="border-[#E4DFE8]" />

          {/* SUBJECTS */}

          <section>
            <h3 className="font-bold text-lg mb-2 text-[#081849]">
              {hi ? "3. आप कौन से विषय पढ़ाते हैं?" : "3. Which subjects do you teach?"}
            </h3>

            <p className="text-xs text-[#5B5876] mb-4">
              {hi ? "लागू होने वाले सभी विकल्प चुनें।" : "Select all that apply."}
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              {subjects.map((item) => (
                <label key={item} className={optionClass}>
                  <input
                    type="checkbox"
                    checked={selectedSubjects.includes(item)}
                    onChange={() =>
                      toggleSelection(item, selectedSubjects, setSelectedSubjects)
                    }
                    className={checkboxClass}
                  />
                  <span className="text-sm">{translate(item)}</span>
                </label>
              ))}
            </div>
          </section>

          <hr className="border-[#E4DFE8]" />

          {/* INTERESTS */}

          <section>
            <h3 className="font-bold text-lg mb-2 text-[#081849]">
              {hi ? "4. आपकी शिक्षण रुचियाँ क्या हैं?" : "4. What are your teaching interests?"}
            </h3>

            <p className="text-xs text-[#5B5876] mb-4">
              {hi ? "अधिकतम 3 चुनें।" : "Select up to 3."}
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              {interests.map((item) => (
                <label key={item} className={optionClass}>
                  <input
                    type="checkbox"
                    checked={selectedInterests.includes(item)}
                    onChange={() =>
                      toggleSelection(item, selectedInterests, setSelectedInterests, 3)
                    }
                    className={checkboxClass}
                  />
                  <span className="text-sm">{translate(item)}</span>
                </label>
              ))}
            </div>
          </section>

          <hr className="border-[#E4DFE8]" />

          {/* CHALLENGES */}

          <section>
            <h3 className="font-bold text-lg mb-2 text-[#081849]">
              {hi
                ? "5. आपकी सबसे बड़ी कक्षा संबंधी चुनौतियाँ क्या हैं?"
                : "5. What are your biggest classroom challenges?"}
            </h3>

            <p className="text-xs text-[#5B5876] mb-4">
              {hi ? "अधिकतम 2 चुनें।" : "Select up to 2."}
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              {challenges.map((item) => (
                <label key={item} className={optionClass}>
                  <input
                    type="checkbox"
                    checked={selectedChallenges.includes(item)}
                    onChange={() =>
                      toggleSelection(item, selectedChallenges, setSelectedChallenges, 2)
                    }
                    className={checkboxClass}
                  />
                  <span className="text-sm">{translate(item)}</span>
                </label>
              ))}
            </div>
          </section>

          {/* MESSAGE */}

          {message && (
            <p className="text-sm text-[#5B5876] bg-[#ECDFD2] border border-[#E4DFE8] p-3 rounded-lg">
              {message}
            </p>
          )}

          {/* SUBMIT */}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#893172] border border-[#893172] text-white hover:bg-[#5F3475] disabled:opacity-60 rounded-lg py-3.5 text-sm font-medium transition-colors"
          >
            {saving
              ? hi
                ? "सेव हो रहा है..."
                : "Saving your profile..."
              : hi
                ? "प्रोफ़ाइल सेव करें और आगे बढ़ें"
                : "Save Profile & Continue"}
          </button>

        </form>

        <p className="text-center text-xs text-[#5B5876] mt-5">
          {hi
            ? "आप बाद में अपनी प्रोफ़ाइल अपडेट कर सकते हैं।"
            : "You can update your profile later."}
        </p>
      </div>
    </DashboardShell>
  );
}

/* ---------- Dashboard layout: sidebar, header and footer ---------- */

const navItems = [
  { icon: "home" as const, en: "Home", hi: "होम", path: "/" },
  { icon: "book" as const, en: "Learn", hi: "सीखें", path: "/learn" },
  { icon: "sparkles" as const, en: "AI Teaching Assistant", hi: "AI शिक्षण सहायक", path: null },
  { icon: "video" as const, en: "Teacher Shorts", hi: "शिक्षक शॉर्ट्स", path: null },
  { icon: "users" as const, en: "Teacher Community", hi: "शिक्षक समुदाय", path: null },
  { icon: "bulb" as const, en: "Innovation Lab", hi: "इनोवेशन लैब", path: null },
  { icon: "growth" as const, en: "My Growth", hi: "मेरी प्रगति", path: "/my-growth" },
];

type ShellProps = {
  language: "en" | "hi";
  onToggleLanguage: () => void;
  title: string;
  activePath: string;
  children: ReactNode;
};

function DashboardShell({
  language,
  onToggleLanguage,
  title,
  activePath,
  children,
}: ShellProps) {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const hi = language === "hi";

  useEffect(() => {
    let active = true;

    async function loadName() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;

      const user = data.session.user;

      const { data: profile } = await supabase
        .from("teacher_profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (active) {
        setName(profile?.full_name || user.email || "Teacher");
      }
    }

    loadName();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/login");
  }

  return (
    <main className="font-sans min-h-screen bg-[#F7F5FA] text-[#081849]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}

        <aside className="hidden lg:flex w-64 bg-white border-r border-[#E4DFE8] flex-col fixed inset-y-0 left-0 z-20">
          <div className="px-6 py-6 border-b border-[#E4DFE8]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center text-base font-bold">
                {/* <img src="/brain-logo.png" alt="Website Logo" className="w-full h-full object-cover" /> */}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="w-6 h-6"
                >
                  <path d="M12 2C10.343 2 9 3.343 9 5c0 1.657 1.343 3 3 3s3-1.343 3-3c0-1.657-1.343-3-3-3zM12 8c-4.418 0-8 3.582-8 8s3.582 8 8 8s8-3.582 8-8S16.418 8 12 8zM12 22c-1.657 0-3-1.343-3-3h6c0 1.657-1.343 3-3 3zM4.222 4.222l1.414 1.414C6.343 5.343 5 6.686 5 8.5S6.343 11.657 8.5 11.657c1.814 0 3.157-1.343 3.864-2.364l1.414 1.414C13.657 11.343 11.814 13 10 13c-2.209 0-4-1.791-4-4s1.791-4 4-4c1.814 0 3.157 1.343 3.864 2.364l1.414-1.414C15.657 6.343 13.814 4 12 4c-2.209 0-4 1.791-4 4s1.791 4 4 4c1.814 0 3.157-1.343 3.864-2.364L20.778 8.5C19.657 9.343 18.314 10 17 10c-2.209 0-4-1.791-4-4s1.791-4 4-4c1.314 0 2.657.657 3.778 1.778z" />
                </svg>
              </div>

              <div>
                <p className="font-bold text-lg text-[#081849]">Teacher Growth</p>
                <p className="text-xs text-[#5B5876]">
                  {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
                </p>
              </div>
            </div>
          </div>

          <div className="px-3 py-5 flex-1 overflow-y-auto">
            <p className="text-xs uppercase tracking-wider text-[#081849] font-semibold px-3 mb-3">
              {hi ? "मुख्य मेनू" : "MAIN MENU"}
            </p>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = item.path === activePath;

                return (
                  <button
                    key={item.en}
                    type="button"
                    disabled={!item.path}
                    onClick={() => item.path && router.push(item.path)}
                    className={`w-full text-left flex items-center gap-2 px-2.5 py-3 rounded-xl text-[13px] text-[#081849] transition-colors ${
                      isActive
                        ? "bg-[#ECDFD2] border-l-4 border-[#213885] font-semibold"
                        : item.path
                          ? "hover:bg-[#ECDFD2]"
                          : "cursor-default"
                    }`}
                  >
                    <Icon name={item.icon} className="w-5 h-5 shrink-0 text-[#5F3475]" />
                    <span className="flex-1">{hi ? item.hi : item.en}</span>
                    {!item.path && (
                      <span className="text-[10px] font-semibold rounded-full bg-[#F3EDF5] text-[#5F3475] px-1.5 py-0.5">
                        {hi ? "जल्द" : "Soon"}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {name && (
            <div className="p-4 border-t border-[#E4DFE8]">
              <div className="flex items-center gap-3 rounded-xl border border-[#E4DFE8] bg-[#F7F5FA] p-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#213885] to-[#893172] text-white flex items-center justify-center font-bold">
                  {name.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate text-[#081849]" title={name}>
                    {name}
                  </p>
                  <p className="text-xs text-[#5B5876]">
                    {hi ? "शिक्षक खाता" : "Teacher account"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title={hi ? "लॉगआउट" : "Logout"}
                  aria-label={hi ? "लॉगआउट" : "Logout"}
                  className="shrink-0 rounded-lg p-2 text-[#5F3475] hover:bg-[#ECDFD2] transition-colors"
                >
                  <Icon name="logout" />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* MAIN CONTENT */}

        <div className="flex-1 lg:ml-64 min-w-0">
          <header className="bg-white border-b border-[#E4DFE8] sticky top-0 z-10">
            <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">
              <div>
                <p className="text-xs text-[#5B5876] lg:hidden">TEACHER GROWTH HUB</p>
                <h2 className="font-semibold text-lg text-[#081849]">{title}</h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-3 rounded-xl bg-[#ECDFD2]/60 border border-[#ECDFD2] px-3 py-2">
                  <Icon name="sparkles" className="w-5 h-5 shrink-0 text-[#893172]" />
                  <div>
                    <p className="text-xs font-semibold text-[#081849]">
                      {hi ? "सीखते रहें!" : "Keep Growing!"}
                    </p>
                    <p className="text-xs text-[#5B5876]">
                      {hi
                        ? "हर दिन एक नया शिक्षण विचार खोजें।"
                        : "Discover one new teaching idea every day."}
                    </p>
                  </div>
                </div>

                {activePath === "/" && (
                  <button
                    type="button"
                    onClick={onToggleLanguage}
                    className="border border-[#D5CDE0] rounded-lg px-3 py-2 text-sm bg-[#ECDFD2] text-[#081849] hover:bg-[#E4D3C4]"
                  >
                    {hi ? "English" : "हिन्दी"}
                  </button>
                )}

                {/* On phones the side menu is hidden, so Logout stays here */}
                {name && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="lg:hidden text-sm text-[#081849] hover:bg-[#ECDFD2] rounded-lg px-3 py-2"
                  >
                    {hi ? "लॉगआउट" : "Logout"}
                  </button>
                )}
              </div>
            </div>

            {/* Menu for phones and tablets, where the sidebar is hidden */}
            <nav className="lg:hidden flex gap-2 overflow-x-auto px-5 pb-3">
              {navItems
                .filter((item) => item.path)
                .map((item) => (
                  <button
                    key={item.en}
                    type="button"
                    onClick={() => router.push(item.path!)}
                    className={`shrink-0 rounded-lg px-3 py-2 text-sm text-[#081849] border border-[#E4DFE8] ${
                      item.path === activePath ? "bg-[#ECDFD2] font-semibold" : "bg-white"
                    }`}
                  >
                    {hi ? item.hi : item.en}
                  </button>
                ))}
            </nav>
          </header>

          <div className="p-5 md:p-8 max-w-7xl mx-auto">
            {children}

            <footer className="text-center text-xs text-[#081849] mt-9 pb-5">
              © Teacher Growth Hub | Learn. Apply. Explore. Grow.
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ---------- Page banner ---------- */

type BannerProps = {
  eyebrow: string;
  title: string;
  text: string;
  meta?: string[];
};

function PageBanner({ eyebrow, title, text, meta }: BannerProps) {
  return (
    <section className="rounded-2xl p-7 md:p-10 bg-gradient-to-r from-[#213885] via-[#5F3475] to-[#893172] shadow-sm relative overflow-hidden text-white">
      <div className="relative z-10 max-w-2xl">
        <p className="text-white/80 text-sm font-semibold mb-3">{eyebrow}</p>

        <h1 className="text-3xl md:text-4xl font-bold mb-3 text-white">{title}</h1>

        <p className="text-white/90 text-sm md:text-base leading-relaxed">{text}</p>

        {meta && (
          <div className="flex flex-wrap gap-6 mt-5 text-white text-sm">
            {meta.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        )}
      </div>

      <div className="absolute -right-10 -top-16 w-64 h-64 rounded-full border border-white/15 hidden sm:block" />
      <div className="absolute right-16 -bottom-24 w-56 h-56 rounded-full bg-white/5 hidden sm:block" />
    </section>
  );
}

/* ---------- Icons ---------- */

const iconPaths = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  book: "M4 5a2 2 0 012-2h13v15H6a2 2 0 00-2 2V5zm0 15a2 2 0 002 2h13v-4",
  sparkles: "M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6zM19 16v5M16.5 18.5h5",
  video: "M4 6h11v12H4zM15 10l6-3v10l-6-3",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 14a7 7 0 014 7",
  bulb: "M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V16h8v-1.3A7 7 0 0012 2z",
  growth: "M3 17l6-6 4 4 8-8M15 7h6v6",
  lesson: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  worksheet: "M9 4H6v17h12V4h-3M9 3h6v3H9zM9 12l2 2 4-4",
  chat: "M4 5h16v11H9l-5 4z",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z",
  monitor: "M3 4h18v12H3zM8 20h8M12 16v4",
  play: "M8 5l11 7-11 7z",
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
};

function Icon({ name, className = "w-5 h-5" }: { name: keyof typeof iconPaths; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}