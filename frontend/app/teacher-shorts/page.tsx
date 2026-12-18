"use client";

import { useState, useEffect } from "react";

import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";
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
