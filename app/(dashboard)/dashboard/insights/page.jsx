"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BiBot,
  BiCalendar,
  BiCoffee,
  BiRefresh,
  BiStore,
  BiTrendingUp,
  BiUserCheck,
} from "react-icons/bi";
import { toast } from "sonner";
import ProgressRing from "@/app/components/ProgressRing";
import TopMerchantsBarChart from "@/app/components/charts/TopMerchantsBarChart";
import DayOfWeekSpendChart from "@/app/components/charts/DayOfWeekSpendChart";
import SpendingCalendarHeatmap from "@/app/components/charts/SpendingCalendarHeatmap";
import TagSpendChart from "@/app/components/charts/TagSpendChart";
import RunwayLineChart from "@/app/components/charts/RunwayLineChart";
import MonthlyTrajectoryChart from "@/app/components/charts/MonthlyTrajectoryChart";
import { useAuth } from "@/app/contexts/AuthContext";
import {
  useAnalytics,
  usePlanningMutations,
  usePlanningOverview,
} from "@/app/hooks/useFinanceData";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import { AiApi } from "@/app/services/ApiClient";
import {
  DEFAULT_AI_SETTINGS,
  getActiveAiRequestConfig,
  loadAiSettings,
} from "@/app/utils/aiSettings";
import { cFormat } from "@/app/utils/currencyFormat";
import AiReportSection from "./components/AiReportSection";
import AskFinancesCard from "./components/AskFinancesCard";

const INSIGHTS_CACHE_PREFIX = "fintrack_ai_insights_v1";

function cacheKey(userId, period) {
  return `${INSIGHTS_CACHE_PREFIX}:${userId || "anon"}:${period}`;
}

