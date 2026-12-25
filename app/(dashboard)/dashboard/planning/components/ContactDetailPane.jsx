"use client";

import { BiCopy, BiPlus, BiUser } from "react-icons/bi";
import { cFormat } from "@/app/utils/currencyFormat";
import { formatDateLabel } from "@/app/utils/dateBounds";
import DebtTimelineChart from "@/app/components/charts/DebtTimelineChart";

export default function ContactDetailPane({
  contact,
  history = [],
  currency = "INR",
  onCopySummary,
  onRepay,
  onAddDebt,
  onSelectTransaction,
}) {
  if (!contact) return null;

  const lentAmt = Number(contact.lent) || 0;
  const borrowedAmt = Number(contact.borrowed) || 0;
  const netAmt = Number(contact.balance) || 0;
  const pairTotal = lentAmt + borrowedAmt;
  const lentPct = pairTotal > 0 ? Math.round((lentAmt / pairTotal) * 100) : 50;

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Contact Header & Quick Verdict */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-tint text-ink-secondary flex items-center justify-center shrink-0">
            <BiUser size={20} />
          </div>
          <div className="min-w-0">
            <div className="text-base font-medium text-ink-primary truncate">
              {contact.name}
            </div>
            <div
              className={`text-xs font-medium tabular-nums ${
                netAmt > 0
                  ? "text-green-100"
                  : netAmt < 0
                  ? "text-red-100"
                  : "text-ink-subtle"
              }`}
            >
              {netAmt > 0
                ? `${contact.name} owes you ${cFormat(netAmt, { currency })}`
                : netAmt < 0
                ? `You owe ${contact.name} ${cFormat(Math.abs(netAmt), { currency })}`
                : "All settled"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onCopySummary?.(contact)}
          title="Copy settlement summary"
          className="p-2 bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-ink-muted hover:text-ink-primary rounded-full cursor-pointer transition-colors shrink-0"
        >
          <BiCopy size={15} />
        </button>
      </div>

      {/* Primary Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onRepay?.(contact)}
          className="flex-1 ui-btn-primary py-2 text-xs font-medium cursor-pointer"
        >
          Repay / Settle
        </button>
        <button
          type="button"
          onClick={() => onAddDebt?.(contact)}
          className="px-3.5 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs text-ink-primary inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          <BiPlus size={14} />
          <span>Add</span>
        </button>
      </div>

      {/* Two-Sided Comparison Bar */}
      <div className="p-3.5 bg-surface-elevated/60 rounded-xl border border-line-faint flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <span className="text-green-100">
            You lent {cFormat(lentAmt, { currency, decimals: 0 })}
          </span>
          <span className="text-red-100">
            They lent {cFormat(borrowedAmt, { currency, decimals: 0 })}
          </span>
        </div>
        {pairTotal > 0 && (
          <div className="w-full h-1.5 rounded-full bg-red-10/60 overflow-hidden flex">
            <div
              className="h-full bg-green-100/80 transition-all"
              style={{ width: `${lentPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Running Balance Chart */}
      <DebtTimelineChart history={history} currency={currency} height={155} />

      {/* Complete Chronological Ledger */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-ink-subtle px-0.5">
          <span>Timeline</span>
          <span className="tabular-nums">
            {history.length} {history.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        {history.length === 0 ? (
          <div className="py-8 text-center text-xs text-ink-faint">
            No transactions recorded with {contact.name}.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {history.map((h) => {
              const role = h.role || h.type;
              const isLent = role === "lent";
              const isSettlement = role === "settlement";
              const isCredit = h.txType === "income";
              const dateRaw = h.date || h.createdAt;
              const dateLabel = dateRaw ? formatDateLabel(dateRaw) : "No date";
              const walletLabel = h.wallet || "Wallet";
              const eventTitle = isSettlement
                ? `${contact.name} repaid you`
                : isLent
                ? `You lent ${contact.name}`
                : `${contact.name} lent you`;
              const runBal = Number(h.runningBalance) || 0;

              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onSelectTransaction?.(h)}
                  className="w-full text-left p-3 bg-surface-elevated/60 hover:bg-surface-hover rounded-xl border border-line-faint hover:border-line transition-colors flex items-start justify-between gap-3 text-xs cursor-pointer"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-medium text-ink-primary truncate">
                      {eventTitle}
                    </span>
                    <span className="text-ink-subtle truncate">
                      {h.note || (isSettlement ? "Settlement payment" : "Split entry")}
                    </span>
                    <span className="text-[11px] text-ink-faint">
                      {dateLabel} • {walletLabel} • {isCredit ? "Credited" : "Debited"}
                    </span>
                  </div>

                  <div className="text-right shrink-0 tabular-nums flex flex-col items-end gap-0.5">
                    <span
                      className={`font-medium ${
                        isSettlement
                          ? "text-info-100"
                          : isLent
                          ? "text-green-100"
                          : "text-red-100"
                      }`}
                    >
                      {isLent ? "+" : "-"}
                      {cFormat(h.amount, { currency })}
                    </span>
                    <span className="text-[10px] text-ink-faint">
                      Bal {runBal > 0 ? "+" : runBal < 0 ? "-" : ""}
                      {cFormat(Math.abs(runBal), { currency, decimals: 0 })}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
