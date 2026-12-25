"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  MOTION_SPRINGS,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from "@/app/utils/motion";
import {
  BiBot,
  BiCalculator,
  BiCoinStack,
  BiSliderAlt,
  BiTrendingDown,
  BiTrendingUp,
  BiWallet,
} from "react-icons/bi";
import { GoArrowUpRight } from "react-icons/go";
import { toast } from "sonner";
import { cFormat, formatAmountParts, getCurrencySymbol } from "@/app/utils/currencyFormat";
import { getPeriodLabel } from "@/app/utils/dateBounds";
import {
  DEFAULT_HOME_WIDGETS,
  HOME_WIDGET_DEFS,
  loadHomeWidgets,
  saveHomeWidgets,
} from "@/app/utils/homeWidgets";
import Checkbox from "@/app/components/Checkbox";
import {
  useAnalytics,
  usePlanningMutations,
  usePlanningOverview,
} from "@/app/hooks/useFinanceData";
import { useAuth } from "@/app/contexts/AuthContext";
import AnimatedNumber from "@/app/components/AnimatedNumber";
import Modal from "@/app/components/Modal";
import RenderIcon from "@/app/components/RenderIcon";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import AggregationTransactionsPane from "../components/AggregationTransactionsPane";
import CashflowBarChart from "@/app/components/charts/CashflowBarChart";
import SpendingTrendLineChart from "@/app/components/charts/SpendingTrendLineChart";
import DailySpendBenchmarkChart from "@/app/components/charts/DailySpendBenchmarkChart";
import CashewCategoryBreakdown from "@/app/components/charts/CashewCategoryBreakdown";
import StreamsWidget from "../components/StreamsWidget";
import TransactionsWidget from "../components/TransactionsWidget";
import FinancialPulseHero from "../components/FinancialPulseHero";
import MoneyLeaksFeed from "../components/MoneyLeaksFeed";
import CanIAffordItModal from "../components/CanIAffordItModal";
import DashboardPlanningStrip from "../components/DashboardPlanningStrip";
import WhatChangedCard from "../components/WhatChangedCard";
import MonthlyTrajectoryChart from "@/app/components/charts/MonthlyTrajectoryChart";
import DotMatrixSparkline from "@/app/components/charts/DotMatrixSparkline";
import AttentionQueueCard from "../components/AttentionQueueCard";

const QUICK_GOAL_CHIPS = [500, 1000, 5000];

