"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5percent from "@amcharts/amcharts5/percent";
import { BiChevronLeft, BiLayer } from "react-icons/bi";
import RenderIcon from "@/app/components/RenderIcon";
import { cFormat } from "@/app/utils/currencyFormat";
import {
  AM_COLORS,
  createAmChartsRoot,
  createAmTooltip,
  resolveCategoryColor,
} from "./AmChartsTheme";

export default function CategoryDrilldownChart({
  categories = [],
  currency = "INR",
  height = 290,
  highlightedName = null,
  onHoverCategory = null,
  showPills = true,
  showSegmentedBar = true,
}) {
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const [selectedParentName, setSelectedParentName] = useState(null);
  const [hoveredItem, setHoveredItem] = useState(null);

  // Active category context
  const selectedParent = useMemo(() => {
    if (!selectedParentName) return null;
    return categories.find((c) => c.name === selectedParentName) || null;
  }, [categories, selectedParentName]);

  const { displayItems, totalAmount, title, isDrilldown } = useMemo(() => {
    if (selectedParent) {
      // Viewing subcategories for selected parent
      const subs = (selectedParent.subcategories || []).filter((s) => (s.spent || 0) > 0);
      const subTotal = subs.reduce((sum, s) => sum + (s.spent || 0), 0);
      const unassigned = Math.max(0, (selectedParent.spent || 0) - subTotal);

      const items = subs.map((s, idx) => {
        const hex = resolveCategoryColor(s.color, idx);
        return {
          name: s.name,
          icon: s.icon || selectedParent.icon || null,
          spent: s.spent || 0,
          hex,
          color: am5.color(hex),
        };
      });

      if (unassigned > 0 || items.length === 0) {
        const hex = resolveCategoryColor(selectedParent.color, items.length);
        items.push({
          name: items.length > 0 ? "General / Direct" : selectedParent.name,
          icon: selectedParent.icon || null,
          spent: unassigned > 0 ? unassigned : selectedParent.spent || 0,
          hex,
          color: am5.color(hex),
        });
      }

      const total = items.reduce((sum, i) => sum + i.spent, 0);

      return {
        isDrilldown: true,
        title: selectedParent.name,
        totalAmount: total,
        displayItems: items,
      };
    }

    // Top-level parent categories
    const valid = categories.filter((c) => (c.spent || 0) > 0);
    const top = valid.slice(0, 8);
    const other = valid.slice(8);

    const items = top.map((c, idx) => {
      const hex = resolveCategoryColor(c.color, idx);
      return {
        name: c.name,
        icon: c.icon || null,
        spent: c.spent || 0,
        topMerchant: c.topMerchant || null,
        hex,
        color: am5.color(hex),
        hasSubcategories: Array.isArray(c.subcategories) && c.subcategories.length > 0,
      };
    });

    if (other.length > 0) {
      const otherSpent = other.reduce((sum, c) => sum + (c.spent || 0), 0);
      const otherHex = "#94a3b8";
      items.push({
        name: "Other Categories",
        icon: null,
        spent: otherSpent,
        hex: otherHex,
        color: am5.color(otherHex),
        hasSubcategories: false,
      });
    }

    const total = items.reduce((sum, i) => sum + i.spent, 0);

    return {
      isDrilldown: false,
      title: "All Categories",
      totalAmount: total,
      displayItems: items,
    };
  }, [categories, selectedParent]);

  useEffect(() => {
    if (!chartRef.current || displayItems.length === 0 || totalAmount === 0) return;

    const root = createAmChartsRoot(chartRef.current);
    if (!root) return;

    const chart = root.container.children.push(
      am5percent.PieChart.new(root, {
        layout: root.verticalLayout,
        innerRadius: am5.percent(64),
        radius: am5.percent(96),
        paddingTop: 0,
        paddingBottom: 0,
        paddingLeft: 0,
        paddingRight: 0,
      })
    );

    const series = chart.series.push(
      am5percent.PieSeries.new(root, {
        valueField: "spent",
        categoryField: "name",
        alignLabels: false,
        radius: am5.percent(96),
        innerRadius: am5.percent(64),
        tooltip: createAmTooltip(root, currency),
      })
    );

    // Hide outer callout labels for clean modern minimalist look
    series.labels.template.set("visible", false);
    series.ticks.template.set("visible", false);

    // Slices styling and interactions
    series.slices.template.setAll({
      strokeWidth: 2,
      stroke: AM_COLORS.surfaceElevated,
      cornerRadius: 4,
      templateField: "sliceSettings",
      interactive: true,
      cursorOverStyle: "pointer",
    });

    // Custom colors & slice settings
    const data = displayItems.map((item) => ({
      name: item.name,
      spent: item.spent,
      topMerchantLine: item.topMerchant ? `\nTop: ${item.topMerchant}` : "",
      sliceSettings: {
        fill: item.color,
      },
    }));

    // Tooltip format
    series.slices.template.set(
      "tooltipText",
      "[#a1a1aa]{category}[/]\n[#e6e6ea]{value.formatNumber('#,###')} " +
        currency +
        "[/] [#c8c8cf]({valuePercentTotal.formatNumber('0.0')}%)[/][#a1a1aa]{topMerchantLine}[/]"
    );

    // Click slice to drilldown
    series.slices.template.events.on("click", (ev) => {
      const clickedName = ev.target.dataItem?.dataContext?.name;
      if (!isDrilldown && clickedName) {
        const found = categories.find((c) => c.name === clickedName);
        if (found && Array.isArray(found.subcategories) && found.subcategories.length > 0) {
          setSelectedParentName(clickedName);
        }
      }
    });

    seriesRef.current = series;

    // Hover slice to update center readout
    series.slices.template.events.on("pointerover", (ev) => {
      const context = ev.target.dataItem?.dataContext;
      if (context) {
        setHoveredItem({
          name: context.name,
          spent: context.spent,
          pct: totalAmount > 0 ? Math.round((context.spent / totalAmount) * 100) : 0,
        });
        if (onHoverCategory) onHoverCategory(context.name);
      }
    });

    series.slices.template.events.on("pointerout", () => {
      setHoveredItem(null);
      if (onHoverCategory) onHoverCategory(null);
    });

    series.data.setAll(data);
    series.appear(600, 100);

    return () => {
      seriesRef.current = null;
      root.dispose();
    };
  }, [displayItems, totalAmount, currency, isDrilldown, categories]);

  // Sync external highlightedName with slice active/dim state
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;
    series.slices.each((slice) => {
      const name = slice.dataItem?.dataContext?.name;
      if (!highlightedName) {
        slice.set("fillOpacity", 1);
        slice.set("shiftRadius", 0);
      } else if (name === highlightedName) {
        slice.set("fillOpacity", 1);
        slice.set("shiftRadius", 6);
      } else {
        slice.set("fillOpacity", 0.35);
        slice.set("shiftRadius", 0);
      }
    });
  }, [highlightedName]);

  if (!categories || categories.length === 0 || totalAmount === 0) {
    return (
      <div
        style={{ height: `${height}px` }}
        className="w-full flex flex-col items-center justify-center text-xs text-ink-subtle"
      >
        <span>No category spending data for this period</span>
      </div>
    );
  }

  const activeItem = useMemo(() => {
    if (hoveredItem) {
      const matched = displayItems.find((i) => i.name === hoveredItem.name);
      return { ...hoveredItem, icon: matched?.icon || null, hex: matched?.hex || null };
    }
    if (highlightedName) {
      const matched = displayItems.find((i) => i.name === highlightedName);
      if (matched) {
        return {
          name: matched.name,
          spent: matched.spent,
          pct: totalAmount > 0 ? Math.round((matched.spent / totalAmount) * 100) : 0,
          icon: matched.icon || null,
          hex: matched.hex || null,
        };
      }
    }
    return null;
  }, [hoveredItem, highlightedName, displayItems, totalAmount]);

  const centerDisplayTitle = activeItem?.name || title;
  const centerDisplayAmount = activeItem?.spent ?? totalAmount;

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Drilldown Back Navigation */}
      {isDrilldown && (
        <div className="flex items-center justify-between pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedParentName(null);
              setHoveredItem(null);
            }}
            className="flex items-center gap-1 text-xs text-ink-secondary hover:text-ink-primary font-medium px-2 py-1 rounded-lg bg-surface-hover transition-colors cursor-pointer"
          >
            <BiChevronLeft size={16} />
            <span>All Categories</span>
          </button>
          <span className="text-xs text-ink-subtle font-medium truncate max-w-[180px]">
            {selectedParentName}
          </span>
        </div>
      )}

      {/* Donut Chart Container */}
      <div style={{ height: `${height}px` }} className="w-full relative flex items-center justify-center">
        <div ref={chartRef} className="w-full h-full" />

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4 gap-0.5">
          {activeItem?.icon && (
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center mb-0.5"
              style={{
                backgroundColor: activeItem.hex ? `${activeItem.hex}20` : undefined,
                color: activeItem.hex || undefined,
              }}
            >
              <RenderIcon icon={activeItem.icon} name={activeItem.name} props={{ className: "text-xs" }} />
            </span>
          )}
          <span className="text-[11px] text-ink-subtle font-normal truncate max-w-[130px]">
            {centerDisplayTitle}
          </span>
          <span className="text-base sm:text-lg font-semibold text-ink-primary tabular-nums leading-tight">
            {cFormat(centerDisplayAmount, { currency })}
          </span>
          {activeItem && (
            <span className="text-[11px] text-ink-muted tabular-nums">
              {activeItem.pct}% of total
            </span>
          )}
        </div>
      </div>

      {/* Cashew-style Horizontal Segmented Allocation Bar */}
      {showSegmentedBar && displayItems.length > 0 && (
        <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-0.5 bg-tint p-0.5">
          {displayItems.map((item) => {
            const pct = totalAmount > 0 ? (item.spent / totalAmount) * 100 : 0;
            if (pct <= 0) return null;
            const isDimmed = (hoveredItem?.name || highlightedName) && (hoveredItem?.name || highlightedName) !== item.name;
            const canDrill = !isDrilldown && item.hasSubcategories;
            return (
              <button
                key={item.name}
                type="button"
                title={`${item.name}: ${cFormat(item.spent, { currency })} (${Math.round(pct)}%)`}
                onMouseEnter={() => {
                  setHoveredItem({ name: item.name, spent: item.spent, pct: Math.round(pct) });
                  if (onHoverCategory) onHoverCategory(item.name);
                }}
                onMouseLeave={() => {
                  setHoveredItem(null);
                  if (onHoverCategory) onHoverCategory(null);
                }}
                onClick={() => {
                  if (canDrill) {
                    setSelectedParentName(item.name);
                    setHoveredItem(null);
                  }
                }}
                style={{
                  width: `${Math.max(pct, 1.5)}%`,
                  backgroundColor: item.hex,
                  opacity: isDimmed ? 0.3 : 1,
                }}
                className={`h-full first:rounded-l-full last:rounded-r-full transition-opacity duration-150 ${
                  canDrill ? "cursor-pointer" : "cursor-default"
                }`}
              />
            );
          })}
        </div>
      )}

      {/* Category Pills Breakdown */}
      {showPills && (
        <div className="flex flex-wrap gap-1.5 pt-1 max-h-[96px] overflow-y-auto thin-scrollbar">
          {displayItems.map((item) => {
            const pct = totalAmount > 0 ? Math.round((item.spent / totalAmount) * 100) : 0;
            const isClickable = !isDrilldown && item.hasSubcategories;

            return (
              <button
                key={item.name}
                type="button"
                disabled={!isClickable}
                onClick={() => {
                  if (isClickable) {
                    setSelectedParentName(item.name);
                    setHoveredItem(null);
                  }
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-colors ${
                  isClickable
                    ? "bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-ink-secondary cursor-pointer"
                    : "bg-surface-elevated/40 text-ink-muted cursor-default border border-line-subtle/50"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.hex }}
                />
                <span className="truncate max-w-[110px]">{item.name}</span>
                <span className="text-ink-subtle font-normal">{pct}%</span>
                {isClickable && (
                  <BiLayer size={12} className="text-ink-subtle shrink-0 ml-0.5" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
