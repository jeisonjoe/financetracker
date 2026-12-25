"use client";

import * as am5 from "@amcharts/amcharts5";
import am5themes_Animated from "@amcharts/amcharts5/themes/Animated";
import am5themes_Dark from "@amcharts/amcharts5/themes/Dark";
import { cFormat } from "@/app/utils/currencyFormat";

/**
 * Standard FinTrack color palette for amCharts 5
 */
export const AM_PALETTE_HEX = [
  "#38bdf8", // Sky
  "#4ade80", // Green
  "#fb923c", // Orange
  "#a78bfa", // Violet
  "#f472b6", // Pink
  "#facc15", // Yellow
  "#2dd4bf", // Teal
  "#e879f9", // Fuchsia
  "#94a3b8", // Slate
  "#818cf8", // Indigo
];

export const AM_PALETTE = AM_PALETTE_HEX.map((hex) => am5.color(hex));

export function resolveCategoryColor(color, index = 0) {
  if (typeof color === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color.trim())) {
    return color.trim();
  }
  return AM_PALETTE_HEX[index % AM_PALETTE_HEX.length];
}

export const AM_COLORS = {
  get accent() {
    return am5.color(isLightThemeActive() ? "#52525b" : "#a1a1aa");
  },
  get green() {
    return am5.color(isLightThemeActive() ? "#15803d" : "#4ade80");
  },
  get sky() {
    return am5.color(isLightThemeActive() ? "#0284c7" : "#38bdf8");
  },
  get inkPrimary() {
    return am5.color(isLightThemeActive() ? "#0f172a" : "#e6e6ea");
  },
  get inkSecondary() {
    return am5.color(isLightThemeActive() ? "#1e293b" : "#c8c8cf");
  },
  get inkMuted() {
    return am5.color(isLightThemeActive() ? "#3d403b" : "#9696a2");
  },
  get inkSubtle() {
    return am5.color(isLightThemeActive() ? "#4a4d47" : "#7c7c88");
  },
  get grid() {
    return am5.color(isLightThemeActive() ? "#141413" : "#ffffff");
  },
  get surfaceElevated() {
    return am5.color(isLightThemeActive() ? "#f6f5f1" : "#18181b");
  },
  get borderSubtle() {
    return am5.color(isLightThemeActive() ? "#e2e8f0" : "#27272a");
  },
};

export function isLightThemeActive() {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.theme === "light";
}

/**
 * Creates and configures a styled am5.Root for FinTrack charts
 */
export function createAmChartsRoot(container) {
  if (!container) return null;
  const root = am5.Root.new(container);

  const themes = [am5themes_Animated.new(root)];
  if (!isLightThemeActive()) {
    themes.push(am5themes_Dark.new(root));
  }
  root.setThemes(themes);

  // Remove watermark if present
  if (root._logo) {
    root._logo.dispose();
  }

  return root;
}

/**
 * Formats a tooltip in amCharts with consistent dark surface and border
 */
export function createAmTooltip(root, currency = "INR") {
  const light = isLightThemeActive();
  const tooltip = am5.Tooltip.new(root, {
    getFillFromSprite: false,
    autoTextColor: false,
  });

  tooltip.get("background").setAll({
    fill: am5.color(light ? "#ffffff" : "#18181b"),
    fillOpacity: 0.98,
    stroke: am5.color(light ? "#e2e8f0" : "#3f3f46"),
    strokeWidth: 1,
    cornerRadius: 8,
    shadowColor: am5.color("#000000"),
    shadowBlur: 10,
    shadowOpacity: light ? 0.12 : 0.35,
  });

  tooltip.label.setAll({
    fill: am5.color(light ? "#111827" : "#e6e6ea"),
    fontSize: 12,
    fontWeight: "500",
    fontFamily: "var(--font-inter, system-ui, sans-serif)",
  });

  return tooltip;
}