export default function Page() {
  const { period } = useGlobalPeriod();
  const { open: openRhs } = useRhsSidebarStore();
  const [hoveredDay, setHoveredDay] = useState(null);
  const [trendChartType, setTrendChartType] = useState("bars"); // "bars" | "cumulative"
  const [categoryPieMode, setCategoryPieMode] = useState("expense"); // "expense" | "income"
  const { data, isLoading } = useAnalytics(period);
  const { data: planning } = usePlanningOverview();
  const { updateGoal, processRecurring } = usePlanningMutations();
  const { user } = useAuth();
  const currency = user?.currency || "INR";
  const symbol = getCurrencySymbol(currency);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [affordModalOpen, setAffordModalOpen] = useState(false);
  const [contribAmount, setContribAmount] = useState("");
  const [cachedInsight, setCachedInsight] = useState(null);
  const [widgets, setWidgets] = useState(DEFAULT_HOME_WIDGETS);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  useEffect(() => {
    setWidgets(loadHomeWidgets());
  }, []);

  const toggleWidget = (key) => {
    setWidgets((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      saveHomeWidgets(next);
      return next;
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(
        `fintrack_ai_insights_v1:${user?.id || "anon"}:${period}`
      );
      setCachedInsight(raw ? JSON.parse(raw)?.insights || null : null);
    } catch {
      setCachedInsight(null);
    }
  }, [user?.id, period]);

  const summary = data?.summary || {
    availableBalance: 0,
    balance: 0,
    income: 0,
    expense: 0,
    savingsRate: 0,
    count: 0,
    deltas: { balance: 0, income: 0, expense: 0 },
  };

  const pace = data?.spendingPace || {
    spendingCap: 0,
    hasConfiguredBudgets: false,
    spent: 0,
    remaining: 0,
    daysElapsed: 1,
    daysRemaining: 1,
    dailyAllowance: 0,
    avgDailySpend: 0,
    projectedMonthSpend: 0,
    utilizationPercent: 0,
  };

  const dailyTrend = data?.dailyTrend || [];
  const wallets = data?.wallets || [];
  const categoryBreakdown = data?.categoryBreakdown || [];
  const activeCategoryBreakdown =
    categoryPieMode === "income"
      ? data?.incomeBreakdown || []
      : categoryBreakdown;
  const overBudgetCount = categoryBreakdown.filter((c) => c.overBudget).length;

  const maxTrendValue = useMemo(() => {
    let max = 0;
    for (const day of dailyTrend) {
      if (day.income > max) max = day.income;
      if (day.expense > max) max = day.expense;
    }
    return max;
  }, [dailyTrend]);

  const heroParts = formatAmountParts(summary.availableBalance, currency);

  const topActiveGoal = useMemo(() => {
    const active = (planning?.goals || []).filter((g) => g.status === "active");
    return active[0] || null;
  }, [planning?.goals]);

  const nextDueBill = useMemo(() => {
    const activeExpenses = (planning?.recurring || [])
      .filter((r) => r.is_active && r.type === "expense")
      .sort((a, b) => a.days_until_due - b.days_until_due);
    return activeExpenses[0] || null;
  }, [planning?.recurring]);

  let paceCaption = "Add monthly budgets or income to see your daily spending pace.";
  if (pace.spendingCap > 0) {
    if (pace.remaining >= 0) {
      paceCaption = `Safe to spend ${cFormat(pace.dailyAllowance, {
        currency,
        decimals: 0,
      })}/day for ${pace.daysRemaining} more ${
        pace.daysRemaining === 1 ? "day" : "days"
      }`;
    } else {
      paceCaption = `Exceeded monthly cap by ${cFormat(Math.abs(pace.remaining), {
        currency,
      })} with ${pace.daysRemaining} ${
        pace.daysRemaining === 1 ? "day" : "days"
      } left`;
    }
  } else if (pace.spent > 0) {
    paceCaption = `Spent ${cFormat(pace.spent, { currency })} in ${
      getPeriodLabel(period)?.toLowerCase() || "this period"
    }`;
  }

  const handleQuickContribute = async (e) => {
    e.preventDefault();
    if (!topActiveGoal) return;
    const val = Number(contribAmount);
    if (!Number.isFinite(val) || val <= 0) {
      toast.error("Enter a valid contribution amount");
      return;
    }
    try {
      await updateGoal.mutateAsync({
        id: topActiveGoal.id,
        payload: { adjust_amount: val },
      });
      toast.success(
        `Added ${cFormat(val, { currency })} to ${topActiveGoal.name}`
      );
      setGoalModalOpen(false);
      setContribAmount("");
    } catch (err) {
      toast.error(err.message || "Failed to update goal");
    }
  };

  const handleQuickMarkPaid = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!nextDueBill || processRecurring.isPending) return;
    try {
      await processRecurring.mutateAsync({
        id: nextDueBill.id,
        action: "log",
      });
      toast.success(`Logged "${nextDueBill.title}"`);
    } catch (err) {
      toast.error(err.message || "Failed to log recurring bill");
    }
  };

  const showDeltas = period === "this_month" || period === "last_month";
  const incomeDelta = summary.deltas?.income ?? 0;
  const expenseDelta = summary.deltas?.expense ?? 0;
  const netCashflow = summary.balance ?? 0;
  const firstName = (user?.fullName || "there").split(" ")[0];
  const dueCount =
    (planning?.recurringSummary?.overdueCount || 0) +
    (planning?.recurringSummary?.dueSoonCount || 0);

  const incomeSpark = dailyTrend.map((d) => d.income || 0);
  const expenseSpark = dailyTrend.map((d) => d.expense || 0);
  const netSpark = dailyTrend.map((d) => Math.max(0, (d.income || 0) - (d.expense || 0)));

  return (
    <div className="flex flex-col gap-5 pb-8 grow">
      {/* Greeting & Status Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl sm:text-[26px] font-semibold text-ink-primary leading-tight">
            Welcome back, {firstName}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-ink-subtle">
              <span className="w-1.5 h-1.5 rounded-full bg-green-100" />
              {wallets.length} {wallets.length === 1 ? "account" : "accounts"} synced
            </span>
            {dueCount > 0 && (
              <Link
                href="/dashboard/planning?tab=recurring"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-10 text-red-100 border border-red-100/15 hover:opacity-90 transition-opacity"
              >
                {dueCount} {dueCount === 1 ? "bill" : "bills"} due →
              </Link>
            )}
            {pace.spendingCap > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-elevated border border-line-subtle text-ink-muted">
                {pace.remaining >= 0
                  ? `Safe ${cFormat(pace.dailyAllowance, { currency, decimals: 0 })}/day`
                  : "Over monthly cap"}
              </span>
            )}
            {overBudgetCount === 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green-10 text-green-100">
                All budgets on track
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            onClick={() => setAffordModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs font-medium text-ink-primary cursor-pointer transition-colors"
          >
            <BiCalculator size={14} className="text-ink-subtle" />
            <span>Can I Afford It?</span>
            <GoArrowUpRight size={13} className="text-ink-subtle" />
          </button>

          <Link
            href="/dashboard/insights"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs font-medium text-ink-primary transition-colors"
          >
            <span>Open insights</span>
            <GoArrowUpRight size={13} className="text-ink-subtle" />
          </Link>

          <button
            type="button"
            onClick={() => setCustomizeOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
          >
            <BiSliderAlt size={14} />
            <span>Customize</span>
          </button>

          {customizeOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 bg-surface-elevated border border-line rounded-2xl p-3.5 z-30 flex flex-col gap-2.5 shadow-dropdown-sm">
              <span className="text-xs font-medium text-ink-secondary">
                Visible Home Widgets
              </span>
              {HOME_WIDGET_DEFS.map((w) => (
                <Checkbox
                  key={w.key}
                  checked={Boolean(widgets[w.key])}
                  onChange={() => toggleWidget(w.key)}
                  label={w.label}
                  size="sm"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4-Column KPI Row with Dot-Matrix Sparklines */}
      {widgets.kpis && (
        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
        >
          {/* Card 1: Liquid Balance */}
          <motion.div variants={STAGGER_ITEM} whileHover={{ y: -2 }}>
            <Link
              href="/dashboard/wallets"
              className="group bg-surface-elevated border border-line-subtle hover:border-line rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors h-full"
            >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-green-10 text-green-100 flex items-center justify-center">
                  <BiWallet size={15} />
                </span>
                <span className="text-xs font-medium text-ink-secondary">
                  Liquid balance
                </span>
              </div>
              <GoArrowUpRight size={14} className="text-ink-faint group-hover:text-ink-primary transition-colors" />
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-2xl font-semibold text-ink-primary tabular-nums truncate">
                  {isLoading ? "..." : cFormat(summary.availableBalance, { currency, decimals: 0 })}
                </span>
                <span className="text-[11px] text-ink-subtle truncate">
                  Across {wallets.length} {wallets.length === 1 ? "account" : "accounts"}
                </span>
              </div>
              <DotMatrixSparkline values={netSpark} tone="green" />
            </div>
            </Link>
          </motion.div>

          {/* Card 2: Income */}
          <motion.div variants={STAGGER_ITEM} whileHover={{ y: -2 }}>
            <Link
              href="/dashboard/transactions"
              className="group bg-surface-elevated border border-line-subtle hover:border-line rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors h-full"
            >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-green-10 text-green-100 flex items-center justify-center">
                  <BiCoinStack size={15} />
                </span>
                <span className="text-xs font-medium text-ink-secondary">
                  Income ({getPeriodLabel(period)})
                </span>
              </div>
              <GoArrowUpRight size={14} className="text-ink-faint group-hover:text-ink-primary transition-colors" />
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-2xl font-semibold text-ink-primary tabular-nums truncate">
                  {cFormat(summary.income, { currency, decimals: 0 })}
                </span>
                <span className="text-[11px] text-ink-subtle tabular-nums">
                  {showDeltas && incomeDelta !== 0
                    ? `${incomeDelta > 0 ? "▲ +" : "▼ "}${incomeDelta}% vs last mo`
                    : `${summary.savingsRate}% savings rate`}
                </span>
              </div>
              <DotMatrixSparkline values={incomeSpark} tone="green" />
            </div>
            </Link>
          </motion.div>

          {/* Card 3: Expenses */}
          <motion.div variants={STAGGER_ITEM} whileHover={{ y: -2 }}>
            <Link
              href="/dashboard/transactions"
              className="group bg-surface-elevated border border-line-subtle hover:border-line rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors h-full"
            >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-red-10 text-red-100 flex items-center justify-center">
                  <BiTrendingDown size={15} />
                </span>
                <span className="text-xs font-medium text-ink-secondary">
                  Expenses ({getPeriodLabel(period)})
                </span>
              </div>
              <GoArrowUpRight size={14} className="text-ink-faint group-hover:text-ink-primary transition-colors" />
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-2xl font-semibold text-ink-primary tabular-nums truncate">
                  {cFormat(summary.expense, { currency, decimals: 0 })}
                </span>
                <span className="text-[11px] text-ink-subtle tabular-nums">
                  {showDeltas && expenseDelta !== 0
                    ? `${expenseDelta > 0 ? "▲ +" : "▼ "}${expenseDelta}% vs last mo`
                    : `${summary.count} transactions`}
                </span>
              </div>
              <DotMatrixSparkline values={expenseSpark} tone="red" />
            </div>
            </Link>
          </motion.div>

          {/* Card 4: Net Cashflow */}
          <motion.div variants={STAGGER_ITEM} whileHover={{ y: -2 }}>
            <Link
              href="/dashboard/budgets"
              className="group bg-surface-elevated border border-line-subtle hover:border-line rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors h-full"
            >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-tint text-ink-secondary flex items-center justify-center">
                  <BiTrendingUp size={15} />
                </span>
                <span className="text-xs font-medium text-ink-secondary">
                  Net cashflow
                </span>
              </div>
              <GoArrowUpRight size={14} className="text-ink-faint group-hover:text-ink-primary transition-colors" />
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span
                  className={`text-2xl font-semibold tabular-nums truncate ${
                    netCashflow >= 0 ? "text-ink-primary" : "text-red-100"
                  }`}
                >
                  {netCashflow >= 0 ? "+" : "-"}
                  {cFormat(Math.abs(netCashflow), { currency, decimals: 0 })}
                </span>
                <span className="text-[11px] text-ink-subtle tabular-nums">
                  {pace.avgDailySpend > 0
                    ? `Avg ${cFormat(pace.avgDailySpend, { currency, decimals: 0 })}/day`
                    : `${summary.savingsRate}% saved`}
                </span>
              </div>
              <DotMatrixSparkline
                values={netSpark}
                tone={netCashflow >= 0 ? "neutral" : "red"}
              />
            </div>
            </Link>
          </motion.div>
        </motion.div>
      )}

      {/* Main Forecast & Attention Queue Row */}
      {widgets.paceAndCategories && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Cashflow Pulse & Spending Pace */}
          <div className="lg:col-span-8 bg-surface-elevated border border-line-subtle rounded-2xl p-5 flex flex-col justify-between gap-4">
            {/* Header & Pace Bar */}
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-ink-primary">
                    Cashflow & spending pace
                  </h3>
                  {pace.spendingCap > 0 && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium tabular-nums ${
                        pace.remaining < 0
                          ? "bg-red-10 text-red-100"
                          : pace.utilizationPercent >= 80
                          ? "bg-amber-10 text-amber-100"
                          : "bg-green-10 text-green-100"
                      }`}
                    >
                      {pace.utilizationPercent}% of cap
                    </span>
                  )}
                </div>
                <div className="flex items-center bg-surface border border-line-subtle p-0.5 rounded-xl">
                  {[
                    { key: "bars", label: "Cashflow" },
                    { key: "limit", label: "Daily Limit" },
                    { key: "cumulative", label: "Cumulative" },
                    { key: "trajectory", label: "6 Months" },
                  ].map((tab) => {
                    const active = trendChartType === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setTrendChartType(tab.key)}
                        className={`relative px-2.5 py-1 rounded-lg text-[11px] cursor-pointer transition-colors ${
                          active
                            ? "text-ink-primary font-medium"
                            : "text-ink-subtle hover:text-ink-primary"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="dashboard-chart-tab"
                            transition={MOTION_SPRINGS.snappy}
                            className="absolute inset-0 rounded-lg bg-surface-elevated"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-tint overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, pace.utilizationPercent)}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    pace.remaining < 0 && pace.spendingCap > 0
                      ? "bg-red-100"
                      : "bg-green-100"
                  }`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle tabular-nums">
                <span>
                  {hoveredDay
                    ? `${hoveredDay.label}: +${cFormat(hoveredDay.income, {
                        currency,
                      })} / -${cFormat(hoveredDay.expense, { currency })}`
                    : paceCaption}
                </span>
                {trendChartType === "bars" && (
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-green-100" />
                      Income
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-ink-faint" />
                      Expense
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Chart */}
            <div className="h-[220px] flex flex-col">
              {trendChartType === "trajectory" ? (
                <MonthlyTrajectoryChart
                  data={data?.monthlyTrajectory || []}
                  currency={currency}
                  height="100%"
                />
              ) : maxTrendValue === 0 ? (
                <div className="flex-1 min-h-[140px] flex items-center justify-center text-xs text-ink-faint rounded-xl bg-surface/60 border border-line-faint">
                  No income or expenses recorded in this window yet.
                </div>
              ) : trendChartType === "bars" ? (
                <CashflowBarChart
                  dailyTrend={dailyTrend}
                  currency={currency}
                  height="100%"
                  dailyAllowance={pace.dailyAllowance || 0}
                  onHoverDay={setHoveredDay}
                />
              ) : trendChartType === "limit" ? (
                <DailySpendBenchmarkChart
                  dailyTrend={dailyTrend}
                  dailyAllowance={pace.dailyAllowance || 0}
                  avgDailySpend={pace.avgDailySpend || 0}
                  currency={currency}
                  height="100%"
                />
              ) : (
                <SpendingTrendLineChart
                  dailyTrend={dailyTrend}
                  currency={currency}
                  height="100%"
                />
              )}
            </div>

            {/* 4-Column Forecast Summary Footer */}
            {(() => {
              const winIncome = dailyTrend.reduce((s, d) => s + (d.income || 0), 0);
              const winExpense = dailyTrend.reduce((s, d) => s + (d.expense || 0), 0);
              const winNet = winIncome - winExpense;
              const peakExpense = dailyTrend.reduce(
                (m, d) => Math.max(m, d.expense || 0),
                0
              );
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-line-faint sm:divide-x sm:divide-line-faint">
                  <div className="flex flex-col gap-0.5 sm:pr-3">
                    <span className="text-[11px] text-ink-subtle">Daily average</span>
                    <span className="text-sm font-semibold text-ink-primary tabular-nums">
                      {cFormat(pace.avgDailySpend || 0, { currency, decimals: 0 })}
                      <span className="text-[11px] font-normal text-ink-subtle">/day</span>
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:px-3">
                    <span className="text-[11px] text-ink-subtle">Peak spend</span>
                    <span className="text-sm font-semibold text-ink-primary tabular-nums">
                      {cFormat(peakExpense, { currency, decimals: 0 })}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:px-3">
                    <span className="text-[11px] text-ink-subtle">Safe limit</span>
                    <span className="text-sm font-semibold text-ink-primary tabular-nums">
                      {cFormat(pace.dailyAllowance || 0, { currency, decimals: 0 })}
                      <span className="text-[11px] font-normal text-ink-subtle">/day</span>
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:pl-3">
                    <span className="text-[11px] text-ink-subtle">14d net</span>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        winNet >= 0 ? "text-green-100" : "text-red-100"
                      }`}
                    >
                      {winNet >= 0 ? "+" : "-"}
                      {cFormat(Math.abs(winNet), { currency, decimals: 0 })}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Right: Attention Queue */}
          <div className="lg:col-span-4 min-w-0">
            <AttentionQueueCard
              planning={planning}
              triageSummary={data?.triageSummary}
              currency={currency}
            />
          </div>
        </div>
      )}

      {/* Categories & Recent Activity Row */}
      {widgets.activityAndWallets && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-6 bg-surface-elevated border border-line-subtle rounded-2xl p-5 flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink-primary">
                Recent transactions
              </h3>
              <Link
                href="/dashboard/transactions"
                className="text-xs text-ink-subtle hover:text-ink-primary transition-colors"
              >
                View all →
              </Link>
            </div>
            <div className="flex-1 flex flex-col">
              <Suspense fallback={null}>
                <TransactionsWidget compact={true} pageSize={6} />
              </Suspense>
            </div>
          </div>

          <div className="lg:col-span-6 bg-surface-elevated border border-line-subtle rounded-2xl p-5 flex flex-col justify-between gap-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink-primary">
                {categoryPieMode === "income" ? "Top income sources" : "Top spending categories"}
              </h3>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-surface border border-line-subtle p-0.5 rounded-lg text-[10px]">
                  <button
                    type="button"
                    onClick={() => setCategoryPieMode("expense")}
                    className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                      categoryPieMode === "expense"
                        ? "bg-surface-elevated text-ink-primary font-medium"
                        : "text-ink-subtle hover:text-ink-primary"
                    }`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryPieMode("income")}
                    className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                      categoryPieMode === "income"
                        ? "bg-surface-elevated text-ink-primary font-medium"
                        : "text-ink-subtle hover:text-ink-primary"
                    }`}
                  >
                    Income
                  </button>
                </div>
                <Link
                  href="/dashboard/budgets"
                  className="text-xs text-ink-subtle hover:text-ink-primary transition-colors"
                >
                  Budgets →
                </Link>
              </div>
            </div>

            {activeCategoryBreakdown.length === 0 ? (
              <div className="py-10 text-center flex flex-col gap-1.5 my-auto">
                <span className="text-sm text-ink-subtle">
                  No {categoryPieMode} categories in {getPeriodLabel(period)?.toLowerCase()}
                </span>
                <span className="text-xs text-ink-faint">
                  Click Add Transaction above to log a transaction.
                </span>
              </div>
            ) : (
              <CashewCategoryBreakdown
                categories={activeCategoryBreakdown}
                currency={currency}
                chartHeight={165}
                maxItems={5}
                compact={true}
                pace={pace}
                showSubcategories={false}
                onSelectCategory={(catName, catObj, hex) =>
                  openRhs(AggregationTransactionsPane, {
                    title: catName,
                    category: catName,
                    type: categoryPieMode === "income" ? "income" : "expense",
                    period,
                    color: hex,
                    icon: catObj?.icon || null,
                    totalAmount: catObj?.spent ?? null,
                  })
                }
                footerLink={
                  activeCategoryBreakdown.length > 5 ? (
                    <Link
                      href="/dashboard/categories"
                      className="text-xs text-ink-subtle hover:text-ink-primary transition-colors text-center pt-1"
                    >
                      View all {activeCategoryBreakdown.length} categories →
                    </Link>
                  ) : null
                }
              />
            )}
          </div>
        </div>
      )}

      {/* Optional Triage, Leaks & Wallets Deck */}
      {widgets.whatChanged && (
        <WhatChangedCard
          periodDrivers={data?.periodDrivers}
          triageSummary={data?.triageSummary}
          weeklyDigest={data?.weeklyDigest}
          currency={currency}
        />
      )}

      {widgets.leaks && (
        <MoneyLeaksFeed
          merchantIntelligence={data?.merchantIntelligence}
          categoryBreakdown={categoryBreakdown}
          planning={planning}
          pace={pace}
          currency={currency}
        />
      )}

      {/* Actionable Planning Strip */}
      {widgets.planningStrip && (
        <DashboardPlanningStrip
          planning={planning}
          currency={currency}
          topActiveGoal={topActiveGoal}
          nextDueBill={nextDueBill}
          onOpenGoalModal={() => {
            setContribAmount("");
            setGoalModalOpen(true);
          }}
          onQuickMarkPaid={handleQuickMarkPaid}
          isMarkingPaid={processRecurring.isPending}
        />
      )}

      {/* AI Insights Highlight Strip */}
      {widgets.aiStrip && (
      <div className="ui-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-tint flex items-center justify-center text-ink-secondary shrink-0">
            <BiBot size={19} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-ink-primary">
                {cachedInsight
                  ? `AI Financial Health: ${cachedInsight.healthScore}/100 (${cachedInsight.healthLabel})`
                  : "AI Spend Analysis & Statement Importer"}
              </span>
            </div>
            <p className="text-xs text-ink-subtle mt-0.5 truncate">
              {cachedInsight
                ? cachedInsight.headline
                : "Upload PDF, CSV, or Excel bank statements or generate AI spending & usage trend insights."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/import"
            className="px-4 py-2 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-body transition-colors"
          >
            Import Statement
          </Link>
          <Link
            href="/dashboard/insights"
            className="px-4 py-2 rounded-full bg-cta hover:bg-cta-hover text-cta-ink text-xs font-medium transition-colors"
          >
            {cachedInsight ? "View Full Analysis →" : "Analyze Trends →"}
          </Link>
        </div>
      </div>
      )}

      {/* Quick Goal Contribution Modal */}
      <Modal
        isOpen={goalModalOpen && Boolean(topActiveGoal)}
        onClose={() => setGoalModalOpen(false)}
        title={`Contribute to ${topActiveGoal?.name || "Goal"}`}
        subtitle={
          topActiveGoal
            ? `${cFormat(topActiveGoal.current_amount, { currency })} saved of ${cFormat(
                topActiveGoal.target_amount,
                { currency }
              )}`
            : ""
        }
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleQuickContribute} className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {QUICK_GOAL_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setContribAmount(String(chip))}
                className="px-3 py-1.5 rounded-full bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs text-ink-secondary cursor-pointer transition-colors tabular-nums"
              >
                +{symbol}
                {chip}
              </button>
            ))}
          </div>

          <div className="flex items-center bg-surface-elevated border border-line rounded-xl px-4 py-2.5 gap-2">
            <span className="text-sm text-ink-muted">{symbol}</span>
            <input
              type="number"
              placeholder="Enter amount"
              value={contribAmount}
              onChange={(e) => setContribAmount(e.target.value)}
              autoFocus
              className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-placeholder focus:outline-none tabular-nums"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="px-4 py-2 rounded-full text-sm bg-surface-elevated text-ink-body hover:bg-surface-hover cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateGoal.isPending}
              className="px-5 py-2 rounded-full text-sm font-medium bg-cta text-cta-ink hover:bg-cta-hover cursor-pointer transition-colors disabled:opacity-60"
            >
              {updateGoal.isPending ? "Saving..." : "Add Funds"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Decision Simulator Modal */}
      <CanIAffordItModal
        isOpen={affordModalOpen}
        onClose={() => setAffordModalOpen(false)}
        summary={summary}
        pace={pace}
        planning={planning}
        categories={categoryBreakdown}
        currency={currency}
      />
    </div>
  );
}
