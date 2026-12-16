"use client";

import { useEffect, useMemo, useRef } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import {
  AM_COLORS,
  createAmChartsRoot,
  createAmTooltip,
  isLightThemeActive,
  resolveCategoryColor,
} from "./AmChartsTheme";

export default function BudgetComparisonChart({
  categories = [],
  currency = "INR",
  height = 240,
}) {
  const chartRef = useRef(null);

  const { activeCategories, hasData } = useMemo(() => {
    const filtered = categories.filter((c) => {
      if (!c || c.name?.trim().toLowerCase() === "transfer") return false;
      const budget = Number(c.budget) || Number(c.monthly_budget) || 0;
      const spent = Number(c.spent) || 0;
      return budget > 0 || spent > 0;
    });

    // Prioritize categories with budgets first, then highest spend
    const sorted = [...filtered]
      .sort((a, b) => {
        const aBud = Number(a.effectiveBudget || a.budget || a.monthly_budget || 0) > 0 ? 1 : 0;
        const bBud = Number(b.effectiveBudget || b.budget || b.monthly_budget || 0) > 0 ? 1 : 0;
        if (aBud !== bBud) return bBud - aBud;
        return (Number(b.spent) || 0) - (Number(a.spent) || 0);
      })
      .slice(0, 6);

    if (sorted.length === 0) {
      return { activeCategories: [], hasData: false };
    }

    // Reverse so highest priority appears at the top of the horizontal Y-axis
    const data = sorted.reverse().map((c, idx) => {
      const budget = Number(c.effectiveBudget || c.budget || c.monthly_budget || 0);
      const spent = Number(c.spent || 0);
      const pct = budget > 0 ? Math.round((spent / budget) * 100) : null;

      let spentHex = resolveCategoryColor(c.color, idx);
      if (budget > 0) {
        if (spent > budget) {
          spentHex = "#ef4444";
        } else if (spent / budget >= 0.8) {
          spentHex = "#f59e0b";
        } else {
          spentHex = "#22c55e";
        }
      }

      return {
        category: c.name,
        budget,
        spent,
        pctLabel: pct !== null ? `${pct}% of cap` : "No cap set",
        spentSettings: {
          fill: am5.color(spentHex),
        },
      };
    });

    return { activeCategories: data, hasData: true };
  }, [categories]);

  useEffect(() => {
    if (!chartRef.current || !hasData || activeCategories.length === 0) return;

    const root = createAmChartsRoot(chartRef.current);
    if (!root) return;

    const light = isLightThemeActive();

    const chart = root.container.children.push(
      am5xy.XYChart.new(root, {
        panX: false,
        panY: false,
        wheelX: "none",
        wheelY: "none",
        paddingLeft: 0,
        paddingRight: 12,
        paddingTop: 4,
        paddingBottom: 0,
        layout: root.verticalLayout,
      })
    );

    // Horizontal Bullet Chart: Category on Y axis
    const yRenderer = am5xy.AxisRendererY.new(root, {
      minGridDistance: 20,
      cellStartLocation: 0.16,
      cellEndLocation: 0.84,
    });
    yRenderer.grid.template.set("visible", false);
    yRenderer.labels.template.setAll({
      fill: AM_COLORS.inkSecondary,
      fontSize: 11,
      fontFamily: "var(--font-inter, system-ui, sans-serif)",
      maxWidth: 96,
      oversizedBehavior: "truncate",
      paddingRight: 8,
    });

    const yAxis = chart.yAxes.push(
      am5xy.CategoryAxis.new(root, {
        categoryField: "category",
        renderer: yRenderer,
      })
    );
    yAxis.data.setAll(activeCategories);

    // Value on X axis
    const xRenderer = am5xy.AxisRendererX.new(root, {
      minGridDistance: 45,
    });
    xRenderer.grid.template.setAll({
      stroke: AM_COLORS.grid,
      strokeOpacity: light ? 0.08 : 0.05,
    });
    xRenderer.labels.template.setAll({
      fill: AM_COLORS.inkSubtle,
      fontSize: 10,
      fontFamily: "var(--font-inter, system-ui, sans-serif)",
    });

    const xAxis = chart.xAxes.push(
      am5xy.ValueAxis.new(root, {
        min: 0,
        renderer: xRenderer,
        numberFormat: "#a",
      })
    );

    // Background Budget Cap Bullet Track (overlaid, not clustered)
    const budgetSeries = chart.series.push(
      am5xy.ColumnSeries.new(root, {
        name: "Budget Cap",
        xAxis: xAxis,
        yAxis: yAxis,
        valueXField: "budget",
        categoryYField: "category",
        clustered: false,
        fill: am5.color(light ? "#e2e8f0" : "#27272a"),
        stroke: am5.color(light ? "#cbd5e1" : "#3f3f46"),
        tooltip: createAmTooltip(root, currency),
      })
    );

    budgetSeries.columns.template.setAll({
      height: am5.percent(78),
      cornerRadiusTL: 6,
      cornerRadiusTR: 6,
      cornerRadiusBL: 6,
      cornerRadiusBR: 6,
      fillOpacity: light ? 0.65 : 0.55,
      strokeWidth: 1,
      strokeOpacity: 0.7,
    });

    budgetSeries.get("tooltip").label.set(
      "text",
      "[#a1a1aa]{categoryY} Cap:[/] [#e6e6ea]{valueX.formatNumber('#,###')} " + currency + "[/]"
    );

    // Foreground Actual Spent Bullet Bar (slimmer, centered inside the cap track)
    const spentSeries = chart.series.push(
      am5xy.ColumnSeries.new(root, {
        name: "Actual Spent",
        xAxis: xAxis,
        yAxis: yAxis,
        valueXField: "spent",
        categoryYField: "category",
        clustered: false,
        tooltip: createAmTooltip(root, currency),
      })
    );

    spentSeries.columns.template.setAll({
      height: am5.percent(44),
      cornerRadiusTL: 5,
      cornerRadiusTR: 5,
      cornerRadiusBL: 5,
      cornerRadiusBR: 5,
      templateField: "spentSettings",
      strokeOpacity: 0,
      fillOpacity: 0.95,
    });

    spentSeries.get("tooltip").label.set(
      "text",
      "[#a1a1aa]{categoryY}:[/] [#e6e6ea]{valueX.formatNumber('#,###')} " +
        currency +
        "[/] [#a1a1aa]({pctLabel})[/]"
    );

    budgetSeries.data.setAll(activeCategories);
    spentSeries.data.setAll(activeCategories);

    budgetSeries.appear(450);
    spentSeries.appear(550);

    const cursor = chart.set(
      "cursor",
      am5xy.XYCursor.new(root, {
        behavior: "none",
        yAxis: yAxis,
      })
    );
    cursor.lineX.set("visible", false);
    cursor.lineY.setAll({
      stroke: AM_COLORS.inkSubtle,
      strokeDasharray: [3, 3],
      strokeOpacity: 0.25,
    });

    chart.appear(500, 80);

    return () => {
      root.dispose();
    };
  }, [activeCategories, hasData, currency]);

  if (!hasData) {
    return (
      <div
        style={{ height: `${height}px` }}
        className="w-full flex items-center justify-center text-xs text-ink-subtle"
      >
        <span>No category budgets or spend to compare</span>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Compact Legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-subtle px-0.5">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-tint border border-line shrink-0" />
          <span>Budget Cap</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 shrink-0" />
          <span>Within Cap</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 shrink-0" />
          <span>80%+</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-red-500 shrink-0" />
          <span>Over</span>
        </div>
      </div>

      <div style={{ height: `${height}px` }} className="w-full relative">
        <div ref={chartRef} className="w-full h-full" />
      </div>
    </div>
  );
}
