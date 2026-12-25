"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BiCoinStack,
  BiPieChartAlt2,
  BiPlus,
  BiShield,
  BiWallet,
} from "react-icons/bi";
import { toast } from "sonner";
import { cFormat } from "@/app/utils/currencyFormat";
import {
  useCategoriesQuery,
  usePlanningMutations,
} from "@/app/hooks/useFinanceData";
import { KpiCard } from "@/app/components/ui/WorkspacePrimitives";
import { STAGGER_CONTAINER } from "@/app/utils/motion";
import AnimatedNumber from "@/app/components/AnimatedNumber";
import Slider from "@/app/components/Slider";
import RenderIcon from "@/app/components/RenderIcon";
import {
  buildCategoryVisualLookup,
  resolveCategoryVisual,
} from "@/app/utils/categoryVisuals";

const SPLIT_PRESETS = [
  { label: "50 / 30 / 20", needs: 50, wants: 30, savings: 20 },
  { label: "60 / 20 / 20", needs: 60, wants: 20, savings: 20 },
  { label: "70 / 15 / 15", needs: 70, wants: 15, savings: 15 },
];

export default function CashflowSection({
  planning,
  currency,
  onNavigateTab,
  onAddGoal,
}) {
  const { updatePlan } = usePlanningMutations();
  const { data: categories = [] } = useCategoriesQuery();

  const plan = planning?.plan || {};
  const cashflow = planning?.cashflow || {};
  const goals = planning?.goals || [];
  const recurring = planning?.recurring || [];

  const isAutoEstimatedIncome =
    !(Number(plan.monthly_income_target) > 0) &&
    Number(cashflow.plannedIncome) > 0;
  const effectiveIncomeDefault =
    Number(plan.monthly_income_target) > 0
      ? Number(plan.monthly_income_target)
      : Number(cashflow.plannedIncome) || 0;

  const buildBaseline = () => ({
    monthly_income_target: String(effectiveIncomeDefault),
    reserve_buffer: String(plan.reserve_buffer || 0),
    needs_percent: String(plan.needs_percent ?? 50),
    wants_percent: String(plan.wants_percent ?? 30),
    savings_percent: String(plan.savings_percent ?? 20),
    payday_of_month: String(plan.payday_of_month ?? 1),
    emergency_target_months: String(plan.emergency_target_months ?? 6),
    category_buckets: plan.category_buckets || {},
  });

  const [form, setForm] = useState(buildBaseline);

  useEffect(() => {
    setForm(buildBaseline());
  }, [
    plan.monthly_income_target,
    plan.reserve_buffer,
    plan.needs_percent,
    plan.wants_percent,
    plan.savings_percent,
    plan.payday_of_month,
    plan.emergency_target_months,
    plan.category_buckets,
    cashflow.plannedIncome,
  ]);

  const isDirty = useMemo(() => {
    const baseline = buildBaseline();
    return (
      String(form.monthly_income_target) !== String(baseline.monthly_income_target) ||
      String(form.reserve_buffer) !== String(baseline.reserve_buffer) ||
      String(form.needs_percent) !== String(baseline.needs_percent) ||
      String(form.wants_percent) !== String(baseline.wants_percent) ||
      String(form.savings_percent) !== String(baseline.savings_percent) ||
      String(form.payday_of_month) !== String(baseline.payday_of_month) ||
      String(form.emergency_target_months) !== String(baseline.emergency_target_months) ||
      JSON.stringify(form.category_buckets || {}) !==
        JSON.stringify(baseline.category_buckets || {})
    );
  }, [
    form,
    effectiveIncomeDefault,
    plan.reserve_buffer,
    plan.needs_percent,
    plan.wants_percent,
    plan.savings_percent,
    plan.payday_of_month,
    plan.emergency_target_months,
    plan.category_buckets,
  ]);

  const needsVal = Math.max(0, Math.min(100, Number(form.needs_percent) || 0));
  const wantsVal = Math.max(0, Math.min(100, Number(form.wants_percent) || 0));
  const savingsVal = Math.max(0, Math.min(100, Number(form.savings_percent) || 0));
  const percentSum = needsVal + wantsVal + savingsVal;

  const liveIncomePreview =
    Number(form.monthly_income_target) > 0
      ? Number(form.monthly_income_target)
      : cashflow.plannedIncome || 0;

  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (percentSum !== 100) {
      toast.error("Needs, Wants, and Savings percentages must add up to 100%");
      return;
    }
    try {
      await updatePlan.mutateAsync({
        monthly_income_target: Number(form.monthly_income_target) || 0,
        reserve_buffer: Number(form.reserve_buffer) || 0,
        needs_percent: needsVal,
        wants_percent: wantsVal,
        savings_percent: savingsVal,
        payday_of_month: Math.max(1, Math.min(31, Number(form.payday_of_month) || 1)),
        emergency_target_months: Math.max(
          1,
          Math.min(24, Number(form.emergency_target_months) || 6)
        ),
        category_buckets: form.category_buckets,
      });
      toast.success("Cashflow plan updated");
    } catch (err) {
      toast.error(err.message || "Failed to update cashflow plan");
    }
  };

  const toggleCategoryBucket = (catName) => {
    const current = form.category_buckets?.[catName] || "wants";
    const next = current === "needs" ? "wants" : "needs";
    setForm((prev) => ({
      ...prev,
      category_buckets: {
        ...(prev.category_buckets || {}),
        [catName]: next,
      },
    }));
  };

  const expenseCategoriesWithBudget = categories.filter(
    (c) => c.type !== "income" && Number(c.monthly_budget) > 0
  );
  const categoryLookup = useMemo(
    () => buildCategoryVisualLookup(categories),
    [categories]
  );

  const buckets = cashflow.allocationBuckets || {
    needs: { targetPercent: 50, targetAmount: 0, plannedAmount: 0, actualAmount: 0 },
    wants: { targetPercent: 30, targetAmount: 0, plannedAmount: 0, actualAmount: 0 },
    savings: { targetPercent: 20, targetAmount: 0, plannedAmount: 0, actualAmount: 0 },
  };

  const bucketRows = [
    {
      key: "needs",
      label: "Needs & Fixed Bills",
      hint: "Recurring bills + essential category budgets",
      plannedLabel: "fixed",
      actualLabel: "spent",
      ...buckets.needs,
      barColor: "bg-ink-body",
      plannedBarColor: "bg-ink-body/30",
      dotColor: "bg-ink-body",
    },
    {
      key: "wants",
      label: "Lifestyle & Wants",
      hint: "Discretionary category budgets & spend",
      plannedLabel: "budgeted",
      actualLabel: "spent",
      ...buckets.wants,
      barColor: "bg-accent",
      plannedBarColor: "bg-accent/30",
      dotColor: "bg-accent",
    },
    {
      key: "savings",
      label: "Savings & Safety Buffer",
      hint: "Monthly goal contributions + reserve buffer",
      plannedLabel: "planned",
      actualLabel: "net saved",
      ...buckets.savings,
      barColor: "bg-green-100",
      plannedBarColor: "bg-green-100/30",
      dotColor: "bg-green-100",
    },
  ];

  const incomeSourceLabel =
    cashflow.incomeSource === "plan"
      ? "Based on your monthly target"
      : cashflow.incomeSource === "recurring"
      ? "Auto-estimated from recurring income"
      : cashflow.incomeSource === "actual"
      ? "Based on income earned this month"
      : "Set a monthly income target below";

  const activeRecurring = recurring.filter((r) => r.is_active);
  const upcomingIncome = activeRecurring.filter((r) => r.type === "income");
  const upcomingExpenses = activeRecurring
    .filter((r) => r.type !== "income")
    .slice(0, 4);
  const topGoals = goals.filter((g) => g.status === "active").slice(0, 4);

  const getRecurringDueBadge = (item) => {
    const days = Number(item.days_until_due);
    if (Number.isFinite(days) && days < 0) {
      return { label: `${Math.abs(days)}d overdue`, cls: "bg-red-10 text-red-100" };
    }
    if (days === 0) {
      return { label: "Due today", cls: "bg-amber-10 text-amber-100" };
    }
    if (Number.isFinite(days) && days <= 7) {
      return { label: `In ${days}d`, cls: "bg-tint-hover text-ink-secondary" };
    }
    if (item.next_due_date) {
      const dt = new Date(item.next_due_date);
      const formatted = Number.isNaN(dt.getTime())
        ? item.next_due_date
        : dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return { label: `Due ${formatted}`, cls: "bg-tint text-ink-subtle" };
    }
    return { label: "Next due", cls: "bg-tint text-ink-subtle" };
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top KPI Row */}
      <motion.div
        variants={STAGGER_CONTAINER}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
      >
        <KpiCard
          label="Planned income"
          value={cFormat(cashflow.plannedIncome || 0, { currency, decimals: 0 })}
          meta={incomeSourceLabel}
          icon={BiCoinStack}
          tone="green"
        />
        <KpiCard
          label="Reserved commitments"
          value={cFormat(cashflow.totalReserved || 0, { currency, decimals: 0 })}
          meta={`Bills ${cFormat(cashflow.committedRecurringBills || 0, { currency, decimals: 0 })} · Goals ${cFormat(cashflow.plannedGoalSavings || 0, { currency, decimals: 0 })}`}
          icon={BiShield}
          tone="neutral"
        />
        <KpiCard
          label="Unallocated margin"
          value={cFormat(cashflow.freeToAllocate || 0, { currency, decimals: 0 })}
          meta="After budgets & goal savings"
          icon={BiPieChartAlt2}
          tone={(cashflow.freeToAllocate || 0) < 0 ? "red" : "green"}
          valueClassName={(cashflow.freeToAllocate || 0) < 0 ? "text-red-100" : "text-green-100"}
        />
        <KpiCard
          label="Free to spend"
          value={cFormat(cashflow.freeToSpend || 0, { currency, decimals: 0 })}
          meta={`Spent ${cFormat(cashflow.actualExpenseThisMonth || 0, { currency, decimals: 0 })} · Due ${cFormat(cashflow.dueThisMonthExpense || 0, { currency, decimals: 0 })}`}
          icon={BiWallet}
          tone={(cashflow.freeToSpend || 0) < 0 ? "red" : "neutral"}
          valueClassName={(cashflow.freeToSpend || 0) < 0 ? "text-red-100" : ""}
        />
      </motion.div>

      {/* Allocation Form & Bucket Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <form
          onSubmit={handleSavePlan}
          className="lg:col-span-5 ui-card p-5 flex flex-col gap-5"
        >
          <div className="pb-3 border-b border-line-faint">
            <h3 className="text-sm font-semibold text-ink-primary">
              Monthly allocation rules
            </h3>
            <p className="text-xs text-ink-subtle mt-0.5">
              Adjust your income target, buffer, and split ratios interactively.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs text-ink-subtle">
                  Expected Monthly Income
                </label>
                {isAutoEstimatedIncome && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-10 text-green-100 whitespace-nowrap">
                    Auto-filled
                  </span>
                )}
              </div>
              <input
                type="number"
                min="0"
                value={form.monthly_income_target}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    monthly_income_target: e.target.value,
                  }))
                }
                placeholder="0"
                className="bg-surface border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus transition-colors"
              />
              {isAutoEstimatedIncome && (
                <span className="text-[11px] text-ink-faint">
                  Auto-filled from{" "}
                  {cashflow.incomeSource === "recurring"
                    ? "recurring income"
                    : "this month's income"}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">
                Monthly Safety Buffer
              </label>
              <input
                type="number"
                min="0"
                value={form.reserve_buffer}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    reserve_buffer: e.target.value,
                  }))
                }
                placeholder="0"
                className="bg-surface border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus transition-colors"
              />
            </div>
          </div>

          {/* Live Stacked Split Preview */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-subtle">Split Ratio Preview</span>
              <span
                className={`text-xs tabular-nums transition-colors ${
                  percentSum === 100 ? "text-ink-muted" : "text-red-100"
                }`}
              >
                {percentSum === 100
                  ? "Balanced (100%)"
                  : `Total: ${percentSum}% (must equal 100%)`}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-tint overflow-hidden flex gap-0.5">
              <div
                style={{ width: `${Math.min(100, needsVal)}%` }}
                className="h-full bg-ink-body transition-all duration-300 ease-out"
              />
              <div
                style={{ width: `${Math.min(100, wantsVal)}%` }}
                className="h-full bg-accent transition-all duration-300 ease-out"
              />
              <div
                style={{ width: `${Math.min(100, savingsVal)}%` }}
                className="h-full bg-green-100 transition-all duration-300 ease-out"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-ink-subtle">Payday of Month (1–31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={form.payday_of_month || "1"}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, payday_of_month: e.target.value }))
                  }
                  className="bg-surface border border-line-subtle rounded-xl px-4 py-2 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-ink-subtle">Emergency Goal (Months)</label>
                <input
                  type="number"
                  min="1"
                  max="24"
                  value={form.emergency_target_months || "6"}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, emergency_target_months: e.target.value }))
                  }
                  className="bg-surface border border-line-subtle rounded-xl px-4 py-2 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-0.5">
              {SPLIT_PRESETS.map((preset) => {
                const isSelected =
                  needsVal === preset.needs &&
                  wantsVal === preset.wants &&
                  savingsVal === preset.savings;
                return (
                  <button
                    type="button"
                    key={preset.label}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        needs_percent: String(preset.needs),
                        wants_percent: String(preset.wants),
                        savings_percent: String(preset.savings),
                      }))
                    }
                    className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer transition-all active:scale-[0.97] ${
                      isSelected
                        ? "bg-cta text-cta-ink border-cta font-medium"
                        : "bg-surface border-line-subtle text-ink-body hover:bg-surface-hover"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders for Needs / Wants / Savings */}
          <div className="flex flex-col gap-2.5">
            {[
              {
                key: "needs_percent",
                label: "Needs",
                val: needsVal,
                dot: "bg-ink-body",
                fill: "bg-ink-body",
                thumb: "bg-cta",
              },
              {
                key: "wants_percent",
                label: "Wants",
                val: wantsVal,
                dot: "bg-accent",
                fill: "bg-accent",
                thumb: "bg-accent",
              },
              {
                key: "savings_percent",
                label: "Savings",
                val: savingsVal,
                dot: "bg-green-100",
                fill: "bg-green-100",
                thumb: "bg-green-100",
              },
            ].map((slider) => (
              <div key={slider.key} className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-ink-body">
                    <span className={`w-2 h-2 rounded-full ${slider.dot}`} />
                    {slider.label}
                  </span>
                  <span className="text-ink-muted tabular-nums">
                    {slider.val}%
                    {liveIncomePreview > 0
                      ? ` • ${cFormat(
                          Math.round((liveIncomePreview * slider.val) / 100),
                          { currency }
                        )}`
                      : ""}
                  </span>
                </div>
                <Slider
                  ariaLabel={`${slider.label} allocation percentage`}
                  min={0}
                  max={100}
                  step={1}
                  value={slider.val}
                  fillClassName={slider.fill}
                  thumbClassName={slider.thumb}
                  formatTooltip={(v) =>
                    liveIncomePreview > 0
                      ? `${v}% · ${cFormat(Math.round((liveIncomePreview * v) / 100), {
                          currency,
                          decimals: 0,
                        })}`
                      : `${v}%`
                  }
                  onChange={(nextVal) =>
                    setForm((prev) => ({
                      ...prev,
                      [slider.key]: String(nextVal),
                    }))
                  }
                />
              </div>
            ))}
          </div>

          {expenseCategoriesWithBudget.length > 0 && (
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-xs text-ink-subtle">
                Budgeted Category Grouping (click to switch Needs / Wants)
              </span>
              <div className="flex flex-wrap gap-2">
                {expenseCategoriesWithBudget.map((cat) => {
                  const defaultNeeds = [
                    "Bills & Utilities",
                    "Groceries",
                    "Health",
                    "Rent",
                    "Utilities",
                  ].includes(cat.name);
                  const bucket =
                    form.category_buckets?.[cat.name] ||
                    (defaultNeeds ? "needs" : "wants");
                  const visual = resolveCategoryVisual(cat.name, {
                    lookup: categoryLookup,
                  });
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => toggleCategoryBucket(cat.name)}
                      className="px-2.5 py-1.5 rounded-full text-xs bg-surface border border-line-subtle text-ink-body hover:bg-surface-hover flex items-center gap-1.5 cursor-pointer transition-all active:scale-[0.97]"
                    >
                      <span
                        className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${visual.color}1f`,
                          color: visual.color,
                        }}
                      >
                        <RenderIcon
                          icon={visual.icon}
                          name={cat.name}
                          props={{ className: "text-[10px]" }}
                        />
                      </span>
                      <span>{cat.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] capitalize transition-colors ${
                          bucket === "needs"
                            ? "bg-tint-hover text-ink-secondary"
                            : "bg-accent-soft text-accent"
                        }`}
                      >
                        {bucket}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={updatePlan.isPending || percentSum !== 100 || !isDirty}
              className={`px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2 transition-all active:scale-[0.98] disabled:cursor-not-allowed ${
                isDirty && percentSum === 100
                  ? "bg-cta hover:bg-cta-hover text-cta-ink cursor-pointer"
                  : "bg-surface border border-line-subtle text-ink-subtle opacity-75"
              }`}
            >
              {isDirty && percentSum === 100 && !updatePlan.isPending && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-100 shrink-0" />
              )}
              <span>
                {updatePlan.isPending
                  ? "Saving..."
                  : isDirty
                  ? "Save Allocation Plan"
                  : "Plan Saved"}
              </span>
            </button>
            {isDirty && (
              <span className="text-[11px] text-amber-100">
                Unsaved changes
              </span>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col gap-5">
          <div className="pb-3 border-b border-line-subtle flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="text-base font-normal text-ink-secondary">
                Target vs. Planned Commitments
              </h3>
              <p className="text-xs text-ink-subtle mt-0.5">
                Planned commitments overlaid with actual spending this month.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-faint">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-1.5 rounded-full bg-ink-body/30 inline-block" />
                Planned
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-1.5 rounded-full bg-ink-body inline-block" />
                Actual
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {bucketRows.map((row) => {
              const planned = Number(row.plannedAmount) || 0;
              const actual = Number(row.actualAmount) || 0;
              const target = Number(row.targetAmount) || 0;
              const plannedPct =
                target > 0
                  ? Math.min(100, Math.round((planned / target) * 100))
                  : planned > 0
                  ? 100
                  : 0;
              const actualPct =
                target > 0
                  ? Math.min(100, Math.round((actual / target) * 100))
                  : actual > 0
                  ? 100
                  : 0;
              const headlineAmount = Math.max(planned, actual);
              const over =
                row.key !== "savings" &&
                target > 0 &&
                (actual > target || planned > target);

              return (
                <div
                  key={row.key}
                  className="p-4 rounded-xl bg-surface border border-line-faint flex flex-col gap-2.5 transition-colors hover:border-line"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <div className="text-sm font-normal text-ink-secondary flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${row.dotColor}`} />
                        <span>{row.label}</span>
                        <span className="text-xs text-ink-subtle tabular-nums">
                          ({row.targetPercent}%)
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-subtle pl-4 tabular-nums mt-0.5">
                        {cFormat(planned, { currency, decimals: 0 })} {row.plannedLabel} ·{" "}
                        {cFormat(actual, { currency, decimals: 0 })} {row.actualLabel} vs{" "}
                        {cFormat(target, { currency, decimals: 0 })} target
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <AnimatedNumber
                        value={headlineAmount}
                        currency={currency}
                        className={`text-sm font-medium ${
                          over ? "text-red-100" : "text-ink-secondary"
                        }`}
                      />
                      <span className="text-xs text-ink-subtle ml-1">
                        / {cFormat(target, { currency, decimals: 0 })}
                      </span>
                    </div>
                  </div>
                  <div className="relative w-full h-2 rounded-full bg-tint overflow-hidden">
                    {/* Planned/fixed commitments layer */}
                    <div
                      style={{ width: `${plannedPct}%` }}
                      className={`absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out ${
                        row.plannedBarColor
                      }`}
                    />
                    {/* Actual this month layer */}
                    <div
                      style={{ width: `${actualPct}%` }}
                      className={`absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out ${
                        over ? "bg-red-100" : row.barColor
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-xl bg-surface border border-line-faint flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-normal text-ink-secondary">
                  Active Savings Goals
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab("goals")}
                  className="text-xs text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
                >
                  Manage →
                </button>
              </div>
              {topGoals.length === 0 ? (
                <div className="flex flex-col items-start gap-2.5 py-1">
                  <p className="text-xs text-ink-subtle">
                    No active savings goals yet. Set a target to track monthly progress.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onAddGoal ? onAddGoal() : onNavigateTab("goals")
                    }
                    className="ui-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <BiPlus size={14} />
                    <span>Add Goal</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {topGoals.map((g) => (
                    <div key={g.id} className="flex items-center justify-between text-xs">
                      <span className="text-ink-body truncate pr-2">{g.name}</span>
                      <span className="text-ink-muted shrink-0 tabular-nums">
                        {g.progress_percent}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-surface border border-line-faint flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-normal text-ink-secondary">
                  Upcoming Recurring
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab("recurring")}
                  className="text-xs text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
                >
                  Manage →
                </button>
              </div>
              {upcomingIncome.length === 0 && upcomingExpenses.length === 0 ? (
                <p className="text-xs text-ink-subtle">
                  No recurring bills or income scheduled.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {upcomingIncome.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-medium text-ink-faint">
                        Income
                      </span>
                      {upcomingIncome.map((item) => {
                        const badge = getRecurringDueBadge(item);
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-ink-body truncate">
                                {item.title}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] shrink-0 whitespace-nowrap ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <span className="shrink-0 tabular-nums font-medium text-green-100">
                              +{cFormat(item.amount, { currency, decimals: 0 })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {upcomingIncome.length > 0 && upcomingExpenses.length > 0 && (
                    <div className="border-t border-line-faint" />
                  )}

                  {upcomingExpenses.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-medium text-ink-faint">
                        Expenses
                      </span>
                      {upcomingExpenses.map((item) => {
                        const badge = getRecurringDueBadge(item);
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-ink-body truncate">
                                {item.title}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] shrink-0 whitespace-nowrap ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <span className="shrink-0 tabular-nums font-medium text-ink-primary">
                              -{cFormat(item.amount, { currency, decimals: 0 })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
