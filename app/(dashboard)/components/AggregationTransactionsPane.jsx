"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BiChevronLeft, BiChevronRight, BiEdit } from "react-icons/bi";
import LoadingAnim from "@/app/components/LoadingAnim";
import RenderIcon from "@/app/components/RenderIcon";
import { useAuth } from "@/app/contexts/AuthContext";
import { useAnalytics, useTransactionsInfinite } from "@/app/hooks/useFinanceData";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import { cFormat } from "@/app/utils/currencyFormat";
import { getPeriodDateBounds, getPeriodLabel } from "@/app/utils/dateBounds";
import AddTransactionSidebar from "./AddTransactionSidebar";

function normalizeTx(txn) {
  const txMeta = txn.transaction || {};
  const createdDate = txn.created_at
    ? new Date(txn.created_at)
    : txn.date
    ? new Date(txn.date)
    : null;
  const validDate = createdDate && !Number.isNaN(createdDate.getTime()) ? createdDate : null;

  return {
    ...txn,
    dateLabel: validDate
      ? validDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "",
    dateTimeLabel: validDate
      ? validDate.toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      : "",
    resolvedCategory:
      (typeof txn.category === "string" ? txn.category : txn.category?.name) ||
      (typeof txMeta.category === "string" ? txMeta.category : txMeta.category?.name) ||
      "Uncategorized",
    resolvedSubcategory:
      (typeof txn.subcategory === "string" ? txn.subcategory : txn.subcategory?.name) ||
      (typeof txMeta.subcategory === "string" ? txMeta.subcategory : txMeta.subcategory?.name) ||
      null,
    resolvedWallet:
      (typeof txn.wallet === "string" ? txn.wallet : txn.wallet?.name) ||
      (typeof txMeta.wallet === "string" ? txMeta.wallet : txMeta.wallet?.name) ||
      "Cash",
    resolvedToWallet:
      (typeof txn.to_wallet === "string" ? txn.to_wallet : txn.to_wallet?.name) ||
      (typeof txMeta.to_wallet === "string" ? txMeta.to_wallet : txMeta.to_wallet?.name) ||
      "",
    resolvedNote: txn.note || txMeta.note || "",
    resolvedPayee: txn.payee || txMeta.payee || "",
    resolvedClosingBalance: txMeta.closing_balance ?? null,
    resolvedTags: Array.isArray(txn.tags)
      ? txn.tags
      : Array.isArray(txMeta.tags)
      ? txMeta.tags
      : [],
    resolvedSplits: Array.isArray(txn.splits)
      ? txn.splits
      : Array.isArray(txMeta.splits)
      ? txMeta.splits
      : [],
  };
}

