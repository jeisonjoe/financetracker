"use client";

import { useState } from "react";
import Link from "next/link";
import RenderIcon from "@/app/components/RenderIcon";
import { cFormat } from "@/app/utils/currencyFormat";
import CategoryDrilldownChart from "./CategoryDrilldownChart";
import { resolveCategoryColor } from "./AmChartsTheme";

/**
 * Cashew-inspired category spending/income presentation:
 * - Interactive donut chart using each category's own color
 * - Horizontal segmented allocation bar
 * - Tactile category rows with colored circular icon badges, transaction counts,
 *   proportional colored bars, budget pacing, and bidirectional chart hover sync.
 */
export default function CashewCategoryBreakdown({
  categories = [],
  currency = "INR",
  chartHeight = 220,
  maxItems = null,
  pace = null,
  showSubcategories = true,
  showChart = true,
  compact = false,
  onSelectCategory = null,
  onSelectSubcategory = null,
  linkHref = null,
  footerLink = null,
}) {
  const [hoveredName, setHoveredName] = useState(null);

  const visibleCategories = maxItems ? categories.slice(0, maxItems) : categories;
  const totalCycleDays = (pace?.daysElapsed || 1) + (pace?.daysRemaining || 1);
  const timeElapsedPercent = Math.round(
    ((pace?.daysElapsed || 1) / Math.max(1, totalCycleDays)) * 100
  );

  return (
    <div
      className={
        compact
          ? "grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1"
          : "flex flex-col gap-4"
      }
    >
      {showChart && (
        <div
          className={
            compact
              ? "sm:col-span-5 flex flex-col items-center justify-center gap-2"
              : ""
          }
        >
          <CategoryDrilldownChart
            categories={categories}
            currency={currency}
            height={chartHeight}
            highlightedName={hoveredName}
            onHoverCategory={setHoveredName}
            showPills={false}
            showSegmentedBar={!compact}
          />
          {compact && categories[0] && (
            <p className="text-[11px] text-ink-subtle text-center leading-snug px-2">
              {categories.length} active ·{" "}
              <span className="text-ink-secondary font-medium">
                {categories[0].name}
              </span>{" "}
              leads ({categories[0].sharePercent}%)
            </p>
          )}
        </div>
      )}

      <div
        className={`flex flex-col ${
          compact
            ? `${showChart ? "sm:col-span-7" : "sm:col-span-12"} divide-y divide-line-faint`
            : "gap-2"
        }`}
      >
        {visibleCategories.map((cat, idx) => {
          const hex = resolveCategoryColor(cat.color, idx);
          const hasBudget = (cat.budget || 0) > 0;
          const fillPct = hasBudget ? cat.budgetPercent : cat.sharePercent;
          const isPacingFast =
            hasBudget && !cat.overBudget && cat.budgetPercent > timeElapsedPercent + 15;

          const barColor = cat.overBudget
            ? "#ef4444"
            : isPacingFast
            ? "#f59e0b"
            : hex;

          const isHighlighted = hoveredName === cat.name;
          const isDimmed = hoveredName && !isHighlighted;
          const txnCount = cat.count || 0;

          const rowContent = (
            <>
              <div className={`flex items-center ${compact ? "gap-2.5" : "gap-3"}`}>
                {/* Cashew colored circular icon badge */}
                <div
                  className={`${compact ? "w-7 h-7" : "w-9 h-9"} rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105`}
                  style={{
                    backgroundColor: `${hex}1f`,
                    color: hex,
                  }}
                >
                  <RenderIcon
                    icon={cat.icon}
                    name={cat.name}
                    props={{ className: compact ? "text-sm" : "text-base" }}
                  />
                </div>

                {/* Title, count & budget meta + Amount & Share */}
                <div className={`flex-1 min-w-0 flex flex-col ${compact ? "gap-1" : "gap-1.5"}`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs sm:text-sm font-medium text-ink-primary truncate">
                        {cat.name}
                      </span>
                      {cat.overBudget && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-red-10 text-red-100 shrink-0">
                          Over budget
                        </span>
                      )}
                      {isPacingFast && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-10 text-amber-100 shrink-0">
                          Pacing fast
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
                      <span className="text-xs sm:text-sm font-semibold text-ink-primary">
                        {cFormat(cat.spent, { currency })}
                      </span>
                      <span className="text-[11px] text-ink-subtle">
                        {cat.sharePercent}%
                      </span>
                    </div>
                  </div>

                  {/* Proportional colored bar */}
                  <div className="w-full h-1.5 rounded-full bg-tint overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(2, Math.min(100, fillPct || 0))}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  {/* Secondary meta line: tx count & budget remaining */}
                  {(!compact || hasBudget) && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-ink-subtle">
                      <span>
                        {txnCount > 0
                          ? `${txnCount} ${txnCount === 1 ? "transaction" : "transactions"}`
                          : `${cat.sharePercent}% of total`}
                      </span>
                      {hasBudget && (
                        <span className="tabular-nums">
                          {cat.overBudget
                            ? `${cFormat(cat.spent - (cat.effectiveBudget || cat.budget), { currency })} over`
                            : `${cFormat((cat.effectiveBudget || cat.budget) - cat.spent, { currency })} left of ${cFormat(cat.effectiveBudget || cat.budget, { currency })}`}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Subcategories Breakdown (active non-zero spend only) */}
              {showSubcategories &&
                cat.subcategories?.some((s) => (s.spent || 0) > 0) && (
                  <div className="flex flex-col pl-4 ml-4 mt-1 gap-1.5 border-l border-line-faint">
                    {cat.subcategories
                      .filter((s) => (s.spent || 0) > 0)
                      .slice(0, 4)
                      .map((sub) => {
                    const subShare =
                      cat.spent > 0 ? Math.round((sub.spent / cat.spent) * 100) : 0;
                    return (
                      <div
                        key={sub.name}
                        onClick={(e) => {
                          if (onSelectSubcategory) {
                            e.stopPropagation();
                            onSelectSubcategory(cat.name, sub.name);
                          }
                        }}
                        className="flex flex-col gap-1 text-[11px] text-ink-subtle hover:text-ink-primary transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate flex items-center gap-1.5">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: hex }}
                            />
                            <span className="truncate">{sub.name}</span>
                          </span>
                          <span className="tabular-nums text-ink-muted shrink-0">
                            {cFormat(sub.spent, { currency })} ({subShare}%)
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-tint overflow-hidden">
                          <div
                            className="h-full rounded-full opacity-75"
                            style={{
                              width: `${Math.max(2, Math.min(100, subShare))}%`,
                              backgroundColor: hex,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );

          const sharedClassName = `group flex flex-col gap-1.5 ${
            compact ? "px-2 py-1.5" : "p-2.5"
          } rounded-xl transition-all duration-150 cursor-pointer ${
            isHighlighted ? "bg-surface-hover/80" : "hover:bg-surface"
          } ${isDimmed ? "opacity-65" : "opacity-100"}`;

          if (linkHref && !onSelectCategory) {
            return (
              <Link
                key={cat.name}
                href={typeof linkHref === "function" ? linkHref(cat) : linkHref}
                onMouseEnter={() => setHoveredName(cat.name)}
                onMouseLeave={() => setHoveredName(null)}
                className={sharedClassName}
                title={`Inspect ${cat.name}`}
              >
                {rowContent}
              </Link>
            );
          }

          return (
            <div
              key={cat.name}
              onClick={() => onSelectCategory && onSelectCategory(cat.name, cat, hex)}
              onMouseEnter={() => setHoveredName(cat.name)}
              onMouseLeave={() => setHoveredName(null)}
              className={sharedClassName}
            >
              {rowContent}
            </div>
          );
        })}
      </div>

      {footerLink}
    </div>
  );
}
