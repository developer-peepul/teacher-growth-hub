// Language and theme, saved on this device and shared by every page.
import { useSyncExternalStore } from "react";

export type Language = "en" | "hi";
export type Theme = "light" | "dark";

const CHANGE_EVENT = "preferences-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  // Changes made in another tab.
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the choice then cannot be remembered.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const readLanguage = (): Language => (read("language") === "hi" ? "hi" : "en");
const readTheme = (): Theme => (read("theme") === "dark" ? "dark" : "light");

export function useLanguage() {
  return useSyncExternalStore(subscribe, readLanguage, (): Language => "en");
}

export function useTheme() {
  return useSyncExternalStore(subscribe, readTheme, (): Theme => "light");
}

export const setLanguage = (language: Language) => save("language", language);
export const setTheme = (theme: Theme) => save("theme", theme);
