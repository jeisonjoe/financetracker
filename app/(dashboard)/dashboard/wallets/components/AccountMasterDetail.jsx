"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BiChevronRight,
  BiEdit,
  BiHide,
  BiRevision,
  BiShow,
  BiTransfer,
  BiTrash,
} from "react-icons/bi";
import { cFormat, formatAmountParts } from "@/app/utils/currencyFormat";
import { useTransactionsInfinite } from "@/app/hooks/useFinanceData";

function getTypeDotClass(type) {
  if (type === "credit") return "bg-red-100";
  if (type === "cash") return "bg-green-100";
  if (type === "investment") return "bg-info-100";
  return "bg-accent";
}

export default function AccountMasterDetail({
  wallets = [],
  currency = "INR",
  totalBalance = 0,
  onReconcile,
  onEdit,
  onDelete,
  onTransfer,
  onSelectTransaction,
}) {
  const [activeId, setActiveId] = useState(wallets[0]?.id ?? null);
  const [balanceHidden, setBalanceHidden] = useState(false);

  useEffect(() => {
    if (wallets.length === 0) {
      setActiveId(null);
      return;
    }
    if (!wallets.some((w) => w.id === activeId)) {
      setActiveId(wallets[0].id);
    }
  }, [wallets, activeId]);

  const activeWallet = wallets.find((w) => w.id === activeId) || wallets[0] || null;

  const { data: recentTxData, isLoading: recentLoading } =
    useTransactionsInfinite({
      pageSize: 6,
      wallet: activeWallet?.name || "",
    });
  const recentTxns = recentTxData?.pages?.[0]?.items || [];

  if (!activeWallet) return null;

  const activeParts = formatAmountParts(activeWallet.balance, currency);
  const isCredit = activeWallet.type === "credit";
  const util = activeWallet.creditUtilization || 0;
  const hasTransfers =
    activeWallet.transferredIn > 0 || activeWallet.transferredOut > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Clean Account List */}
      <div className="lg:col-span-4 ui-card flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-line-faint flex items-center justify-between gap-2">
          <div>
            <div className="text-xs text-ink-subtle">Total balance</div>
            <div className="text-lg font-medium text-ink-primary tabular-nums mt-0.5">
              {balanceHidden
                ? "••••••"
                : cFormat(totalBalance, { currency, decimals: 0 })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBalanceHidden((prev) => !prev)}
            aria-label={balanceHidden ? "Show balances" : "Hide balances"}
            title={balanceHidden ? "Show balances" : "Hide balances"}
            className="p-2 rounded-lg bg-surface hover:bg-surface-hover border border-line-subtle text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
          >
            {balanceHidden ? <BiHide size={15} /> : <BiShow size={15} />}
          </button>
        </div>

        <div className="flex flex-col divide-y divide-line-faint">
          {wallets.map((wallet) => {
            const isSelected = wallet.id === activeWallet.id;
            const bal = Number(wallet.balance) || 0;

            return (
              <button
                key={wallet.id}
                type="button"
                onClick={() => setActiveId(wallet.id)}
                className={`w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-surface-hover/80"
                    : "hover:bg-surface-hover/40"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${getTypeDotClass(
                      wallet.type
                    )}`}
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-sm truncate ${
                        isSelected
                          ? "font-medium text-ink-primary"
                          : "font-normal text-ink-secondary"
                      }`}
                    >
                      {wallet.name}
                    </div>
                    <div className="text-[11px] text-ink-faint capitalize">
                      {wallet.type} · {wallet.transactionCount} txns
                    </div>
                  </div>
                </div>

                <span
                  className={`text-sm font-medium tabular-nums shrink-0 ${
                    bal < 0 ? "text-red-100" : "text-ink-primary"
                  }`}
                >
                  {balanceHidden
                    ? "••••"
                    : cFormat(bal, { currency, decimals: 0 })}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Selected Account Details & Live Activity */}
      <div className="lg:col-span-8 ui-card p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${getTypeDotClass(
                activeWallet.type
              )}`}
            />
            <div className="min-w-0">
              <h3 className="text-lg font-medium text-ink-primary truncate">
                {activeWallet.name}
              </h3>
              <p className="text-xs text-ink-subtle capitalize">
                {activeWallet.type} account · {activeWallet.transactionCount}{" "}
                recorded transactions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit?.(activeWallet)}
              className="p-2 rounded-lg bg-surface hover:bg-surface-hover border border-line-subtle text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
              title="Edit account"
            >
              <BiEdit size={15} />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(activeWallet)}
              className="p-2 rounded-lg bg-surface hover:bg-surface-hover border border-line-subtle text-ink-muted hover:text-red-100 cursor-pointer transition-colors"
              title="Delete account"
            >
              <BiTrash size={15} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-surface border border-line-faint">
            <div className="text-[11px] text-ink-faint">Current balance</div>
            <div className="text-lg font-medium text-ink-primary tabular-nums mt-0.5">
              {balanceHidden ? (
                "••••"
              ) : (
                <>
                  {activeParts.sign}
                  {activeParts.symbol}
                  {activeParts.whole}
                  <span className="text-xs text-ink-subtle">
                    .{activeParts.decimal}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface border border-line-faint">
            <div className="text-[11px] text-ink-faint">Period inflow</div>
            <div className="text-lg font-medium text-green-100 tabular-nums mt-0.5">
              {balanceHidden
                ? "••••"
                : `+${cFormat(activeWallet.earned, { currency, decimals: 0 })}`}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface border border-line-faint">
            <div className="text-[11px] text-ink-faint">Period outflow</div>
            <div className="text-lg font-medium text-red-100 tabular-nums mt-0.5">
              {balanceHidden
                ? "••••"
                : `-${cFormat(activeWallet.spent, { currency, decimals: 0 })}`}
            </div>
          </div>
        </div>

        {isCredit &&
          (activeWallet.credit_limit > 0 ||
            activeWallet.statement_day ||
            activeWallet.due_day) && (
            <div className="p-4 rounded-xl bg-surface border border-line-faint flex flex-col gap-2.5 text-xs">
              {activeWallet.credit_limit > 0 && (
                <>
                  <div className="flex items-center justify-between tabular-nums">
                    <span className="text-ink-subtle">
                      Credit limit{" "}
                      {cFormat(activeWallet.credit_limit, {
                        currency,
                        decimals: 0,
                      })}
                    </span>
                    <span
                      className={
                        util > 70
                          ? "text-red-100 font-medium"
                          : "text-ink-primary font-medium"
                      }
                    >
                      {util}% used
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-tint overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        util > 70
                          ? "bg-red-100"
                          : util > 30
                          ? "bg-accent"
                          : "bg-green-100"
                      }`}
                      style={{ width: `${Math.min(100, util)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-ink-subtle tabular-nums">
                    Available credit:{" "}
                    {balanceHidden
                      ? "••••"
                      : cFormat(activeWallet.availableCredit, { currency })}
                  </div>
                </>
              )}
              {(activeWallet.statement_day || activeWallet.due_day) && (
                <div className="flex items-center gap-3 text-[11px] text-ink-subtle pt-2 border-t border-line-faint tabular-nums">
                  {activeWallet.statement_day && (
                    <span>Statement day {activeWallet.statement_day}</span>
                  )}
                  {activeWallet.due_day && (
                    <span>Due day {activeWallet.due_day}</span>
                  )}
                </div>
              )}
            </div>
          )}

        {(activeWallet.opening_balance !== 0 || hasTransfers) && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-subtle tabular-nums px-0.5">
            {activeWallet.opening_balance !== 0 && (
              <span>
                Opening:{" "}
                {balanceHidden
                  ? "••••"
                  : cFormat(activeWallet.opening_balance, { currency })}
              </span>
            )}
            {hasTransfers && (
              <span>
                Transfers:{" "}
                {balanceHidden
                  ? "••••"
                  : `+${cFormat(activeWallet.transferredIn, {
                      currency,
                      decimals: 0,
                    })} / -${cFormat(activeWallet.transferredOut, {
                      currency,
                      decimals: 0,
                    })}`}
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-line-faint">
          <div className="flex items-center gap-2">
            {wallets.length >= 2 && (
              <button
                type="button"
                onClick={onTransfer}
                className="ui-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BiTransfer size={14} />
                <span>Transfer</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onReconcile?.(activeWallet)}
              className="px-3.5 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-secondary hover:text-ink-primary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <BiRevision size={14} />
              <span>Reconcile balance</span>
            </button>
          </div>

          <Link
            href="/dashboard/transactions"
            className="text-xs text-ink-subtle hover:text-ink-primary inline-flex items-center gap-1 transition-colors"
          >
            <span>View all activity</span>
            <BiChevronRight size={15} />
          </Link>
        </div>

        <div className="flex flex-col gap-2 pt-4 border-t border-line-faint">
          <span className="text-xs font-medium text-ink-secondary">
            Recent on {activeWallet.name}
          </span>
          {recentLoading ? (
            <div className="flex flex-col gap-2 py-1">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 rounded-xl bg-surface animate-pulse" />
              ))}
            </div>
          ) : recentTxns.length === 0 ? (
            <div className="py-6 text-center text-xs text-ink-faint">
              No transactions recorded on this account yet.
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-line-faint">
              {recentTxns.map((raw) => {
                const meta = raw.transaction || {};
                const title =
                  raw.payee || meta.payee || raw.note || meta.note || "Transaction";
                const categoryName =
                  raw.category ||
                  (typeof meta.category === "string"
                    ? meta.category
                    : meta.category?.name) ||
                  "Uncategorized";
                const dateLabel = raw.created_at
                  ? new Date(raw.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  : "";
                const isIncome = raw.type === "income";
                const isTransfer = raw.type === "transfer";

                return (
                  <button
                    key={raw.id}
                    type="button"
                    onClick={() => onSelectTransaction?.(raw)}
                    className="w-full text-left py-2.5 px-2 -mx-2 rounded-lg hover:bg-surface-hover/55 transition-colors flex items-center justify-between gap-3 text-xs cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-ink-primary truncate">
                        {title}
                      </div>
                      <div className="text-[11px] text-ink-faint truncate">
                        {categoryName}
                        {dateLabel ? ` · ${dateLabel}` : ""}
                      </div>
                    </div>
                    <span
                      className={`font-medium tabular-nums shrink-0 ${
                        isIncome
                          ? "text-green-100"
                          : isTransfer
                          ? "text-info-100"
                          : "text-ink-primary"
                      }`}
                    >
                      {balanceHidden
                        ? "••••"
                        : `${isIncome ? "+" : isTransfer ? "" : "-"}${cFormat(
                            raw.amount,
                            { currency }
                          )}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