function TransactionQuickView({ tx, currency, backLabel, onBack, onEdit, showBack = true }) {
  const isExpense = tx.type === "expense";
  const isIncome = tx.type === "income";
  const isTransfer = tx.type === "transfer";

  const typeLabel = isIncome ? "Income" : isTransfer ? "Transfer" : "Expense";
  const typeBadgeClass = isIncome
    ? "bg-emerald-500/10 text-emerald-500"
    : isTransfer
    ? "bg-sky-500/10 text-sky-500"
    : "bg-tint text-ink-secondary";

  const titleText = tx.resolvedNote || tx.resolvedPayee || tx.resolvedCategory;

  return (
    <div className="h-full flex flex-col gap-4">
      {showBack && (
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line-subtle">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink-primary px-2.5 py-1.5 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle transition-colors cursor-pointer"
          >
            <BiChevronLeft size={16} />
            <span className="truncate max-w-[160px]">{backLabel}</span>
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary px-3 py-1.5 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle transition-colors cursor-pointer"
          >
            <BiEdit size={14} />
            <span>Edit</span>
          </button>
        </div>
      )}

      {/* Amount & Title Hero */}
      <div className="rounded-2xl bg-surface border border-line-faint p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${typeBadgeClass}`}>
            {typeLabel}
          </span>
          <div className="flex items-center gap-2">
            {tx.dateLabel && (
              <span className="text-xs text-ink-subtle tabular-nums">{tx.dateLabel}</span>
            )}
            {!showBack && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink-primary px-2.5 py-1 rounded-full bg-surface-elevated hover:bg-surface-hover border border-line-subtle transition-colors cursor-pointer"
              >
                <BiEdit size={13} />
                <span>Edit</span>
              </button>
            )}
          </div>
        </div>

        <div
          className={`text-2xl font-semibold tabular-nums mt-1 ${
            isIncome ? "text-emerald-500" : "text-ink-primary"
          }`}
        >
          {isIncome ? "+" : isExpense ? "-" : ""}
          {cFormat(tx.amount, { currency })}
        </div>

        <div className="text-sm font-medium text-ink-body break-words">
          {titleText}
        </div>
      </div>

      {/* Key-Value Details */}
      <div className="flex-1 min-h-0 overflow-y-auto thin-scrollbar flex flex-col gap-3">
        <div className="rounded-2xl bg-surface border border-line-faint divide-y divide-line-faint text-xs sm:text-sm">
          {tx.dateTimeLabel && (
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-ink-subtle">Date & time</span>
              <span className="text-ink-primary tabular-nums text-right">
                {tx.dateTimeLabel}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-ink-subtle">{isTransfer ? "Route" : "Wallet"}</span>
            <span className="text-ink-primary text-right">
              {isTransfer && tx.resolvedToWallet
                ? `${tx.resolvedWallet} → ${tx.resolvedToWallet}`
                : tx.resolvedWallet}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-ink-subtle">Category</span>
            <span className="text-ink-primary text-right">
              {tx.resolvedCategory}
              {tx.resolvedSubcategory ? ` · ${tx.resolvedSubcategory}` : ""}
            </span>
          </div>

          {tx.resolvedPayee && (
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-ink-subtle">Payee</span>
              <span className="text-ink-primary text-right break-all">
                {tx.resolvedPayee}
              </span>
            </div>
          )}

          {tx.resolvedNote && (
            <div className="flex flex-col gap-1 px-4 py-3">
              <span className="text-ink-subtle">Note</span>
              <span className="text-ink-body text-xs leading-relaxed break-words">
                {tx.resolvedNote}
              </span>
            </div>
          )}

          {tx.resolvedClosingBalance !== null && tx.resolvedClosingBalance !== undefined && (
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-ink-subtle">Wallet balance after</span>
              <span className="text-ink-secondary tabular-nums">
                {cFormat(tx.resolvedClosingBalance, { currency })}
              </span>
            </div>
          )}
        </div>

        {tx.resolvedTags.length > 0 && (
          <div className="rounded-2xl bg-surface border border-line-faint p-4 flex flex-col gap-2">
            <span className="text-xs text-ink-subtle">Tags</span>
            <div className="flex flex-wrap gap-1.5">
              {tx.resolvedTags.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-0.5 rounded-full bg-tint text-xs text-ink-secondary"
                >
                  #{t}
                </span>
              ))}
            </div>
          </div>
        )}

        {tx.resolvedSplits.length > 0 && (
          <div className="rounded-2xl bg-surface border border-line-faint p-4 flex flex-col gap-2">
            <span className="text-xs text-ink-subtle">Split Breakdown</span>
            <div className="flex flex-col gap-1.5">
              {tx.resolvedSplits.map((sp, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-ink-body">
                    {typeof sp.category === "string" ? sp.category : sp.category?.name || "Split"}
                  </span>
                  <span className="text-ink-primary tabular-nums font-medium">
                    {cFormat(sp.amount, { currency })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Standalone RHS drawer pane for read-only Transaction Quick View.
 */
export function TransactionQuickViewPane({ transaction }) {
  const { user } = useAuth();
  const currency = user?.currency || "INR";
  const { open, close, setProps } = useRhsSidebarStore();

  useEffect(() => {
    setProps({ title: "Transaction Details" });
  }, [setProps]);

  const normalized = useMemo(
    () => (transaction ? normalizeTx(transaction) : null),
    [transaction]
  );

  if (!normalized) return null;

  return (
    <TransactionQuickView
      tx={normalized}
      currency={currency}
      backLabel="Close"
      showBack={false}
      onBack={close}
      onEdit={() => open(AddTransactionSidebar, { transaction })}
    />
  );
}

/**
 * Reusable RHS drawer pane for inspecting the underlying transactions
 * behind any category, merchant, tag, or wallet aggregation.
 * Clicking any transaction opens a read-only Quick View inside the drawer.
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
  const [selectedTx, setSelectedTx] = useState(null);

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
    () => (data?.pages || []).flatMap((p) => p?.items || []).map(normalizeTx),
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

  if (selectedTx) {
    return (
      <TransactionQuickView
        tx={selectedTx}
        currency={currency}
        backLabel={title}
        onBack={() => setSelectedTx(null)}
        onEdit={() => open(AddTransactionSidebar, { transaction: selectedTx })}
      />
    );
  }

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Compact Aggregation Summary Strip */}
      <div className="flex items-center gap-3 pb-3 border-b border-line-subtle">
        {(icon || color) && (
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: color ? `${color}1f` : "var(--theme-tint)",
              color: color || "var(--theme-ink-secondary)",
            }}
          >
            <RenderIcon
              icon={icon}
              name={title}
              props={{ className: "text-base" }}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs text-ink-subtle truncate">
            {displaySubtitle}
          </div>
          {totalAmount !== null && (
            <div className="text-base font-semibold text-ink-primary tabular-nums">
              {cFormat(totalAmount, { currency })}
            </div>
          )}
        </div>
        <span className="text-xs text-ink-subtle tabular-nums shrink-0">
          {transactions.length} {transactions.length === 1 ? "txn" : "txns"}
        </span>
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
              const txTitle = tx.resolvedNote || tx.resolvedPayee || tx.resolvedCategory;

              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="group w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface hover:bg-surface-hover border border-line-faint transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-medium text-ink-primary truncate">
                      {txTitle}
                    </div>
                    <div className="text-[11px] text-ink-subtle truncate flex items-center gap-1.5 mt-0.5">
                      {tx.dateLabel && (
                        <>
                          <span>{tx.dateLabel}</span>
                          <span>·</span>
                        </>
                      )}
                      <span className="truncate">{tx.resolvedWallet}</span>
                      {tx.resolvedSubcategory && (
                        <>
                          <span>·</span>
                          <span className="truncate">{tx.resolvedSubcategory}</span>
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
          Click any item for quick view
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
