"use client";

import Link from "next/link";
import { BiChevronRight, BiTrendingUp } from "react-icons/bi";
import AggregationTransactionsPane from "@/app/(dashboard)/components/AggregationTransactionsPane";
import RenderIcon from "@/app/components/RenderIcon";
import { resolveCategoryColor } from "@/app/components/charts/AmChartsTheme";
import BudgetComparisonChart from "@/app/components/charts/BudgetComparisonChart";
import RunwayLineChart from "@/app/components/charts/RunwayLineChart";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import { cFormat } from "@/app/utils/currencyFormat";
import { getPeriodLabel } from "@/app/utils/dateBounds";

export default function BudgetsSidebar({
  plannedIncome,
  budgetSharePct,
  savingsSharePct,
  totalBudget,
  plannedSavings,
  liveFreeToAllocate,
  breakdown,
  chartMode,
  onChangeChartMode,
  analytics,
  period,
  currency,
}) {
  const { open } = useRhsSidebarStore();
  return (
    <div className="lg:col-span-4 flex flex-col gap-5">
      {/* Income Allocation Card */}
      <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-normal text-ink-secondary">
            Income Allocation
          </h2>
          <BiTrendingUp className="text-ink-subtle" size={17} />
        </div>

        {plannedIncome > 0 ? (
          <>
            <div className="w-full h-2.5 rounded-full bg-tint overflow-hidden flex">
              {budgetSharePct > 0 && (
                <div
                  className="h-full bg-ink-secondary transition-all duration-300"
                  style={{ width: `${budgetSharePct}%` }}
                />
              )}
              {savingsSharePct > 0 && (
                <div
                  className="h-full bg-green-100 transition-all duration-300"
                  style={{ width: `${savingsSharePct}%` }}
                />
              )}
            </div>

            <div className="flex flex-col gap-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-ink-body">
                  <span className="w-2 h-2 rounded-full bg-ink-secondary" />
                  Category Budgets
                </span>
                <span className="text-ink-secondary tabular-nums">
                  {cFormat(totalBudget, { currency })} ({budgetSharePct}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-ink-body">
                  <span className="w-2 h-2 rounded-full bg-green-100" />
                  Goal Savings
                </span>
                <span className="text-ink-secondary tabular-nums">
                  {cFormat(plannedSavings, { currency })} ({savingsSharePct}%)
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-line-faint">
                <span className="text-ink-subtle">Unallocated Margin</span>
                <span
                  className={`font-medium tabular-nums ${
                    liveFreeToAllocate < 0 ? "text-red-100" : "text-green-100"
                  }`}
                >
                  {cFormat(liveFreeToAllocate, { currency })}
                </span>
              </div>
            </div>

            {totalBudget === 0 && (
              <div className="rounded-xl bg-surface border border-line-faint p-3.5 text-xs text-ink-subtle flex flex-col gap-1.5">
                <span className="text-ink-body font-medium">
                  50 / 30 / 20 Reference
                </span>
                <div className="flex justify-between tabular-nums">
                  <span>Essentials (50%)</span>
                  <span>{cFormat(Math.round(plannedIncome * 0.5), { currency })}</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>Lifestyle (30%)</span>
                  <span>{cFormat(Math.round(plannedIncome * 0.3), { currency })}</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>Savings & Invest (20%)</span>
                  <span>{cFormat(Math.round(plannedIncome * 0.2), { currency })}</span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-3 text-xs sm:text-sm text-ink-subtle">
            <p>
              Add your expected monthly income in Planning to see how your
              category limits and savings goals fit inside your paycheck.
            </p>
            <Link
              href="/dashboard/planning"
              className="self-start px-3.5 py-1.5 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-body transition-colors"
            >
              Set Planned Income →
            </Link>
          </div>
        )}
      </div>

      {/* Budget vs Actual Comparison Chart Card */}
      {breakdown.length > 0 && (
        <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="flex flex-col min-w-0">
              <h2 className="text-base font-normal text-ink-secondary">
                {chartMode === "bars"
                  ? "Budget vs. Spent"
                  : chartMode === "line"
                  ? "Budget Burn Pace"
                  : "6-Month Budget History"}
              </h2>
              <span className="text-[11px] text-ink-subtle">
                {chartMode === "bars"
                  ? "Category caps compared against actual spending"
                  : chartMode === "line"
                  ? "Cumulative burn rate trajectory against safe linear runway"
                  : "Past monthly spending compared to your total budget cap"}
              </span>
            </div>

            <div className="flex items-center gap-1 bg-surface p-0.5 rounded-full border border-line-subtle text-xs shrink-0">
              <button
                type="button"
                onClick={() => onChangeChartMode("bars")}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === "bars"
                    ? "bg-tint-active text-ink-primary font-medium"
                    : "text-ink-muted hover:text-ink-secondary"
                }`}
              >
                Caps
              </button>
              <button
                type="button"
                onClick={() => onChangeChartMode("line")}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === "line"
                    ? "bg-tint-active text-ink-primary font-medium"
                    : "text-ink-muted hover:text-ink-secondary"
                }`}
              >
                Burn Pace
              </button>
              <button
                type="button"
                onClick={() => onChangeChartMode("history")}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === "history"
                    ? "bg-tint-active text-ink-primary font-medium"
                    : "text-ink-muted hover:text-ink-secondary"
                }`}
              >
                History
              </button>
            </div>
          </div>

          {chartMode === "bars" ? (
            <BudgetComparisonChart categories={breakdown} currency={currency} height={235} />
          ) : chartMode === "line" ? (
            <RunwayLineChart
              dailyTrend={analytics?.dailyTrend || []}
              dailyAllowance={analytics?.spendingPace?.dailyAllowance || 0}
              currency={currency}
              height={200}
            />
          ) : (
            <div className="flex flex-col gap-2.5 pt-1">
              {(analytics?.budgetHistory || []).map((m) => {
                const pct = m.budget > 0 ? Math.min(100, Math.round((m.spent / m.budget) * 100)) : 0;
                const over = m.budget > 0 && m.spent > m.budget;
                return (
                  <div key={m.monthKey} className="flex flex-col gap-1 text-xs">
                    <div className="flex items-center justify-between tabular-nums">
                      <span className="text-ink-body">{m.label}</span>
                      <span className={over ? "text-red-100 font-medium" : "text-ink-secondary"}>
                        {cFormat(m.spent, { currency })}
                        {m.budget > 0 ? ` / ${cFormat(m.budget, { currency })}` : ""}
                      </span>
                    </div>
                    {m.budget > 0 && (
                      <div className="w-full h-1.5 rounded-full bg-tint overflow-hidden">
                        <div
                          className={`h-full rounded-full ${over ? "bg-red-100" : "bg-green-100"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Top Spending Card */}
      <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-normal text-ink-secondary">
            Top Spending
          </h2>
          <span className="text-xs text-ink-subtle">
            {getPeriodLabel(period)}
          </span>
        </div>

        {breakdown.length === 0 ? (
          <div className="py-5 text-center flex flex-col gap-1">
            <span className="text-sm text-ink-subtle">
              No expenses logged for this period
            </span>
            <span className="text-xs text-ink-faint">
              Add a transaction to compare actual spend against limits.
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {breakdown.slice(0, 6).map((item, idx) => {
              const hex = resolveCategoryColor(item.color, idx);
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    open(AggregationTransactionsPane, {
                      title: item.name,
                      category: item.name,
                      type: "expense",
                      period,
                      color: hex,
                      icon: item.icon,
                      totalAmount: item.spent,
                    })
                  }
                  className="group w-full text-left flex items-center gap-3 p-2 rounded-xl hover:bg-surface transition-colors cursor-pointer"
                  title={`View ${item.name} transactions`}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
                    style={{
                      backgroundColor: `${hex}1f`,
                      color: hex,
                    }}
                  >
                    <RenderIcon
                      icon={item.icon}
                      name={item.name}
                      props={{ className: "text-sm" }}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-ink-body group-hover:text-ink-primary font-medium truncate">
                        {item.name}
                      </span>
                      <span className="text-ink-secondary font-medium tabular-nums shrink-0 inline-flex items-center gap-1">
                        <span>
                          {cFormat(item.spent, { currency })} ({item.sharePercent}%)
                        </span>
                        <BiChevronRight
                          size={14}
                          className="text-ink-subtle opacity-0 group-hover:opacity-100 transition-opacity"
                        />
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-tint overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(2, Math.min(100, item.sharePercent))}%`,
                          backgroundColor: hex,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
