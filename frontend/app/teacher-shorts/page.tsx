 "use client";

import { useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import Image from "next/image";
import AIChatWidget from "../../components/AIChatWidget";

type ShortVideo = {
    id: string;
    title: string;
    hindiTitle: string;
    creator: string;
    category: string;
    description: string;
    hindiDescription: string;
    videoId: string;
    source: "youtube" | "database";
};

// Add verified YouTube videos here. Database videos can be connected later.
const shorts: ShortVideo[] = [];

const categories = [
    "All",
    "Classroom Activities",
    "Creative Teaching",
    "AI Tools",
    "Inclusive Education",
    "Assessment",
    "Teaching Strategies",
];

const hindiCategories: Record<string, string> = {
    "Classroom Activities": "कक्षा गतिविधियाँ",
    "Creative Teaching": "रचनात्मक शिक्षण",
    "AI Tools": "AI उपकरण",
    "Inclusive Education": "समावेशी शिक्षा",
    Assessment: "मूल्यांकन",
    "Teaching Strategies": "शिक्षण रणनीतियाँ",
};

export default function TeacherShortsPage() {
    const router = useRouter();
    const [language, setLanguage] = useState<"en" | "hi">("en");
    const [category, setCategory] = useState("All");
    const [search, setSearch] = useState("");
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

    const filteredShorts = shorts.filter((video) => {
        const query = search.trim().toLowerCase();
        const matchesCategory =
            category === "All" || video.category === category;

        const matchesSearch =
            !query ||
            video.title.toLowerCase().includes(query) ||
            video.description.toLowerCase().includes(query) ||
            video.hindiTitle.toLowerCase().includes(query) ||
            video.hindiDescription.toLowerCase().includes(query) ||
            video.creator.toLowerCase().includes(query) ||
            video.category.toLowerCase().includes(query);

        return matchesCategory && matchesSearch;
    });

    return (
        <DashboardShell
            language={language}
            title={hi ? "शिक्षक शॉर्ट्स" : "Teacher Shorts"}
            activePath="/teacher-shorts"
        >
            <PageBanner
                eyebrow={hi ? "देखें और सीखें" : "WATCH AND LEARN"}
                title={
                    hi
                        ? "शिक्षक शॉर्ट्स"
                        : "Ideas worth sharing. Lessons worth trying."
                }
                text={
                    hi
                        ? "विभिन्न शिक्षकों और शैक्षिक रचनाकारों से छोटे वीडियो, नए विचार और व्यावहारिक शिक्षण रणनीतियाँ खोजें।"
                        : "Discover short videos, fresh ideas and practical teaching strategies from educators and educational creators."
                }
            />

            <section className="mt-8">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={
                        hi
                            ? "वीडियो, विषय या रचनाकार खोजें..."
                            : "Search videos, topics or creators..."
                    }
                    aria-label={hi ? "वीडियो खोजें" : "Search videos"}
                    className="w-full bg-white border border-[#D3E6EA] rounded-xl shadow-sm px-4 py-3 text-sm text-[#081849] outline-none focus:border-[#262671]"
                />

                <div className="flex flex-wrap gap-2 mt-4">
                    {categories.map((item) => (
                        <button
                            key={item}
                            type="button"
                            onClick={() => setCategory(item)}
                            aria-pressed={category === item}
                            className={`px-4 py-2 rounded-lg text-sm border transition ${
                                category === item
                                    ? "bg-[#262671] border-[#262671] text-white"
                                    : "bg-white border-[#D3E6EA] text-[#081849] hover:border-[#262671]"
                            }`}
                        >
                            {item === "All"
                                ? hi
                                    ? "सभी"
                                    : "All"
                                : hi
                                  ? hindiCategories[item] || item
                                  : item}
                        </button>
                    ))}
                </div>
            </section>

            <section className="mt-8 mb-10">
                <div className="flex justify-between items-center mb-5">
                    <h2 className="text-xl font-bold text-[#081849]">
                        {hi ? "वीडियो फ़ीड" : "Explore Teacher Shorts"}
                    </h2>
                    <span className="text-xs text-[#51607F]">
                        {filteredShorts.length} {hi ? "वीडियो" : "videos"}
                    </span>
                </div>

                {filteredShorts.length > 0 ? (
                    <div className="flex flex-col items-center gap-8">
                        {filteredShorts.map((video) => (
                            <article
                                key={video.id}
                                className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#D3E6EA] bg-white shadow-sm"
                            >
                                <div className="aspect-video w-full bg-[#081849]">
                                    {video.source === "youtube" && video.videoId ? (
                                        <iframe
                                            src={`https://www.youtube-nocookie.com/embed/${video.videoId}`}
                                            title={hi ? video.hindiTitle : video.title}
                                            className="h-full w-full"
                                            loading="lazy"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                            referrerPolicy="strict-origin-when-cross-origin"
                                            allowFullScreen
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-sm text-white">
                                            {hi
                                                ? "वीडियो जल्द उपलब्ध होगा"
                                                : "Video will be available soon"}
                                        </div>
                                    )}
                                </div>

                                <div className="p-5">
                                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                        <span className="rounded-full bg-[#CFF1F5] px-3 py-1 text-xs font-medium text-[#081849]">
                                            {hi
                                                ? hindiCategories[video.category] || video.category
                                                : video.category}
                                        </span>
                                        <span className="text-xs text-[#51607F]">
                                            {video.creator}
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-semibold text-[#081849]">
                                        {hi ? video.hindiTitle : video.title}
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-[#51607F]">
                                        {hi
                                            ? video.hindiDescription
                                            : video.description}
                                    </p>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-[#D3E6EA] bg-white px-6 py-12 text-center">
                        <h3 className="text-lg font-semibold text-[#081849]">
                            {hi
                                ? "वीडियो जल्द उपलब्ध होंगे"
                                : "Videos coming soon"}
                        </h3>
                        <p className="mt-2 text-sm text-[#51607F]">
                            {hi
                                ? "शिक्षकों के लिए उपयोगी वीडियो जल्द ही यहाँ दिखाई देंगे।"
                                : "Useful teaching videos from educational creators will appear here soon."}
                        </p>
                    </div>
                )}
            </section>
        </DashboardShell>
    );
}


/* ---------- Dashboard layout ---------- */

const navItems = [
    { icon: "home" as const, en: "Home", hi: "होम", path: "/" },
    { icon: "book" as const, en: "Learn", hi: "सीखें", path: "/learn" },
    {
        icon: "sparkles" as const,
        en: "AI Teaching Assistant",
        hi: "AI शिक्षण सहायक",
        path: "/ai-assistant",
    },
    { icon: "video" as const, en: "Teacher Shorts", hi: "शिक्षक शॉर्ट्स", path: "/teacher-shorts" },
    { icon: "users" as const, en: "Teacher Community", hi: "शिक्षक समुदाय", path: null },
    { icon: "bulb" as const, en: "Innovation Lab", hi: "इनोवेशन लैब", path: null },
    { icon: "growth" as const, en: "My Growth", hi: "मेरी प्रगति", path: "/my-growth" },
];

type ShellProps = {
    language: "en" | "hi";
    title: string;
    activePath: string;
    children: ReactNode;
};

function DashboardShell({
    language,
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
        <main className="font-sans min-h-screen bg-[#F4FAFB] text-[#081849]">
            <div className="flex min-h-screen">
                {/* SIDEBAR */}

                <aside className="hidden lg:flex w-64 bg-white border-r border-[#D3E6EA] flex-col fixed inset-y-0 left-0 z-20">
                    <div className="px-6 py-5 border-b border-[#D3E6EA]">
                        <Image
                            src="/peepul-logo.png"
                            alt="Peepul"
                            width={418}
                            height={122}
                            priority
                            className="h-10 w-auto"
                        />
                        <p className="font-bold text-base text-[#081849] mt-3">
                            {hi ? "शिक्षक विकास हब" : "Teacher Growth Hub"}
                        </p>
                        <p className="text-xs text-[#51607F]">
                            {hi ? "आपका शिक्षण साथी" : "Your teaching companion"}
                        </p>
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
                                                ? "bg-[#CFF1F5] border-l-4 border-[#262671] font-semibold"
                                                : item.path
                                                ? "hover:bg-[#CFF1F5]"
                                                : "cursor-default"
                                        }`}
                                    >
                                        <Icon name={item.icon} className="w-5 h-5 shrink-0 text-[#0A7FA6]" />
                                        <span className="flex-1">{hi ? item.hi : item.en}</span>
                                        {!item.path && (
                                            <span className="text-[10px] font-semibold rounded-full bg-[#EAF4F6] text-[#0A7FA6] px-1.5 py-0.5">
                                                {hi ? "जल्द" : "Soon"}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    {name && (
                        <div className="p-4 border-t border-[#D3E6EA]">
                            <div className="flex items-center gap-3 rounded-xl border border-[#D3E6EA] bg-[#F4FAFB] p-3">
                                <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#262671] to-[#25A4B5] text-white flex items-center justify-center font-bold">
                                    {name.charAt(0).toUpperCase()}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold truncate text-[#081849]" title={name}>
                                        {name}
                                    </p>
                                    <p className="text-xs text-[#51607F]">
                                        {hi ? "शिक्षक खाता" : "Teacher account"}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    title={hi ? "लॉगआउट" : "Logout"}
                                    aria-label={hi ? "लॉगआउट" : "Logout"}
                                    className="shrink-0 rounded-lg p-2 text-[#0A7FA6] hover:bg-[#CFF1F5] transition-colors"
                                >
                                    <Icon name="logout" />
                                </button>
                            </div>
                        </div>
                    )}
                </aside>

                {/* MAIN CONTENT */}

                <div className="flex-1 lg:ml-64 min-w-0">
                    <header className="bg-white border-b border-[#D3E6EA] sticky top-0 z-10">
                        <div className="px-5 md:px-8 py-4 flex justify-between items-center gap-3">
                            <div>
                                <Image
                                    src="/peepul-logo.png"
                                    alt="Peepul"
                                    width={418}
                                    height={122}
                                    priority
                                    className="h-7 w-auto lg:hidden"
                                />
                                <h2 className="font-semibold text-lg text-[#081849]">
                                    {title}
                                </h2>
                            </div>

                            <div className="flex items-center gap-3">
                                {/* Mobile Logout */}
                                {name && (
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="lg:hidden text-sm text-[#081849] hover:bg-[#CFF1F5] rounded-lg px-3 py-2"
                                    >
                                        {hi ? "लॉगआउट" : "Logout"}
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Mobile navigation */}
                        <nav className="lg:hidden flex gap-2 overflow-x-auto px-5 pb-3">
                            {navItems
                                .filter((item) => item.path)
                                .map((item) => (
                                    <button
                                        key={item.en}
                                        type="button"
                                        onClick={() => router.push(item.path!)}
                                        className={`shrink-0 rounded-lg px-3 py-2 text-sm text-[#081849] border border-[#D3E6EA] ${
                                            item.path === activePath
                                                ? "bg-[#CFF1F5] font-semibold"
                                                : "bg-white"
                                        }`}
                                    >
                                        {hi ? item.hi : item.en}
                                    </button>
                                ))}
                        </nav>
                    </header>

                    <div className="p-5 md:p-8 pb-24 max-w-7xl mx-auto">
                        {children}

                        <footer className="text-center text-xs text-[#081849] mt-9 pb-5">
                            © Teacher Growth Hub | Learn. Apply. Explore. Grow.
                        </footer>
                    </div>
                </div>

                <AIChatWidget
                    language={language}
                />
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
        <section className="rounded-2xl p-7 md:p-10 bg-gradient-to-r from-[#262671] via-[#0A7FA6] to-[#25A4B5] shadow-sm relative overflow-hidden text-white">
            <div className="relative z-10 max-w-2xl">
                <p className="text-white/80 text-sm font-semibold mb-3">{eyebrow}</p>

                <h1 className="text-3xl md:text-4xl font-bold mb-3 text-white">
                    {title}
                </h1>

                <p className="text-white/90 text-sm md:text-base leading-relaxed">
                    {text}
                </p>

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

function Icon({
    name,
    className = "w-5 h-5",
}: {
    name: keyof typeof iconPaths;
    className?: string;
}) {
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