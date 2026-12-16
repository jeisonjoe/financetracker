"use client";

import { useEffect, useRef } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import { cFormat } from "@/app/utils/currencyFormat";
import { AM_COLORS, createAmChartsRoot, createAmTooltip } from "./AmChartsTheme";

export default function MonthlyTrajectoryChart({
  data = [],
  currency = "INR",
  height = 220,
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
        layout: root.verticalLayout,
      })
    );

    const chartData = data.map((d) => ({
      label: d.label,
      income: Number(d.income) || 0,
      expense: Number(d.expense) || 0,
      net: Number(d.net) || 0,
      savingsRate: Number(d.savingsRate) || 0,
    }));

    const xRenderer = am5xy.AxisRendererX.new(root, {
      minGridDistance: 30,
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
        min: 0,
        renderer: yRenderer,
      })
    );

    const makeBarSeries = (name, field, color) => {
      const series = chart.series.push(
        am5xy.ColumnSeries.new(root, {
          name,
          xAxis,
          yAxis,
          valueYField: field,
          categoryXField: "label",
          clustered: true,
        })
      );
      series.columns.template.setAll({
        fill: color,
        strokeOpacity: 0,
        cornerRadiusTL: 4,
        cornerRadiusTR: 4,
        width: am5.percent(70),
        tooltipText: `{name}: [bold]${cFormat(0, { currency, decimals: 0 }).replace("0", "{valueY}")}[/]`,
      });
      series.set("tooltip", createAmTooltip(root));
      series.data.setAll(chartData);
      return series;
    };

    makeBarSeries("Income", "income", AM_COLORS.green);
    makeBarSeries("Expense", "expense", AM_COLORS.accent);

    const netSeries = chart.series.push(
      am5xy.LineSeries.new(root, {
        name: "Net Savings",
        xAxis,
        yAxis,
        valueYField: "net",
        categoryXField: "label",
        stroke: AM_COLORS.sky,
      })
    );
    netSeries.strokes.template.setAll({
      strokeWidth: 2,
    });
    netSeries.bullets.push(() =>
      am5.Bullet.new(root, {
        sprite: am5.Circle.new(root, {
          radius: 3.5,
          fill: AM_COLORS.sky,
        }),
      })
    );
    netSeries.set("tooltip", createAmTooltip(root));
    netSeries.data.setAll(chartData);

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
        No multi-month data available yet
      </div>
    );
  }

  return <div ref={chartRef} style={{ width: "100%", height }} />;
}
