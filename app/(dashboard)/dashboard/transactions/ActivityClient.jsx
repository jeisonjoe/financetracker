"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BiCloudUpload,
  BiCoinStack,
  BiListUl,
  BiTransfer,
  BiTrendingDown,
  BiTrendingUp,
} from "react-icons/bi";
import { cFormat } from "@/app/utils/currencyFormat";
import { getPeriodLabel } from "@/app/utils/dateBounds";
import { useAuth } from "@/app/contexts/AuthContext";
import { useAnalytics } from "@/app/hooks/useFinanceData";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import { KpiCard, PageHeader } from "@/app/components/ui/WorkspacePrimitives";
import { STAGGER_CONTAINER } from "@/app/utils/motion";
import TransactionsWidget from "../../components/TransactionsWidget";

export default function ActivityClient() {
  const { user } = useAuth();
  const { period } = useGlobalPeriod();
  const currency = user?.currency || "INR";
  const { data } = useAnalytics(period);
  const [excludeTransfers, setExcludeTransfers] = useState(true);

  const summary = data?.summary || {
    income: 0,
    expense: 0,
    transfers: 0,
    balance: 0,
    count: 0,
    savingsRate: 0,
  };

  const transferTotal = Number(summary.transfers) || 0;
  const displayedIncome = Number(summary.income) || 0;
  const displayedExpense = excludeTransfers
    ? Number(summary.expense) || 0
    : (Number(summary.expense) || 0) + transferTotal;
  const displayedBalance = displayedIncome - displayedExpense;

  const rawSavingsRate =
    displayedIncome > 0
      ? Math.round(((displayedIncome - displayedExpense) / displayedIncome) * 100)
      : 0;

  let inflowsMeta = "No inflows this period";
  if (displayedIncome > 0) {
    if (!excludeTransfers && transferTotal > 0) {
      inflowsMeta = "Incl. transfer volume";
    } else if (rawSavingsRate >= 0) {
      inflowsMeta = `${rawSavingsRate}% savings rate`;
    } else if (transferTotal > 0) {
      inflowsMeta = "Transfers excluded";
    } else {
      inflowsMeta = "Outflows exceed inflows";
    }
  }

  const outflowsMeta =
    transferTotal > 0
      ? excludeTransfers
        ? `Excl. ${cFormat(transferTotal, { currency, decimals: 0 })} transfers`
        : `Incl. ${cFormat(transferTotal, { currency, decimals: 0 })} transfers`
      : "Expenses in selected window";

  const netMeta = excludeTransfers
    ? "Inflows minus outflows (excl. transfers)"
    : "Inflows minus outflows (incl. transfers)";

  const countMeta =
    transferTotal > 0
      ? excludeTransfers
        ? "Transfers excluded from totals"
        : "Transfers included in totals"
      : "Recorded entries";

  const dailyTrend = data?.dailyTrend || [];
  const incomeSpark = dailyTrend.map((d) => d.income || 0);
  const expenseSpark = dailyTrend.map((d) => d.expense || 0);
  const netSpark = dailyTrend.map((d) =>
    Math.max(0, (d.income || 0) - (d.expense || 0))
  );

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-5">
      <PageHeader
        title="Activity"
        subtitle={`All transactions for ${getPeriodLabel(period)?.toLowerCase() || "this period"}`}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={excludeTransfers}
              onClick={() => setExcludeTransfers((prev) => !prev)}
              className={`px-3 py-2 text-xs rounded-xl border inline-flex items-center gap-2 cursor-pointer transition-colors ${
                excludeTransfers
                  ? "bg-surface-elevated border-line-strong text-ink-primary font-medium"
                  : "bg-surface border-line-subtle text-ink-subtle hover:text-ink-primary hover:border-line"
              }`}
            >
              <BiTransfer size={14} className={excludeTransfers ? "text-info-100" : "text-ink-faint"} />
              <span>Exclude Transfers</span>
              <span
                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors ${
                  excludeTransfers ? "bg-info-100/80" : "bg-tint-active"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-surface-elevated transition-transform mt-0.5 ${
                    excludeTransfers ? "translate-x-3.5" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>
            <Link
              href="/import"
              className="ui-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <BiCloudUpload size={15} />
              <span>Import Statement</span>
            </Link>
          </div>
        }
      />

      <motion.div
        variants={STAGGER_CONTAINER}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 shrink-0"
      >
        <KpiCard
          label="Inflows"
          value={`+${cFormat(displayedIncome, { currency, decimals: 0 })}`}
          meta={inflowsMeta}
          icon={BiCoinStack}
          tone="green"
          sparkValues={incomeSpark}
          valueClassName="text-green-100"
        />
        <KpiCard
          label="Outflows"
          value={`-${cFormat(displayedExpense, { currency, decimals: 0 })}`}
          meta={outflowsMeta}
          icon={BiTrendingDown}
          tone="red"
          sparkValues={expenseSpark}
        />
        <KpiCard
          label="Net activity"
          value={`${displayedBalance >= 0 ? "+" : "-"}${cFormat(
            Math.abs(displayedBalance),
            { currency, decimals: 0 }
          )}`}
          meta={netMeta}
          icon={BiTrendingUp}
          tone={displayedBalance >= 0 ? "neutral" : "red"}
          sparkValues={netSpark}
          valueClassName={displayedBalance < 0 ? "text-red-100" : ""}
        />
        <KpiCard
          label="Transactions"
          value={String(summary.count)}
          meta={countMeta}
          icon={BiListUl}
          tone="neutral"
        />
      </motion.div>

      <div className="ui-card p-4 sm:p-5 flex flex-col flex-1 min-h-0">
        <Suspense fallback={null}>
          <TransactionsWidget
            showSearch={true}
            showFilters={true}
            excludeTransfers={excludeTransfers}
          />
        </Suspense>
      </div>
    </div>
  );
}
