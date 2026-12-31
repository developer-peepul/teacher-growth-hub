import { courseData } from "./courseContent";
import { hasModules, modules } from "./modules";

// The course catalog shown on the Learn page and used by My Growth.
// Lesson text lives in lib/courseContent.ts; the lesson count here is
// derived from it so the two can never drift apart.

const catalog = [
	{
		id: 1,
		title: "Activity-Based Learning",
		hindi: "गतिविधि-आधारित शिक्षण",
		category: "Teaching Methods",
		hindiCategory: "शिक्षण विधियाँ",
		description: "Make classroom learning interactive through meaningful activities.",
		hindiDescription: "रचनात्मक गतिविधियों से कक्षा शिक्षण को रोचक बनाएँ।",
		duration: "2 hours",
		level: "Beginner",
		tag: "Recommended",
	},
	{
		id: 2,
		title: "Inclusive Classroom Practices",
		hindi: "समावेशी कक्षा अभ्यास",
		category: "Inclusive Education",
		hindiCategory: "समावेशी शिक्षा",
		description: "Create supportive classrooms for students with different learning needs.",
		hindiDescription: "हर विद्यार्थी के लिए सहयोगी कक्षा बनाएँ।",
		duration: "3 hours",
		level: "Intermediate",
		tag: "Popular",
	},
	{
		id: 3,
		title: "Creative Teaching Methods",
		hindi: "रचनात्मक शिक्षण विधियाँ",
		category: "Teaching Methods",
		hindiCategory: "शिक्षण विधियाँ",
		description: "Discover creative ways to explain difficult concepts.",
		hindiDescription: "कठिन अवधारणाओं को सरलता से समझाने के तरीके जानें।",
		duration: "2 hours",
		level: "Beginner",
		tag: "Recommended",
	},
	{
		id: 4,
		title: "Managing Large Classrooms",
		hindi: "बड़ी कक्षाओं का प्रबंधन",
		category: "Classroom Strategies",
		hindiCategory: "कक्षा रणनीतियाँ",
		description: "Practical ways to manage classrooms and engage students.",
		hindiDescription: "कक्षा प्रबंधन और विद्यार्थियों की भागीदारी बढ़ाएँ।",
		duration: "2 hours",
		level: "Intermediate",
		tag: "Popular",
	},
	{
		id: 5,
		title: "Digital Tools for Teaching",
		hindi: "शिक्षण के लिए डिजिटल उपकरण",
		category: "Digital Teaching",
		hindiCategory: "डिजिटल शिक्षण",
		description: "Explore useful digital tools for everyday teaching.",
		hindiDescription: "रोज़मर्रा के शिक्षण के लिए उपयोगी डिजिटल उपकरण जानें।",
		duration: "2 hours",
		level: "Beginner",
		tag: "New",
	},
	{
		id: 6,
		title: "Reflective Teaching Practices",
		hindi: "चिंतनशील शिक्षण अभ्यास",
		category: "Professional Development",
		hindiCategory: "व्यावसायिक विकास",
		description: "Reflect on classroom experiences and improve your teaching.",
		hindiDescription: "कक्षा के अनुभवों से सीखें और अपने शिक्षण में सुधार करें।",
		duration: "1.5 hours",
		level: "Beginner",
		tag: "Recommended",
	},
];

const hindiLevels: Record<string, string> = {
  Beginner: "शुरुआती",
  Intermediate: "मध्यम",
};
const hindiTags: Record<string, string> = {
  Recommended: "अनुशंसित",
  Popular: "लोकप्रिय",
  New: "नया",
};

const hindiCategories: Record<string, string> = Object.fromEntries(
  catalog.map((course) => [course.category, course.hindiCategory])
);

// Modules made from the training videos replace the list above.
const list = hasModules
  ? Object.entries(modules).map(([id, m]) => ({
      id: Number(id),
      title: m.en.title,
      hindi: m.hi.title,
      category: m.category,
      hindiCategory: hindiCategories[m.category] ?? m.category,
      description: m.en.description,
      hindiDescription: m.hi.description,
      duration: `${m.minutes} min`,
      level: "Beginner",
      tag: "New",
      youtube: m.youtube,
    }))
  : catalog.map((course) => ({ ...course, youtube: "" }));

export const courses = list.map((course) => ({
  ...course,
  hindiLevel: hindiLevels[course.level] ?? course.level,
  hindiTag: hindiTags[course.tag] ?? course.tag,
  hindiDuration: course.duration.replace(/hours?/, "घंटे").replace("min", "मिनट"),
  lessons: courseData[String(course.id)]?.lessons.length ?? 0,
}));

export const categories = [
	"All",
	"Teaching Methods",
	"Classroom Strategies",
	"Inclusive Education",
	"Digital Teaching",
	"Professional Development",
];
