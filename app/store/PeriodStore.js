import { create } from "zustand";

const PERIOD_STORAGE_KEY = "fintrack_global_period";

export const usePeriodStore = create((set) => ({
  period: "this_month",
  setPeriod: (period) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(PERIOD_STORAGE_KEY, period);
      } catch {
        // ignore storage errors
      }
    }
    set({ period });
  },
  hydrate: () => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(PERIOD_STORAGE_KEY);
      if (saved) set({ period: saved });
    } catch {
      // ignore storage errors
    }
  },
}));

export function useGlobalPeriod() {
  const period = usePeriodStore((state) => state.period);
  const setPeriod = usePeriodStore((state) => state.setPeriod);
  return { period, setPeriod };
}
