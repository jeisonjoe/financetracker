export const HOME_WIDGETS_KEY = "fintrack_home_widgets_v1";

export const HOME_WIDGET_DEFS = [
  { key: "kpis", label: "KPI Summary Strip" },
  { key: "whatChanged", label: "What Changed & Triage" },
  { key: "leaks", label: "Money Leaks & Alerts" },
  { key: "paceAndCategories", label: "Cashflow & Categories" },
  { key: "activityAndWallets", label: "Transactions & Wallets" },
  { key: "planningStrip", label: "Planning & Goals Strip" },
  { key: "aiStrip", label: "AI Insights Strip" },
];

export const DEFAULT_HOME_WIDGETS = {
  kpis: true,
  whatChanged: true,
  leaks: true,
  paceAndCategories: true,
  activityAndWallets: true,
  planningStrip: true,
  aiStrip: true,
};

export function loadHomeWidgets() {
  if (typeof window === "undefined") return DEFAULT_HOME_WIDGETS;
  try {
    const raw = window.localStorage.getItem(HOME_WIDGETS_KEY);
    if (!raw) return DEFAULT_HOME_WIDGETS;
    return { ...DEFAULT_HOME_WIDGETS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_HOME_WIDGETS;
  }
}

export function saveHomeWidgets(next) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HOME_WIDGETS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}
