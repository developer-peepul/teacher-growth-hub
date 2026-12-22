"use client";

import { useEffect } from "react";
import { useLanguage, useTheme } from "../lib/preferences";

// Keeps the <html> element in step with the saved language and theme.
export default function PreferencesSync() {
  const language = useLanguage();
  const theme = useTheme();

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [language, theme]);

  return null;
}
