export const THEME_STORAGE_KEY = "fintrack_theme";

export function getSavedTheme() {
  if (typeof window === "undefined") return "dark";
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    return val === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function applyTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = next;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }
  return next;
}
