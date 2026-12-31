// The modules written by backend/generate_modules.py from the training videos.
// While modules.json is empty, the built-in courses are shown instead.
import data from "./modules.json";

export type Question = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type ModuleText = {
  title: string;
  description: string;
  summary: string[];
  lessons: {
    title: string;
    start: number;
    content: string[];
    activity: string;
    questions: Question[];
  }[];
  homework: {
    title: string;
    intro: string;
    steps: string[];
    answerLabel: string;
    placeholder: string;
    checklist: Record<string, string>;
  };
};

export type Module = {
  youtube: string;
  category: string;
  minutes: number;
  video: "required" | "optional" | "none";
  en: ModuleText;
  hi: ModuleText;
};

export const modules = data as unknown as Record<string, Module>;
export const hasModules = Object.keys(modules).length > 0;
