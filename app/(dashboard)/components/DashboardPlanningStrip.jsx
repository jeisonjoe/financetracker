"use client";

import Link from "next/link";
import { BiCheckCircle, BiPlus } from "react-icons/bi";
import AnimatedNumber from "@/app/components/AnimatedNumber";
import { cFormat } from "@/app/utils/currencyFormat";

export default function DashboardPlanningStrip({
  planning,
  currency,
  topActiveGoal,
  nextDueBill,
  onOpenGoalModal,
  onQuickMarkPaid,
  isMarkingPaid,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Free to Spend Card */}
      <Link
        href="/dashboard/planning"
        className="bg-surface-elevated/40 hover:bg-surface-elevated/70 border border-line-subtle hover:border-line-strong rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition-all duration-200 hover:-translate-y-0.5"
      >
        <div className="flex items-center justify-between text-xs text-ink-subtle">
          <span>Free to Spend</span>
          <span>Cashflow Plan →</span>
        </div>
        <div
          className={`text-xl font-light tabular-nums ${
            (planning?.cashflow?.freeToSpend ?? 0) < 0
              ? "text-red-100"
              : "text-ink-primary"
          }`}
        >
          {planning?.cashflow?.plannedIncome > 0 ||
          planning?.cashflow?.actualIncomeThisMonth > 0 ? (
            <AnimatedNumber
              value={planning.cashflow.freeToSpend}
              currency={currency}
            />
          ) : (
            "Set income plan"
          )}
        </div>
        <div className="text-xs text-ink-subtle tabular-nums">
          Reserved:{" "}
          {cFormat(planning?.cashflow?.totalReserved ?? 0, { currency })}
        </div>
      </Link>

      {/* Actionable Savings Goals Card */}
      <div className="bg-surface-elevated/40 hover:bg-surface-elevated/70 border border-line-subtle hover:border-line-strong rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition-all duration-200">
        <div className="flex items-center justify-between text-xs text-ink-subtle">
          <Link
            href="/dashboard/planning?tab=goals"
            className="hover:text-ink-primary transition-colors"
          >
            Savings Goals →
          </Link>
          {topActiveGoal ? (
            <button
              type="button"
              onClick={onOpenGoalModal}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tint hover:bg-tint-active text-ink-primary text-[11px] font-medium cursor-pointer transition-colors"
            >
              <BiPlus size={13} />
              Contribute
            </button>
          ) : (
            <span>{planning?.goalsSummary?.activeCount ?? 0} active</span>
          )}
        </div>

        <Link
          href="/dashboard/planning?tab=goals"
          className="flex flex-col gap-2"
        >
          <div className="text-xl font-light text-ink-primary tabular-nums">
            <AnimatedNumber
              value={planning?.goalsSummary?.totalSaved ?? 0}
              currency={currency}
            />
            <span className="text-xs text-ink-subtle ml-1.5">
              / {cFormat(planning?.goalsSummary?.totalTarget ?? 0, { currency })}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-tint overflow-hidden">
            <div
              style={{
                width: `${planning?.goalsSummary?.overallProgressPercent ?? 0}%`,
              }}
              className="h-full rounded-full bg-green-100 transition-all duration-700 ease-out"
            />
          </div>
          {topActiveGoal && (
            <div className="text-xs text-ink-subtle truncate">
              Top goal: {topActiveGoal.name} ({topActiveGoal.progress_percent}%)
            </div>
          )}
        </Link>
      </div>

      {/* Actionable Upcoming Bills Card */}
      <div className="bg-surface-elevated/40 hover:bg-surface-elevated/70 border border-line-subtle hover:border-line-strong rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition-all duration-200">
        <div className="flex items-center justify-between text-xs text-ink-subtle">
          <Link
            href="/dashboard/planning?tab=recurring"
            className="hover:text-ink-primary transition-colors"
          >
            Upcoming Bills →
          </Link>
          <span
            className={
              (planning?.recurringSummary?.overdueCount ?? 0) > 0
                ? "text-red-100 font-medium"
                : ""
            }
          >
            {(planning?.recurringSummary?.overdueCount ?? 0) > 0
              ? `${planning.recurringSummary.overdueCount} overdue`
              : `${planning?.recurringSummary?.dueSoonCount ?? 0} due soon`}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <Link
            href="/dashboard/planning?tab=recurring"
            className="flex flex-col min-w-0"
          >
            <div className="text-xl font-light text-ink-primary tabular-nums">
              <AnimatedNumber
                value={planning?.recurringSummary?.dueThisMonthExpense ?? 0}
                currency={currency}
              />
            </div>
            <div className="text-xs text-ink-subtle truncate mt-1">
              {nextDueBill
                ? `Next: ${nextDueBill.title} (${
                    nextDueBill.days_until_due < 0
                      ? `${Math.abs(nextDueBill.days_until_due)}d overdue`
                      : nextDueBill.days_until_due === 0
                      ? "due today"
                      : `in ${nextDueBill.days_until_due}d`
                  })`
                : `Monthly recurring: ${cFormat(
                    planning?.recurringSummary?.monthlyExpense ?? 0,
                    { currency }
                  )}`}
            </div>
          </Link>

          {nextDueBill && nextDueBill.days_until_due <= 7 && (
            <button
              type="button"
              onClick={onQuickMarkPaid}
              disabled={isMarkingPaid}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cta hover:bg-cta-hover text-cta-ink text-xs font-medium shrink-0 cursor-pointer transition-colors disabled:opacity-60"
            >
              <BiCheckCircle size={14} />
              Mark Paid
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
