"use client";

import { useEffect, useRef } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import { cFormat } from "@/app/utils/currencyFormat";
import { AM_COLORS, createAmChartsRoot, createAmTooltip, isLightThemeActive } from "./AmChartsTheme";

export default function CashflowBarChart({
  dailyTrend = [],
  currency = "INR",
  height = 140,
  dailyAllowance = 0,
  onHoverDay = null,
}) {
  const chartRef = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !dailyTrend || dailyTrend.length === 0) return;

    const root = createAmChartsRoot(chartRef.current);
    if (!root) return;

    const chart = root.container.children.push(
      am5xy.XYChart.new(root, {
        panX: false,
        panY: false,
        wheelX: "none",
        wheelY: "none",
        paddingLeft: 0,
        paddingRight: 10,
        paddingTop: 12,
        paddingBottom: 0,
        layout: root.verticalLayout,
      })
    );

    const totalIncome = dailyTrend.reduce((s, d) => s + (Number(d.income) || 0), 0);
    const totalExpense = dailyTrend.reduce((s, d) => s + (Number(d.expense) || 0), 0);
    const todayIso = new Date().toISOString().slice(0, 10);

    let lastSyncedIndex = -1;
    dailyTrend.forEach((d, idx) => {
      if ((d.income || 0) > 0 || (d.expense || 0) > 0) lastSyncedIndex = idx;
    });

    const data = dailyTrend.map((d) => {
      const inc = Number(d.income) || 0;
      const exp = Number(d.expense) || 0;
      const incPct = totalIncome > 0 ? Math.round((inc / totalIncome) * 1000) / 10 : 0;
      const expPct = totalExpense > 0 ? Math.round((exp / totalExpense) * 1000) / 10 : 0;
      return {
        date: d.date,
        label: d.label || d.date,
        income: inc > 0 ? inc : null,
        expense: exp > 0 ? exp : null,
        rawIncome: inc,
        rawExpense: exp,
        incomeShare: `${incPct}%`,
        expenseShare: `${expPct}%`,
        topMerchantLine: d.topMerchant ? `\nTop: ${d.topMerchant}` : "",
      };
    });

    const nonZeroVals = dailyTrend
      .flatMap((d) => [d.income || 0, d.expense || 0])
      .filter((v) => v > 0)
      .sort((a, b) => a - b);
    const maxVal = nonZeroVals.length ? nonZeroVals[nonZeroVals.length - 1] : 0;
    const p75Val = nonZeroVals.length
      ? nonZeroVals[Math.floor(nonZeroVals.length * 0.75)]
      : 0;
    const useLogScale = maxVal > 5000 && p75Val > 0 && maxVal / p75Val >= 6;

    // Category X Axis
    const xRenderer = am5xy.AxisRendererX.new(root, {
      minGridDistance: 32,
      cellStartLocation: 0.15,
      cellEndLocation: 0.85,
    });
    xRenderer.grid.template.set("visible", false);
    xRenderer.labels.template.setAll({
      fill: AM_COLORS.inkSubtle,
      fontSize: 10,
      fontFamily: "var(--font-inter, system-ui, sans-serif)",
    });

    const xAxis = chart.xAxes.push(
      am5xy.CategoryAxis.new(root, {
        categoryField: "label",
        renderer: xRenderer,
      })
    );
    xAxis.data.setAll(data);

    // Value Y Axis
    const yRenderer = am5xy.AxisRendererY.new(root, {
      opposite: true,
    });
    yRenderer.grid.template.setAll({
      stroke: AM_COLORS.grid,
      strokeOpacity: 0.04,
    });
    yRenderer.labels.template.setAll({
      fill: AM_COLORS.inkSubtle,
      fontSize: 10,
      fontFamily: "var(--font-inter, system-ui, sans-serif)",
    });

    const yAxis = chart.yAxes.push(
      am5xy.ValueAxis.new(root, {
        renderer: yRenderer,
        numberFormat: "#a",
        logarithmic: useLogScale,
        ...(useLogScale ? { min: 10, extraMax: 0.1 } : { min: 0, extraMax: 0.12 }),
      })
    );

    const light = isLightThemeActive();
    const labelHex = light ? "#4b5563" : "#a1a1aa";
    const greenHex = light ? "#2e6f52" : "#4ade80";
    const redHex = light ? "#b84a4a" : "#d97777";
    const safeLimitHex = light ? "#0369a1" : "#38bdf8";

    // Subtle vertical marker at the last synced date separating future/no-data dates
    if (lastSyncedIndex >= 0 && lastSyncedIndex < data.length - 1) {
      const lastItem = data[lastSyncedIndex];
      const rangeDataItem = xAxis.makeDataItem({
        category: lastItem.label,
        endCategory: data[data.length - 1].label,
      });
      const range = xAxis.createAxisRange(rangeDataItem);
      range.get("axisFill")?.setAll({
        fill: AM_COLORS.inkSubtle,
        fillOpacity: 0.045,
        visible: true,
      });
      range.get("grid")?.setAll({
        stroke: AM_COLORS.inkSubtle,
        strokeDasharray: [3, 3],
        strokeOpacity: 0.45,
        visible: true,
      });
      range.get("label")?.setAll({
        text: lastItem.date === todayIso ? "Today" : "Last synced",
        fill: AM_COLORS.inkFaint || AM_COLORS.inkSubtle,
        fontSize: 9,
        location: 0,
        dy: -2,
        inside: true,
        centerY: am5.p100,
      });
    }

    // Horizontal reference line for daily safe budget limit
    const safeLimit = Number(dailyAllowance) || 0;
    if (safeLimit > 0) {
      const limitDataItem = yAxis.makeDataItem({ value: safeLimit });
      const limitRange = yAxis.createAxisRange(limitDataItem);
      limitRange.get("grid")?.setAll({
        stroke: am5.color(safeLimitHex),
        strokeDasharray: [4, 4],
        strokeOpacity: 0.55,
        strokeWidth: 1,
        visible: true,
      });
      limitRange.get("label")?.setAll({
        text: `Safe ${cFormat(safeLimit, { currency, decimals: 0 })}/d`,
        fill: am5.color(safeLimitHex),
        fontSize: 9,
        inside: true,
        centerY: am5.p100,
        dy: -2,
      });
    }

    // Income Column Series (Green)
    const incomeSeries = chart.series.push(
      am5xy.ColumnSeries.new(root, {
        name: "Income",
        xAxis: xAxis,
        yAxis: yAxis,
        valueYField: "income",
        categoryXField: "label",
        fill: AM_COLORS.green,
        stroke: AM_COLORS.green,
        clustered: true,
        tooltip: createAmTooltip(root, currency),
      })
    );

    incomeSeries.columns.template.setAll({
      cornerRadiusTL: 4,
      cornerRadiusTR: 4,
      width: am5.percent(70),
      fillOpacity: 0.85,
      strokeOpacity: 0,
    });

    incomeSeries.columns.template.states.create("hover", {
      fillOpacity: 1,
    });

    incomeSeries.get("tooltip").label.set(
      "text",
      `[${labelHex}]{categoryX} Income[/]\n[${greenHex}]{valueY.formatNumber('#,###')} ${currency}[/] [${labelHex}]({incomeShare} of period)[/]`
    );

    // Expense Column Series (Coral/Accent)
    const expenseSeries = chart.series.push(
      am5xy.ColumnSeries.new(root, {
        name: "Expense",
        xAxis: xAxis,
        yAxis: yAxis,
        valueYField: "expense",
        categoryXField: "label",
        fill: AM_COLORS.accent,
        stroke: AM_COLORS.accent,
        clustered: true,
        tooltip: createAmTooltip(root, currency),
      })
    );

    expenseSeries.columns.template.setAll({
      cornerRadiusTL: 4,
      cornerRadiusTR: 4,
      width: am5.percent(70),
      fillOpacity: 0.85,
      strokeOpacity: 0,
    });

    expenseSeries.columns.template.states.create("hover", {
      fillOpacity: 1,
    });

    expenseSeries.get("tooltip").label.set(
      "text",
      `[${labelHex}]{categoryX} Expense[/]\n[${redHex}]{valueY.formatNumber('#,###')} ${currency}[/] [${labelHex}]({expenseShare} of period)[/][${labelHex}]{topMerchantLine}[/]`
    );

    incomeSeries.data.setAll(data);
    expenseSeries.data.setAll(data);

    incomeSeries.appear(500);
    expenseSeries.appear(500);

    // Cursor
    const cursor = chart.set(
      "cursor",
      am5xy.XYCursor.new(root, {
        behavior: "none",
        xAxis: xAxis,
      })
    );
    cursor.lineY.set("visible", false);
    cursor.lineX.setAll({
      stroke: AM_COLORS.inkSubtle,
      strokeDasharray: [3, 3],
      strokeOpacity: 0.3,
    });

    if (onHoverDay) {
      cursor.events.on("cursormoved", () => {
        const position = cursor.getPrivate("positionX");
        if (typeof position !== "number") return;
        const idx = Math.round(position * (data.length - 1));
        const item = data[idx];
        if (item) {
          onHoverDay({
            label: item.label,
            income: item.rawIncome,
            expense: item.rawExpense,
          });
        }
      });
      cursor.events.on("cursorhidden", () => onHoverDay(null));
    }

    chart.appear(600, 100);

    return () => {
      root.dispose();
    };
  }, [dailyTrend, currency, dailyAllowance]);

  const resolvedHeight = typeof height === "number" ? `${height}px` : height;

  if (!dailyTrend || dailyTrend.length === 0) {
    return (
      <div
        style={{ height: resolvedHeight }}
        className="w-full flex items-center justify-center text-xs text-ink-subtle"
      >
        <span>No cashflow data available</span>
      </div>
    );
  }

  return (
    <div style={{ height: resolvedHeight }} className="w-full relative">
      <div ref={chartRef} className="w-full h-full" />
    </div>
  );
}
