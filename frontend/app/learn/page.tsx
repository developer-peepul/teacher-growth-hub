"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { courses, categories } from "../../lib/courses";



import DashboardShell from "../../components/DashboardShell";
import PageBanner from "../../components/PageBanner";
import Icon from "../../components/Icon";
export default function LearnPage() {
	const router = useRouter();
	const [language, setLanguage] = useState<"en" | "hi">("en");

	// Read the saved language after the page loads, and re-check whenever the
	// page is shown again, so a change made on the dashboard always applies.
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

	const [category, setCategory] = useState("All");
	const [search, setSearch] = useState("");
	const hi = language === "hi";

	const filteredCourses = courses.filter((course) => {
		const matchesCategory =
			category === "All" || course.category === category;

		const matchesSearch =
			course.title.toLowerCase().includes(search.toLowerCase()) ||
			course.description.toLowerCase().includes(search.toLowerCase()) ||
			course.hindi.includes(search) ||
			course.hindiDescription.includes(search);

		return matchesCategory && matchesSearch;
	});

	const courseRows = [
		{
			title: hi ? "आपके लिए चुने गए" : "Recommended for You",
			courses: filteredCourses.filter((c) => c.tag === "Recommended"),
		},
		{
			title: hi ? "लोकप्रिय पाठ्यक्रम" : "Popular Learning",
			courses: filteredCourses.filter((c) => c.tag === "Popular"),
		},
		{
			title: hi ? "नए पाठ्यक्रम" : "Explore Something New",
			courses: filteredCourses.filter((c) => c.tag === "New"),
		},
	];

	function CourseCard({ course }: { course: (typeof courses)[number] }) {
		return (
			<article
				key={course.id}
				onClick={() => router.push(`/course/${course.id}`)}
				onKeyDown={(event) => {
					if (event.key === "Enter" || event.key === " ") {
						event.preventDefault();
						router.push(`/course/${course.id}`);
					}
				}}
				role="link"
				tabIndex={0}
				className="min-w-[235px] max-w-[235px] sm:min-w-[260px] sm:max-w-[260px] bg-white border border-[#D3E6EA] rounded-xl overflow-hidden cursor-pointer hover:shadow-md transition focus:outline-none focus:ring-2 focus:ring-[#262671]"
			>
				<div className="h-28 bg-gradient-to-br from-[#CFF1F5] to-[#EAF4F6] text-[#0A7FA6] flex items-center justify-center">
					<Icon name="book" className="w-10 h-10" />
				</div>

				<div className="p-5">
					<span className="text-xs font-semibold text-[#081849] bg-[#CFF1F5] border border-[#D3E6EA] px-2 py-1 rounded">
						{hi ? course.hindiCategory : course.category}
					</span>

					<h3 className="font-semibold text-[#081849] mt-3 min-h-12">
						{hi ? course.hindi : course.title}
					</h3>

					<p className="text-xs text-[#51607F] leading-5 mt-2 min-h-10">
						{hi ? course.hindiDescription : course.description}
					</p>

					<p className="text-xs text-[#51607F] mt-3">
						{course.level} · {course.duration} · {course.tag}
					</p>

					<span className="block text-xs font-semibold text-[#262671] mt-3">
						{hi ? "पाठ्यक्रम देखें" : "Explore Course"} →
					</span>
				</div>
			</article>
		);
	}

	return (
		<DashboardShell
			language={language}
			title={hi ? "व्यावसायिक शिक्षा" : "Professional Learning"}
			activePath="/learn"
		>
			<PageBanner
				eyebrow={hi ? "सीखें और आगे बढ़ें" : "LEARN AND GROW"}
				title={hi ? "अपनी शिक्षण यात्रा को आगे बढ़ाएँ" : "Grow Your Teaching Skills"}
				text={
					hi
						? "अपनी रुचियों और कक्षा की आवश्यकताओं के अनुसार उपयोगी पाठ्यक्रम, शिक्षण रणनीतियाँ और नए विचार खोजें।"
						: "Discover useful courses, teaching strategies and new ideas based on your interests and classroom needs."
				}
			/>

			{/* SEARCH AND FILTER */}

			<section className="mt-8">
				<input
					type="text"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					placeholder={
						hi ? "पाठ्यक्रम या विषय खोजें..." : "Search courses or topics..."
					}
					className="w-full bg-white border border-[#D3E6EA] rounded-xl shadow-sm px-4 py-3 text-sm text-[#081849] outline-none focus:border-[#262671]"
				/>

				<div className="flex flex-wrap gap-2 mt-4">
					{categories.map((item) => (
						<button
							key={item}
							onClick={() => setCategory(item)}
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
								? ({
										"Teaching Methods": "शिक्षण विधियाँ",
										"Classroom Strategies": "कक्षा रणनीतियाँ",
										"Inclusive Education": "समावेशी शिक्षा",
										"Digital Teaching": "डिजिटल शिक्षण",
										"Professional Development": "व्यावसायिक विकास",
								  }[item] || item)
								: item}
						</button>
					))}
				</div>
			</section>

			{/* HORIZONTAL COURSE ROWS */}

			<section className="mt-8">
				<div className="flex justify-between items-center mb-5">
					<div>
						<h2 className="text-xl font-bold text-[#081849]">
							{hi ? "आपके लिए उपलब्ध पाठ्यक्रम" : "Explore Courses"}
						</h2>
					</div>
					<span className="text-xs text-[#51607F]">
						{filteredCourses.length} {hi ? "पाठ्यक्रम" : "courses"}
					</span>
				</div>

				{filteredCourses.length === 0 ? (
					<div className="bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-8 text-center">
						{hi ? "कोई पाठ्यक्रम नहीं मिला।" : "No courses found."}
					</div>
				) : (
					<div className="space-y-8">
						{courseRows.map(
							(row) =>
								row.courses.length > 0 && (
									<div key={row.title}>
										<h3 className="text-lg font-semibold text-[#081849] mb-4">
											{row.title}
										</h3>

										<div className="flex gap-5 overflow-x-auto pb-4">
											{row.courses.map((course) => (
												<CourseCard key={course.id} course={course} />
											))}
										</div>
									</div>
								)
						)}
					</div>
				)}
			</section>

			{/* VIDEOS */}

			<section className="mt-10 mb-10">
				<div className="flex flex-wrap justify-between items-end gap-3 mb-5">
					<div>
						<h2 className="text-xl font-bold text-[#081849]">
							{hi ? "वीडियो पाठ" : "Video Lessons"}
						</h2>
						<p className="text-sm text-[#51607F] mt-1">
							{hi
								? "प्लेयर की प्लेलिस्ट से कोई भी वीडियो चुनें।"
								: "Pick any video from the playlist in the player."}
						</p>
					</div>

					<a
						href="https://www.youtube.com/@FoundationTraining-JigyasaAI"
						target="_blank"
						rel="noopener noreferrer"
						className="text-sm font-semibold text-[#262671]"
					>
						{hi ? "YouTube पर चैनल देखें" : "View channel on YouTube"} →
					</a>
				</div>

				<div className="max-w-3xl bg-white border border-[#D3E6EA] rounded-xl shadow-sm p-3">
					<iframe
						src="https://www.youtube.com/embed/videoseries?list=UUTzOLK5-WFysjx0Mu8X_W8g"
						title="Foundation Training videos"
						className="w-full aspect-video rounded-lg"
						loading="lazy"
						allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
						referrerPolicy="strict-origin-when-cross-origin"
						allowFullScreen
					/>
				</div>
			</section>
		</DashboardShell>
	);
}
