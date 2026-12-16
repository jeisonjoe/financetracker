"use client";

import { useMemo } from "react";
import Link from "next/link";
import { BiChevronRight, BiX } from "react-icons/bi";
import LoadingAnim from "@/app/components/LoadingAnim";
import RenderIcon from "@/app/components/RenderIcon";
import { useAuth } from "@/app/contexts/AuthContext";
import { useAnalytics, useTransactionsInfinite } from "@/app/hooks/useFinanceData";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import { cFormat } from "@/app/utils/currencyFormat";
import { getPeriodDateBounds, getPeriodLabel } from "@/app/utils/dateBounds";
import { formatDate } from "@/app/utils/formatters";
import AddTransactionSidebar from "./AddTransactionSidebar";

/**
 * Reusable RHS drawer pane for inspecting the underlying transactions
 * behind any category, merchant, tag, or wallet aggregation.
 * Clicking any transaction opens AddTransactionSidebar with full details.
 */
export default function AggregationTransactionsPane({
  title,
  subtitle = null,
  category = "",
  type = "",
  search = "",
  tag = "",
  wallet = "",
  period = "this_month",
  color = null,
  icon = null,
  totalAmount = null,
}) {
  const { user } = useAuth();
  const currency = user?.currency || "INR";
  const { open, close } = useRhsSidebarStore();

  const { data: salaryAnalytics } = useAnalytics(
    period === "salary_cycle" ? "salary_cycle" : undefined
  );

  const dateBounds = useMemo(() => {
    if (period === "salary_cycle" && salaryAnalytics?.salaryCycle?.lastSalaryDate) {
      return {
        startDate: salaryAnalytics.salaryCycle.lastSalaryDate,
        endDate: salaryAnalytics.salaryCycle.nextSalaryDate || null,
      };
    }
    return getPeriodDateBounds(period);
  }, [period, salaryAnalytics]);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useTransactionsInfinite({
    pageSize: 30,
    type,
    search,
    wallet,
    category,
    tag,
    startDate: dateBounds.startDate,
    endDate: dateBounds.endDate,
  });

  const transactions = useMemo(
    () => (data?.pages || []).flatMap((p) => p?.items || []),
    [data]
  );

  const displaySubtitle = subtitle || getPeriodLabel(period);

  const activityQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (search) params.set("search", search);
    if (type) params.set("type", type);
    const qs = params.toString();
    return qs ? `/dashboard/transactions?${qs}` : "/dashboard/transactions";
  }, [category, search, type]);

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-line-subtle">
        <div className="flex items-center gap-3 min-w-0">
          {(icon || color) && (
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: color ? `${color}1f` : "var(--theme-tint)",
                color: color || "var(--theme-ink-secondary)",
              }}
            >
              <RenderIcon
                icon={icon}
                name={title}
                props={{ className: "text-lg" }}
              />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-base font-medium text-ink-primary truncate">
              {title}
            </h3>
            <p className="text-xs text-ink-subtle truncate">
              {displaySubtitle}
              {totalAmount !== null
                ? ` · ${cFormat(totalAmount, { currency })}`
                : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={close}
          className="p-1.5 rounded-full text-ink-subtle hover:text-ink-primary hover:bg-surface-hover transition-colors cursor-pointer shrink-0"
          aria-label="Close"
        >
          <BiX size={20} />
        </button>
      </div>

      {/* Transaction List */}
      <div className="flex-1 min-h-0 overflow-y-auto thin-scrollbar pr-1 flex flex-col gap-1.5">
        {isLoading ? (
          <div className="py-12 flex justify-center">
            <LoadingAnim />
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-10 text-center flex flex-col gap-1">
            <span className="text-sm text-ink-subtle">
              No matching transactions found
            </span>
            <span className="text-xs text-ink-faint">
              Try switching the global period or opening the Activity tab.
            </span>
          </div>
        ) : (
          <>
            {transactions.map((tx) => {
              const isExpense = tx.type === "expense";
              const isIncome = tx.type === "income";
              const txTitle = tx.note || tx.category?.name || "Transaction";
              const walletName = tx.wallet?.name || tx.meta?.walletName || "Wallet";
              const subName = tx.subcategory?.name || tx.meta?.subcategory?.name;

              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => open(AddTransactionSidebar, { transaction: tx })}
                  className="group w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface hover:bg-surface-hover border border-line-faint transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-medium text-ink-primary truncate">
                      {txTitle}
                    </div>
                    <div className="text-[11px] text-ink-subtle truncate flex items-center gap-1.5 mt-0.5">
                      <span>{formatDate(tx.date, "MMM D, YYYY")}</span>
                      <span>·</span>
                      <span className="truncate">{walletName}</span>
                      {subName && (
                        <>
                          <span>·</span>
                          <span className="truncate">{subName}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-medium tabular-nums ${
                        isIncome
                          ? "text-emerald-500"
                          : isExpense
                          ? "text-ink-primary"
                          : "text-ink-secondary"
                      }`}
                    >
                      {isIncome ? "+" : isExpense ? "-" : ""}
                      {cFormat(tx.amount, { currency })}
                    </span>
                    <BiChevronRight
                      size={15}
                      className="text-ink-subtle group-hover:text-ink-primary transition-colors"
                    />
                  </div>
                </button>
              );
            })}

            {hasNextPage && (
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="mt-2 py-2 px-4 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-secondary transition-colors cursor-pointer disabled:opacity-60"
              >
                {isFetchingNextPage ? "Loading..." : "Load More"}
              </button>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-line-subtle flex items-center justify-between text-xs">
        <span className="text-ink-subtle tabular-nums">
          {transactions.length} {transactions.length === 1 ? "item" : "items"} shown
        </span>
        <Link
          href={activityQuery}
          onClick={close}
          className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink-primary font-medium transition-colors"
        >
          <span>Open in Activity</span>
          <BiChevronRight size={14} />
        </Link>
      </div>
    </div>
  );
}
