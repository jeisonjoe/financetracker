"use client";

import * as am5 from "@amcharts/amcharts5";
import am5themes_Animated from "@amcharts/amcharts5/themes/Animated";
import am5themes_Dark from "@amcharts/amcharts5/themes/Dark";
import { cFormat } from "@/app/utils/currencyFormat";
import {
  CATEGORY_PALETTE_HEX,
  resolveCategoryHex,
} from "@/app/utils/categoryVisuals";

/**
 * Standard FinTrack color palette for amCharts 5 (sourced from categoryVisuals.js)
 */
export const AM_PALETTE_HEX = CATEGORY_PALETTE_HEX;

export const AM_PALETTE = AM_PALETTE_HEX.map((hex) => am5.color(hex));

export function resolveCategoryColor(color, index = 0) {
  return resolveCategoryHex(color, index);
}

export const AM_COLORS = {
  get accent() {
    return am5.color(isLightThemeActive() ? "#52525b" : "#a1a1aa");
  },
  get green() {
    return am5.color(isLightThemeActive() ? "#2e6f52" : "#4ade80");
  },
  get sky() {
    return am5.color(isLightThemeActive() ? "#0284c7" : "#38bdf8");
  },
  get inkPrimary() {
    return am5.color(isLightThemeActive() ? "#111827" : "#e6e6ea");
  },
  get inkSecondary() {
    return am5.color(isLightThemeActive() ? "#1f2937" : "#c8c8cf");
  },
  get inkMuted() {
    return am5.color(isLightThemeActive() ? "#4b5563" : "#9696a2");
  },
  get inkSubtle() {
    return am5.color(isLightThemeActive() ? "#6b7280" : "#7c7c88");
  },
  get grid() {
    return am5.color(isLightThemeActive() ? "#111827" : "#ffffff");
  },
  get surfaceElevated() {
    return am5.color(isLightThemeActive() ? "#ffffff" : "#18181b");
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
    fill: am5.color(light ? "#f9f9f7" : "#18181b"),
    fillOpacity: 0.98,
    stroke: am5.color(light ? "#cbd5e1" : "#3f3f46"),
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
