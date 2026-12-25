"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BiCalendarCheck,
  BiPieChartAlt2,
  BiTargetLock,
  BiUserCheck,
} from "react-icons/bi";
import { useAuth } from "@/app/contexts/AuthContext";
import { usePlanningOverview } from "@/app/hooks/useFinanceData";
import { PageHeader, SegmentedTabs } from "@/app/components/ui/WorkspacePrimitives";
import CashflowSection from "./components/CashflowSection";
import GoalsSection from "./components/GoalsSection";
import RecurringSection from "./components/RecurringSection";
import DebtsSection from "./components/DebtsSection";

const TABS = [
  { key: "cashflow", label: "Cashflow & Allocation", icon: BiPieChartAlt2 },
  { key: "goals", label: "Savings Goals", icon: BiTargetLock },
  { key: "recurring", label: "Recurring Bills & Income", icon: BiCalendarCheck },
  { key: "debts", label: "Debts & Loans", icon: BiUserCheck },
];

function PlanningContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.key === initialTab) ? initialTab : "cashflow"
  );
  const [autoOpenGoalModal, setAutoOpenGoalModal] = useState(false);

  useEffect(() => {
    if (initialTab && TABS.some((t) => t.key === initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const { user } = useAuth();
  const currency = user?.currency || "INR";
  const { data: planning, isLoading } = usePlanningOverview();

  const activeGoalsCount = planning?.goalsSummary?.activeCount || 0;
  const attentionBillsCount =
    (planning?.recurringSummary?.overdueCount || 0) +
    (planning?.recurringSummary?.dueSoonCount || 0);
  const openDebtsCount = planning?.debtsSummary?.openDebtsCount || 0;

  return (
    <div className="flex flex-col gap-5 pb-8">
      <PageHeader
        title="Plan & autopilot"
        subtitle="Cashflow allocation, savings goals, recurring bills, and debts"
        actions={
          <>
            <Link
              href="/dashboard/budgets"
              className="ui-btn-secondary px-3.5 py-2 text-xs inline-flex items-center"
            >
              Budgets →
            </Link>
            <Link
              href="/dashboard/categories"
              className="ui-btn-secondary px-3.5 py-2 text-xs inline-flex items-center"
            >
              Categories →
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          layoutId="planning-tabs"
          value={activeTab}
          onChange={setActiveTab}
          tabs={TABS.map((tab) => {
            const badge =
              tab.key === "goals" && activeGoalsCount > 0
                ? activeGoalsCount
                : tab.key === "recurring" && attentionBillsCount > 0
                ? attentionBillsCount
                : tab.key === "debts" && openDebtsCount > 0
                ? openDebtsCount
                : null;
            return {
              ...tab,
              badge,
              badgeTone:
                tab.key === "recurring" &&
                (planning?.recurringSummary?.overdueCount || 0) > 0
                  ? "red"
                  : "neutral",
            };
          })}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 bg-surface-elevated rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div key={activeTab} className="animate-fade-up">
          {activeTab === "goals" ? (
            <GoalsSection
              planning={planning}
              currency={currency}
              autoOpenCreate={autoOpenGoalModal}
              onAutoOpenConsumed={() => setAutoOpenGoalModal(false)}
            />
          ) : activeTab === "recurring" ? (
            <RecurringSection planning={planning} currency={currency} />
          ) : activeTab === "debts" ? (
            <DebtsSection planning={planning} currency={currency} />
          ) : (
            <CashflowSection
              planning={planning}
              currency={currency}
              onNavigateTab={setActiveTab}
              onAddGoal={() => {
                setAutoOpenGoalModal(true);
                setActiveTab("goals");
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-48 bg-surface-elevated rounded-2xl animate-pulse" />
      }
    >
      <PlanningContent />
    </Suspense>
  );
}
