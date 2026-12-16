"use client";

import Link from "next/link";
import { BiErrorCircle, BiTrendingDown, BiTrendingUp } from "react-icons/bi";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import { cFormat } from "@/app/utils/currencyFormat";
import AggregationTransactionsPane from "./AggregationTransactionsPane";

export default function WhatChangedCard({
  periodDrivers,
  triageSummary,
  weeklyDigest,
  currency = "INR",
}) {
  const { period } = useGlobalPeriod();
  const { open: openRhs } = useRhsSidebarStore();
  const catDrivers = periodDrivers?.topCategoryDrivers || [];
  const merchDrivers = periodDrivers?.topMerchantDrivers || [];
  const expenseDelta = periodDrivers?.expenseDelta || 0;
  const uncatCount = triageSummary?.uncategorizedCount || 0;
  const uncatTotal = triageSummary?.uncategorizedTotal || 0;
  const hasWeekly = (weeklyDigest?.thisWeekExpense || 0) > 0 || (weeklyDigest?.lastWeekExpense || 0) > 0;

  if (catDrivers.length === 0 && uncatCount === 0 && !hasWeekly) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4">
      {hasWeekly && (
        <div className="bg-surface-elevated/45 border border-line-subtle rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="text-ink-body">
            <span className="font-medium text-ink-primary">Weekly Recap:</span>{" "}
            Spent{" "}
            <span className="font-medium text-ink-primary tabular-nums">
              {cFormat(weeklyDigest.thisWeekExpense, { currency })}
            </span>{" "}
            in the last 7 days (
            <span
              className={`tabular-nums font-medium ${
                weeklyDigest.delta > 0 ? "text-red-100" : "text-green-100"
              }`}
            >
              {weeklyDigest.delta >= 0 ? "+" : "-"}
              {cFormat(Math.abs(weeklyDigest.delta), { currency })} vs. prior week
            </span>
            )
            {weeklyDigest.topCategory
              ? ` · ${weeklyDigest.topCategory} was ${weeklyDigest.topCategoryShare}% of it`
              : ""}
            .
          </span>
        </div>
      )}
      {uncatCount > 0 && (
        <div className="bg-accent-soft/50 border border-accent/25 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <BiErrorCircle size={18} className="text-accent shrink-0" />
            <span className="text-ink-primary">
              <span className="font-medium">{uncatCount} uncategorized</span>{" "}
              {uncatCount === 1 ? "transaction" : "transactions"} (
              <span className="tabular-nums font-medium">
                {cFormat(uncatTotal, { currency })}
              </span>
              ) — categorize them so your budgets and charts stay accurate.
            </span>
          </div>
          <Link
            href="/dashboard/transactions?category=Uncategorized"
            className="px-3.5 py-1.5 rounded-full bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs font-medium text-ink-primary transition-colors"
          >
            Review Now →
          </Link>
        </div>
      )}

      {catDrivers.length > 0 && (
        <div className="bg-surface-elevated/45 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-normal text-ink-secondary">
                What Changed vs. Last Month
              </h3>
              <p className="text-xs text-ink-subtle mt-0.5">
                {expenseDelta >= 0 ? "Spending is up" : "Spending is down"}{" "}
                <span
                  className={`font-medium tabular-nums ${
                    expenseDelta > 0 ? "text-red-100" : "text-green-100"
                  }`}
                >
                  {expenseDelta >= 0 ? "+" : "-"}
                  {cFormat(Math.abs(expenseDelta), { currency })}
                </span>{" "}
                compared to last month, driven by these categories and merchants.
              </p>
            </div>
            <Link
              href="/dashboard/insights"
              className="text-xs text-ink-subtle hover:text-ink-primary transition-colors"
            >
              Deep Dive →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs text-ink-subtle">Top Category Drivers</span>
              <div className="flex flex-col gap-1.5">
                {catDrivers.slice(0, 4).map((item) => {
                  const isUp = item.delta > 0;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() =>
                        openRhs(AggregationTransactionsPane, {
                          title: item.name,
                          category: item.name,
                          type: "expense",
                          period,
                        })
                      }
                      className="w-full text-left flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-line-faint transition-colors text-xs sm:text-sm cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isUp ? (
                          <BiTrendingUp size={15} className="text-red-100 shrink-0" />
                        ) : (
                          <BiTrendingDown size={15} className="text-green-100 shrink-0" />
                        )}
                        <span className="text-ink-primary truncate">{item.name}</span>
                      </div>
                      <span
                        className={`font-medium tabular-nums shrink-0 ${
                          isUp ? "text-red-100" : "text-green-100"
                        }`}
                      >
                        {isUp ? "+" : "-"}
                        {cFormat(Math.abs(item.delta), { currency })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {merchDrivers.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs text-ink-subtle">Top Merchant Shifts</span>
                <div className="flex flex-col gap-1.5">
                  {merchDrivers.slice(0, 4).map((m) => {
                    const isUp = m.delta > 0;
                    return (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() =>
                          openRhs(AggregationTransactionsPane, {
                            title: m.name,
                            search: m.name,
                            type: "expense",
                            period,
                          })
                        }
                        className="w-full text-left flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-line-faint transition-colors text-xs sm:text-sm cursor-pointer"
                      >
                        <span className="text-ink-body truncate">{m.name}</span>
                        <span
                          className={`font-medium tabular-nums shrink-0 ${
                            isUp ? "text-red-100" : "text-green-100"
                          }`}
                        >
                          {isUp ? "+" : "-"}
                          {cFormat(Math.abs(m.delta), { currency })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
