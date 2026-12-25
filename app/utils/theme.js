export const THEME_STORAGE_KEY = "fintrack_theme";
export const ACCENT_STORAGE_KEY = "fintrack_accent";

export const ACCENT_PRESETS = [
  { key: "silver", label: "Silver", hex: "#a1a1aa", soft: "rgba(161, 161, 170, 0.16)" },
  { key: "coral", label: "Coral", hex: "#e16449", soft: "rgba(225, 100, 73, 0.18)" },
  { key: "emerald", label: "Emerald", hex: "#10b981", soft: "rgba(16, 185, 129, 0.16)" },
  { key: "sky", label: "Sky", hex: "#38bdf8", soft: "rgba(56, 189, 248, 0.16)" },
  { key: "violet", label: "Violet", hex: "#8b5cf6", soft: "rgba(139, 92, 246, 0.16)" },
  { key: "amber", label: "Amber", hex: "#f59e0b", soft: "rgba(245, 158, 11, 0.16)" },
];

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

export function getSavedAccent() {
  if (typeof window === "undefined") return "silver";
  try {
    const val = window.localStorage.getItem(ACCENT_STORAGE_KEY);
    return ACCENT_PRESETS.some((p) => p.key === val) ? val : "silver";
  } catch {
    return "silver";
  }
}

export function applyAccent(accentKey) {
  const preset = ACCENT_PRESETS.find((p) => p.key === accentKey) || ACCENT_PRESETS[0];
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--theme-accent", preset.hex);
    document.documentElement.style.setProperty("--theme-accent-soft", preset.soft);
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, preset.key);
    } catch {
      // ignore storage errors
    }
  }
  return preset.key;
}