export default function InsightsPage() {
  const { user } = useAuth();
  const currency = user?.currency || "INR";

  const { period } = useGlobalPeriod();
  const [mounted, setMounted] = useState(false);
  const [aiSettings, setAiSettings] = useState(DEFAULT_AI_SETTINGS);
  const [envConfigured, setEnvConfigured] = useState({ gemini: false, claude: false });
  const [report, setReport] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const { data: analyticsData } = useAnalytics(period);
  const { data: planning } = usePlanningOverview();
  const { createRecurring } = usePlanningMutations();
  const merchantIntel = analyticsData?.merchantIntelligence;
  const topMerchants = merchantIntel?.topMerchants || [];
  const microSpend = merchantIntel?.microSpendSummary;
  const splitsSummary = analyticsData?.splitsSummary;
  const salaryCycle = analyticsData?.salaryCycle;
  const pace = analyticsData?.spendingPace;

  useEffect(() => {
    setMounted(true);
    setAiSettings(loadAiSettings());
    if (user) {
      AiApi.getStatus()
        .then((res) => {
          if (res?.envConfigured) setEnvConfigured(res.envConfigured);
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(cacheKey(user?.id, period));
      setReport(saved ? JSON.parse(saved) : null);
      setError(null);
    } catch {
      setReport(null);
    }
  }, [user?.id, period]);

  const activeAi = getActiveAiRequestConfig(aiSettings);
  const hasKeyForActive =
    mounted &&
    Boolean(
      activeAi.apiKey ||
        (activeAi.provider === "claude" ? envConfigured.claude : envConfigured.gemini)
    );

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await AiApi.generateInsights({
        period,
        provider: activeAi.provider,
        apiKey: activeAi.apiKey,
        model: activeAi.model,
      });
      setReport(res);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(cacheKey(user?.id, period), JSON.stringify(res));
      }
      toast.success("AI financial analysis updated");
    } catch (err) {
      setError(err.message || "Failed to generate AI insights");
      toast.error(err.message || "Failed to generate AI insights");
    } finally {
      setGenerating(false);
    }
  };

  const insights = report?.insights;
  const score = insights?.healthScore ?? 0;
  const scoreColor =
    score >= 75
      ? "text-green-100"
      : score >= 50
      ? "text-accent"
      : "text-red-100";

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Top Controls Bar */}
      <section className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-5 flex flex-wrap items-center justify-between gap-4 animate-fade-up">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-tint flex items-center justify-center text-ink-secondary shrink-0">
            <BiBot size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-normal text-ink-primary">
              AI Spend Analysis &amp; Usage Trends
            </h2>
            <p className="text-xs text-ink-subtle truncate">
              Engine:{" "}
              <span className="text-ink-secondary">
                {activeAi.provider === "claude" ? "Claude" : "Gemini"} ({activeAi.model})
              </span>
              {!hasKeyForActive && (
                <>
                  {" · "}
                  <Link
                    href="/dashboard/preferences"
                    className="text-red-100 underline"
                  >
                    Add API key in Preferences
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/import"
            className="px-4 py-2 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-xs sm:text-sm text-ink-body transition-colors"
          >
            Import Statement
          </Link>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="bg-cta hover:bg-cta-hover text-cta-ink inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs sm:text-sm font-medium cursor-pointer transition-colors disabled:opacity-60"
          >
            <BiRefresh size={16} className={generating ? "animate-spin" : ""} />
            <span>
              {generating
                ? "Analyzing..."
                : report
                ? "Refresh Analysis"
                : "Generate Analysis"}
            </span>
          </button>
        </div>
      </section>

      {/* Salary Cycle Pacing Banner */}
      {salaryCycle && (
        <section className="bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 animate-fade-up">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint flex items-center justify-center text-ink-secondary shrink-0">
              <BiCalendar size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-medium text-ink-primary">
                  Salary-Cycle Budgeting (Payday to Payday)
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-green-10 text-green-100 font-medium">
                  Active Cycle
                </span>
              </div>
              <p className="text-xs text-ink-subtle mt-0.5">
                Cycle anchor: Payday on day {salaryCycle.payday} · {salaryCycle.daysRemaining} days left until next paycheck
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <div className="bg-surface px-4 py-2 rounded-xl border border-line-subtle">
              <span className="text-ink-subtle block text-[11px]">Daily Safe Allowance</span>
              <span className="text-sm sm:text-base font-medium text-ink-primary tabular-nums">
                {cFormat(pace?.dailyAllowance || 0, { currency })}/day
              </span>
            </div>
            <div className="bg-surface px-4 py-2 rounded-xl border border-line-subtle">
              <span className="text-ink-subtle block text-[11px]">Cycle Burn Rate</span>
              <span className="text-sm sm:text-base font-medium text-ink-secondary tabular-nums">
                {cFormat(pace?.spent || 0, { currency })} / {cFormat(salaryCycle.salaryAmount || pace?.spendingCap || 0, { currency })}
              </span>
            </div>
          </div>

          {/* Runway Line Graph */}
          <div className="mt-4 pt-3 border-t border-line-faint">
            <RunwayLineChart
              dailyTrend={analyticsData?.dailyTrend || []}
              dailyAllowance={pace?.dailyAllowance || 0}
              currency={currency}
              height={160}
            />
          </div>
        </section>
      )}

      {/* Habit Radar: Top Merchants & Micro-Spend Leakage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top Merchants Leaderboard */}
        <div className="lg:col-span-7 bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4 animate-fade-up">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BiStore size={18} className="text-ink-secondary" />
              <h3 className="text-base font-medium text-ink-primary">
                Top Merchants &amp; Frequency
              </h3>
            </div>
            <span className="text-xs text-ink-subtle">
              {topMerchants.length} top spend spots
            </span>
          </div>

          {topMerchants.length === 0 ? (
            <p className="text-xs sm:text-sm text-ink-subtle py-4">
              No merchant transactions recorded in this period.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="pb-2 border-b border-line-faint">
                <TopMerchantsBarChart
                  merchants={topMerchants}
                  currency={currency}
                  height={160}
                />
              </div>
              <div className="flex flex-col gap-2.5">
                {topMerchants.map((m, idx) => (
                <div
                  key={`${m.name}-${idx}`}
                  className="bg-surface border border-line-faint rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-ink-muted w-5">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-medium text-ink-primary truncate">
                        {m.name}
                      </span>
                    </div>
                    <div className="text-xs text-ink-subtle mt-0.5 pl-7">
                      {m.category} · {m.transactionCount}{" "}
                      {m.transactionCount === 1 ? "visit" : "visits"}
                      {m.transactionCount > 1 ? ` (avg ${cFormat(m.avgTicketSize, { currency })})` : ""}
                    </div>
                  </div>
                  <div className="text-sm font-medium text-ink-primary tabular-nums shrink-0">
                    {cFormat(m.totalSpent, { currency })}
                  </div>
                </div>
              ))}
              </div>
            </div>
          )}
        </div>

        {/* Micro-Spend Leakage Radar */}
        <div className="lg:col-span-5 bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col justify-between gap-4 animate-fade-up">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BiCoffee size={18} className="text-ink-secondary" />
                <h3 className="text-base font-medium text-ink-primary">
                  Small-Spend Leakage (≤ {cFormat(200, { currency })})
                </h3>
              </div>
              {microSpend && (
                <span className="px-2 py-0.5 rounded-full text-xs bg-tint text-ink-secondary font-medium tabular-nums">
                  {microSpend.percentOfExpenses}% of spend
                </span>
              )}
            </div>

            <p className="text-xs text-ink-subtle leading-relaxed">
              Frequent micro-spends like daily breakfast, chai, and metro taps silently add up across your monthly statement.
            </p>

            <div className="grid grid-cols-2 gap-3 mt-1">
              <div className="bg-surface p-3 rounded-xl border border-line-subtle">
                <div className="text-xs text-ink-subtle">Micro Payments</div>
                <div className="text-base font-medium text-ink-primary mt-1 tabular-nums">
                  {microSpend?.count || 0} taps
                </div>
              </div>
              <div className="bg-surface p-3 rounded-xl border border-line-subtle">
                <div className="text-xs text-ink-subtle">Total Leakage</div>
                <div className="text-base font-medium text-ink-primary mt-1 tabular-nums">
                  {cFormat(microSpend?.totalAmount || 0, { currency })}
                </div>
              </div>
            </div>

            {microSpend?.topMicroSpots?.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-line-faint">
                <span className="text-xs text-ink-subtle font-normal">
                  Top Frequent Micro-Spend Spots:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {microSpend.topMicroSpots.map((spot, i) => (
                    <span
                      key={`${spot.name}-${i}`}
                      className="px-2.5 py-1 rounded-full text-xs bg-surface border border-line-subtle text-ink-secondary"
                    >
                      {spot.name}: {cFormat(spot.total, { currency })}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="text-[11px] text-ink-subtle bg-surface p-3 rounded-xl border border-line-faint">
            Tip: Daily small payments under{" "}
            {cFormat(microSpend?.threshold || 200, { currency })} account for{" "}
            {microSpend?.count || 0} debits. Tagging these as Food or Travel prevents unbudgeted cashflow leakage.
          </div>
        </div>
      </div>

      {/* Friend Splits & Lending Tracker */}
      {splitsSummary?.byPerson?.length > 0 && (
        <section className="bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BiUserCheck size={19} className="text-ink-secondary" />
              <h3 className="text-base font-medium text-ink-primary">
                Friend Splits &amp; Lending Tracker (&quot;Who Owes Me&quot;)
              </h3>
            </div>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="text-ink-muted">
                Total Lent:{" "}
                <span className="font-medium text-ink-primary">
                  {cFormat(splitsSummary.totalLent, { currency })}
                </span>
              </span>
              <span className="text-ink-muted">
                Settled:{" "}
                <span className="font-medium text-green-100">
                  {cFormat(splitsSummary.totalSettled, { currency })}
                </span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {splitsSummary.byPerson.map((friend) => (
              <div
                key={friend.person}
                className="bg-surface border border-line-subtle rounded-xl p-4 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-ink-primary truncate block">
                      {friend.person}
                    </span>
                    <span className="text-xs text-ink-subtle">
                      {friend.transactionCount}{" "}
                      {friend.transactionCount === 1 ? "entry" : "entries"}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      friend.status === "owes_you"
                        ? "bg-tint-active text-ink-primary"
                        : friend.status === "settled"
                        ? "bg-green-10 text-green-100"
                        : "bg-red-10 text-red-100"
                    }`}
                  >
                    {friend.status === "owes_you"
                      ? "Owes you"
                      : friend.status === "settled"
                      ? "Settled"
                      : "You owe"}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-line-faint text-xs">
                  <span className="text-ink-subtle">Balance</span>
                  <span className="text-sm font-medium text-ink-primary tabular-nums">
                    {cFormat(Math.abs(friend.balance), { currency })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Behavioral Spend Patterns: Day of Week & Tag Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-up">
        {/* Day-of-Week Profile */}
        <div className="lg:col-span-7 bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BiCalendar size={18} className="text-ink-secondary" />
              <h3 className="text-base font-medium text-ink-primary">
                Day-of-Week Spending Profile
              </h3>
            </div>
            <span className="text-xs text-ink-subtle">Mon – Sun Activity</span>
          </div>
          <DayOfWeekSpendChart
            dayOfWeekProfile={analyticsData?.dayOfWeekProfile}
            currency={currency}
            height={190}
          />
        </div>

        {/* Tag & Project Spend Breakdown */}
        <div className="lg:col-span-5 bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-medium text-ink-primary">
              Tag &amp; Project Spend
            </h3>
            <span className="text-xs text-ink-subtle">
              {analyticsData?.tagBreakdown?.length || 0} active tags
            </span>
          </div>
          <TagSpendChart
            tagBreakdown={analyticsData?.tagBreakdown || []}
            currency={currency}
            height={190}
          />
        </div>
      </section>

      {/* 6-Month Cashflow Trajectory */}
      {(analyticsData?.monthlyTrajectory || []).some((m) => m.income > 0 || m.expense > 0) && (
        <section className="bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col gap-3 animate-fade-up">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-ink-primary">
                6-Month Income, Expense &amp; Savings Trajectory
              </h3>
              <p className="text-xs text-ink-subtle mt-0.5">
                Compare monthly cashflow and net savings across the past 6 months.
              </p>
            </div>
          </div>
          <MonthlyTrajectoryChart
            data={analyticsData?.monthlyTrajectory || []}
            currency={currency}
            height={220}
          />
        </section>
      )}

      {/* Interactive Ask Your Finances & Auto-Detected Subscriptions */}
      <AskFinancesCard
        period={period}
        activeAi={activeAi}
        detectedSubscriptions={analyticsData?.detectedSubscriptions || []}
        existingRecurring={planning?.recurring || []}
        currency={currency}
        onTrackRecurring={async (sub) => {
          try {
            await createRecurring.mutateAsync({
              title: sub.payee,
              type: "expense",
              amount: sub.avgAmount,
              frequency: sub.estimatedFrequency,
              next_due_date: new Date().toISOString().slice(0, 10),
              category: sub.category || "Bills & Utilities",
              wallet: sub.wallet || "Cash",
              auto_reserve: true,
              notes: "Auto-detected from transaction history",
            });
            toast.success(`Added "${sub.payee}" to Recurring Bills`);
          } catch (err) {
            toast.error(err.message || "Failed to track recurring charge");
            throw err;
          }
        }}
      />

      {/* Spending Calendar Matrix Heatmap */}
      <section className="bg-surface-elevated/50 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4 animate-fade-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BiCalendar size={18} className="text-ink-secondary" />
            <h3 className="text-base font-medium text-ink-primary">
              Monthly Spending Intensity Calendar
            </h3>
          </div>
          <span className="text-xs text-ink-subtle">Daily spend distribution</span>
        </div>
        <SpendingCalendarHeatmap
          calendarHeatmap={analyticsData?.calendarHeatmap || []}
          dailyAllowance={pace?.dailyAllowance || 0}
          currency={currency}
        />
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-red-10 text-red-100 text-sm">
          {error}
        </div>
      )}

      {!insights ? (
        <div className="bg-surface-elevated/40 border border-line-subtle rounded-2xl p-8 sm:p-12 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-tint flex items-center justify-center text-ink-secondary">
            <BiTrendingUp size={26} />
          </div>
          <div className="max-w-md">
            <h3 className="text-lg font-normal text-ink-primary">
              Generate your on-demand financial report
            </h3>
            <p className="text-xs sm:text-sm text-ink-subtle mt-1.5 leading-relaxed">
              Analyze your category mix, spending pace, recurring leaks, and monthly cashflow trends using your own Gemini or Claude API key.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 mt-1">
            {!hasKeyForActive && (
              <Link
                href="/dashboard/preferences"
                className="px-5 py-2.5 rounded-full bg-surface hover:bg-surface-hover border border-line text-sm text-ink-secondary transition-colors"
              >
                Add API Key in Preferences
              </Link>
            )}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="px-6 py-2.5 rounded-full bg-cta hover:bg-cta-hover text-cta-ink text-sm font-medium cursor-pointer transition-colors disabled:opacity-60"
            >
              {generating ? "Generating..." : "Analyze My Finances"}
            </button>
          </div>
        </div>
      ) : (
        <AiReportSection
          report={report}
          insights={insights}
          score={score}
          scoreColor={scoreColor}
          currency={currency}
        />
      )}
    </div>
  );
}

