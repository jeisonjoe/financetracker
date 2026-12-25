"use client";

import { useEffect, useMemo, useRef } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import { cFormat } from "@/app/utils/currencyFormat";
import { formatShortDate } from "@/app/utils/dateBounds";
import { AM_COLORS, createAmChartsRoot, createAmTooltip } from "./AmChartsTheme";

export default function DebtTimelineChart({
  history = [],
  currency = "INR",
  height = 150,
}) {
  const chartRef = useRef(null);

  const chartData = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];

    const chronological = [...history]
      .filter((h) => h.date || h.createdAt)
      .sort(
        (a, b) =>
          new Date(a.date || a.createdAt).getTime() -
          new Date(b.date || b.createdAt).getTime()
      );

    let running = 0;
    return chronological.map((h) => {
      const role = h.role || h.type;
      const amt = Number(h.amount) || 0;
      const settled = Boolean(h.settled);

      if (role === "lent" && !settled) running += amt;
      else if (role === "borrowed" && !settled) running -= amt;
      else if (role === "settlement") running -= amt;

      const dateRaw = h.date || h.createdAt;
      const ts = new Date(dateRaw).getTime();
      const roleLabel =
        role === "settlement" ? "Settled" : role === "lent" ? "Lent" : "Borrowed";

      return {
        date: Number.isNaN(ts) ? Date.now() : ts,
        balance: Math.round(running * 100) / 100,
        eventLabel: `${formatShortDate(dateRaw)} · ${roleLabel} ${cFormat(amt, {
          currency,
          decimals: 0,
        })}`,
        note: h.note || "",
        person: h.person || "",
      };
    });
  }, [history, currency]);

  useEffect(() => {
    if (!chartRef.current || chartData.length < 2) return;

    const root = createAmChartsRoot(chartRef.current);
    if (!root) return;

    const chart = root.container.children.push(
      am5xy.XYChart.new(root, {
        panX: false,
        panY: false,
        wheelX: "none",
        wheelY: "none",
        paddingLeft: 0,
        paddingRight: 8,
        paddingTop: 8,
        paddingBottom: 0,
      })
    );

    const xRenderer = am5xy.AxisRendererX.new(root, {
      minGridDistance: 50,
    });
    xRenderer.grid.template.set("visible", false);
    xRenderer.labels.template.setAll({
      fill: AM_COLORS.inkFaint,
      fontSize: 10,
      fontFamily: "var(--font-inter, system-ui, sans-serif)",
    });

    const xAxis = chart.xAxes.push(
      am5xy.DateAxis.new(root, {
        baseInterval: { timeUnit: "day", count: 1 },
        renderer: xRenderer,
        tooltip: am5.Tooltip.new(root, { forceHidden: true }),
      })
    );

    const yRenderer = am5xy.AxisRendererY.new(root, {
      minGridDistance: 28,
    });
    yRenderer.grid.template.setAll({
      stroke: AM_COLORS.grid,
      strokeOpacity: 0.05,
    });
    yRenderer.labels.template.setAll({
      fill: AM_COLORS.inkFaint,
      fontSize: 10,
      fontFamily: "var(--font-inter, system-ui, sans-serif)",
    });

    const yAxis = chart.yAxes.push(
      am5xy.ValueAxis.new(root, {
        renderer: yRenderer,
        numberFormat: "#a",
      })
    );

    // Zero baseline
    const zeroRange = yAxis.createAxisRange(yAxis.makeDataItem({ value: 0 }));
    zeroRange.get("grid").setAll({
      stroke: AM_COLORS.inkSubtle,
      strokeWidth: 1,
      strokeOpacity: 0.4,
      strokeDasharray: [3, 3],
      visible: true,
    });

    const lastBalance = chartData[chartData.length - 1]?.balance ?? 0;
    const lineColor = lastBalance >= 0 ? AM_COLORS.green : AM_COLORS.accent;

    const series = chart.series.push(
      am5xy.SmoothedXLineSeries.new(root, {
        name: "Running Balance",
        xAxis,
        yAxis,
        valueYField: "balance",
        valueXField: "date",
        stroke: lineColor,
        fill: lineColor,
        tooltip: createAmTooltip(root, currency),
      })
    );

    series.strokes.template.setAll({
      strokeWidth: 2,
    });
    series.fills.template.setAll({
      fillOpacity: 0.12,
      visible: true,
    });

    series.bullets.push(() =>
      am5.Bullet.new(root, {
        sprite: am5.Circle.new(root, {
          radius: 3.5,
          fill: lineColor,
          stroke: AM_COLORS.surface,
          strokeWidth: 1.5,
        }),
      })
    );

    series.get("tooltip").label.set(
      "text",
      `[#a1a1aa]{eventLabel}[/]\n[#e6e6ea]Balance: {valueY.formatNumber('#,###')} ${currency}[/]`
    );

    const cursor = chart.set(
      "cursor",
      am5xy.XYCursor.new(root, {
        behavior: "none",
        xAxis,
      })
    );
    cursor.lineY.set("visible", false);
    cursor.lineX.setAll({
      stroke: AM_COLORS.inkSubtle,
      strokeOpacity: 0.35,
      strokeDasharray: [2, 2],
    });

    series.data.setAll(chartData);
    series.appear(450);
    chart.appear(500, 80);

    return () => {
      root.dispose();
    };
  }, [chartData, currency]);

  if (chartData.length < 2) return null;

  const latestBalance = chartData[chartData.length - 1]?.balance ?? 0;

  return (
    <div className="p-3 bg-surface rounded-xl border border-line-faint flex flex-col gap-2">
      <div className="flex items-center justify-between text-[11px] px-0.5">
        <span className="text-ink-subtle">Running net balance</span>
        <span
          className={`font-medium tabular-nums ${
            latestBalance > 0
              ? "text-green-100"
              : latestBalance < 0
              ? "text-red-100"
              : "text-ink-muted"
          }`}
        >
          {latestBalance > 0 ? "+" : latestBalance < 0 ? "-" : ""}
          {cFormat(Math.abs(latestBalance), { currency, decimals: 0 })}
        </span>
      </div>
      <div style={{ height: `${height}px` }} className="w-full relative">
        <div ref={chartRef} className="w-full h-full" />
      </div>
    </div>
  );
}
