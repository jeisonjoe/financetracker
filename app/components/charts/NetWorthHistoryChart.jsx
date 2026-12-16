"use client";

import { useEffect, useRef } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import { cFormat } from "@/app/utils/currencyFormat";
import { AM_COLORS, createAmChartsRoot, createAmTooltip } from "./AmChartsTheme";

export default function NetWorthHistoryChart({
  data = [],
  currency = "INR",
  height = 180,
}) {
  const chartRef = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !data || data.length === 0) return;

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
        paddingTop: 10,
        paddingBottom: 0,
      })
    );

    const chartData = data.map((d) => ({
      label: d.label,
      netWorth: Number(d.netWorth) || 0,
    }));

    const xRenderer = am5xy.AxisRendererX.new(root, {
      minGridDistance: 30,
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
    xAxis.data.setAll(chartData);

    const yRenderer = am5xy.AxisRendererY.new(root, {});
    yRenderer.grid.template.setAll({
      stroke: AM_COLORS.grid,
      strokeOpacity: 0.05,
    });
    yRenderer.labels.template.setAll({
      fill: AM_COLORS.inkSubtle,
      fontSize: 10,
      fontFamily: "var(--font-inter, system-ui, sans-serif)",
    });

    const yAxis = chart.yAxes.push(
      am5xy.ValueAxis.new(root, {
        renderer: yRenderer,
      })
    );

    const series = chart.series.push(
      am5xy.SmoothedXLineSeries.new(root, {
        name: "Net Worth",
        xAxis,
        yAxis,
        valueYField: "netWorth",
        categoryXField: "label",
        stroke: AM_COLORS.green,
        fill: AM_COLORS.green,
      })
    );

    series.strokes.template.setAll({ strokeWidth: 2 });
    series.fills.template.setAll({
      visible: true,
      fillOpacity: 0.14,
    });
    series.bullets.push(() =>
      am5.Bullet.new(root, {
        sprite: am5.Circle.new(root, {
          radius: 3.5,
          fill: AM_COLORS.green,
        }),
      })
    );
    series.set("tooltip", createAmTooltip(root, currency));
    series.tooltipText = `Net Worth: [bold]${cFormat(0, { currency, decimals: 0 }).replace("0", "{valueY}")}[/]`;
    series.data.setAll(chartData);

    chart.set(
      "cursor",
      am5xy.XYCursor.new(root, {
        behavior: "none",
        xAxis,
      })
    );

    return () => {
      root.dispose();
    };
  }, [data, currency]);

  if (!data || data.length === 0) {
    return (
      <div
        style={{ height }}
        className="w-full flex items-center justify-center text-xs text-ink-subtle"
      >
        No net worth history yet
      </div>
    );
  }

  return <div ref={chartRef} style={{ width: "100%", height }} />;
}
