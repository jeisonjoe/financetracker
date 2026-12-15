"use client";

import { cFormat } from "@/app/utils/currencyFormat";

export default function GooglePayImportSection({
  gpayStatus,
  gpayError,
  gpayBusy,
  gpayTransactions,
  user,
  currency,
  onFetchGpayData,
  onStartGpayImport,
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm text-ink-subtle">
        Status: <span className="text-ink-secondary font-medium">{gpayStatus}</span>
      </div>

      {gpayError && (
        <div className="p-3.5 bg-red-10 text-red-100 text-sm rounded-xl whitespace-pre-wrap">
          {gpayError}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onFetchGpayData}
          disabled={gpayBusy || !user}
          className="px-5 py-2.5 bg-surface-elevated hover:bg-surface-hover border border-line text-ink-secondary rounded-full text-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          1. Load Data
        </button>
        <button
          type="button"
          onClick={onStartGpayImport}
          disabled={gpayBusy || gpayTransactions.length === 0 || !user}
          className="px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-ink rounded-full text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          2. Start Import
        </button>
      </div>

      {gpayTransactions.length > 0 && (
        <div className="border border-line-subtle rounded-2xl overflow-hidden bg-surface-elevated/40">
          <div className="bg-surface-elevated px-4 py-3 text-sm font-normal text-ink-body border-b border-line-subtle">
            Preview ({gpayTransactions.length} items)
          </div>
          <div className="max-h-[480px] overflow-auto scrollbar-minimal">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-ink-subtle bg-surface border-b border-line-subtle sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-normal">Date</th>
                  <th className="px-4 py-3 font-normal">Details</th>
                  <th className="px-4 py-3 font-normal">Amount</th>
                  <th className="px-4 py-3 font-normal">Reference</th>
                </tr>
              </thead>
              <tbody>
                {gpayTransactions.map((tx, i) => (
                  <tr
                    key={tx.external_id || i}
                    className="border-b border-line-faint last:border-b-0 hover:bg-tint-subtle"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-ink-muted">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-normal text-ink-secondary">{tx.note}</div>
                      <div className="text-xs text-ink-subtle mt-0.5">
                        Wallet: {tx.wallet} • Payee: {tx.payee}
                      </div>
                    </td>
                    <td
                      className={`px-4 py-3 font-medium whitespace-nowrap ${
                        tx.type === "income" ? "text-green-100" : "text-red-100"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {cFormat(tx.amount, { currency })}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-subtle">
                      {tx.external_id}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
