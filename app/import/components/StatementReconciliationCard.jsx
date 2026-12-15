"use client";

import { BiCheckCircle, BiErrorCircle } from "react-icons/bi";
import Checkbox from "@/app/components/Checkbox";
import { cFormat } from "@/app/utils/currencyFormat";

export default function StatementReconciliationCard({
  reconciliation,
  currency,
  alignWalletBalance,
  onToggleAlignWalletBalance,
  targetWallet,
}) {
  if (!reconciliation) return null;

  return (
    <div className="bg-surface-elevated/70 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-ink-primary">
            Statement Balance Reconciliation
          </span>
          {reconciliation.isReconciled ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-green-10 text-green-100">
              <BiCheckCircle size={13} />
              Math Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-red-10 text-red-100">
              <BiErrorCircle size={13} />
              Difference Detected
            </span>
          )}
        </div>
        <span className="text-xs text-ink-subtle">
          {reconciliation.statementSummaryFound
            ? "Bank Summary Verified"
            : "Tabular Ledger Math"}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-surface p-3.5 rounded-xl border border-line-subtle">
          <div className="text-xs text-ink-subtle">Opening Balance</div>
          <div className="text-base font-medium text-ink-primary mt-1 tabular-nums">
            {cFormat(reconciliation.openingBalance, { currency })}
          </div>
        </div>
        <div className="bg-surface p-3.5 rounded-xl border border-line-subtle">
          <div className="text-xs text-ink-subtle">
            Total Debits ({reconciliation.debitsCount || 0})
          </div>
          <div className="text-base font-medium text-red-100 mt-1 tabular-nums">
            -{cFormat(reconciliation.totalDebits, { currency })}
          </div>
        </div>
        <div className="bg-surface p-3.5 rounded-xl border border-line-subtle">
          <div className="text-xs text-ink-subtle">
            Total Credits ({reconciliation.creditsCount || 0})
          </div>
          <div className="text-base font-medium text-green-100 mt-1 tabular-nums">
            +{cFormat(reconciliation.totalCredits, { currency })}
          </div>
        </div>
        <div className="bg-surface p-3.5 rounded-xl border border-line-subtle">
          <div className="text-xs text-ink-subtle">Closing Balance</div>
          <div className="text-base font-medium text-ink-primary mt-1 tabular-nums">
            {cFormat(reconciliation.closingBalance, { currency })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between text-xs text-ink-muted pt-2 border-t border-line-faint gap-3">
        <span>
          Math Check: {cFormat(reconciliation.openingBalance, { currency })} +{" "}
          {cFormat(reconciliation.totalCredits, { currency })} -{" "}
          {cFormat(reconciliation.totalDebits, { currency })} ={" "}
          {cFormat(reconciliation.calculatedClosing, { currency })}
        </span>
        <Checkbox
          checked={alignWalletBalance}
          onChange={onToggleAlignWalletBalance}
          label={
            <span>
              Auto-align{" "}
              <span className="font-medium text-ink-primary">
                {targetWallet || "wallet"}
              </span>{" "}
              balance to match statement closing balance (
              <span className="font-medium text-ink-primary">
                {cFormat(reconciliation.closingBalance, { currency })}
              </span>
              )
            </span>
          }
          size="sm"
        />
      </div>
    </div>
  );
}
