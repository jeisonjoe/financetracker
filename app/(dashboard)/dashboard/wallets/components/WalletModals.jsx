"use client";

import Dropdown from "@/app/components/Dropdown";
import Modal from "@/app/components/Modal";
import { cFormat } from "@/app/utils/currencyFormat";

const WALLET_CURRENCY_OPTIONS = [
  { key: "INR", name: "INR (₹)" },
  { key: "USD", name: "USD ($)" },
  { key: "EUR", name: "EUR (€)" },
  { key: "GBP", name: "GBP (£)" },
];

export function WalletFormModal({
  isOpen,
  onClose,
  title,
  subtitle,
  form,
  setForm,
  walletTypeOptions,
  onSubmit,
  isPending,
  submitLabel,
  pendingLabel,
  autoFocusName = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth="max-w-md"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-ink-subtle">Wallet Name</label>
          <input
            type="text"
            placeholder="e.g. HDFC Savings or UPI"
            value={form.name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, name: e.target.value }))
            }
            autoFocus={autoFocusName}
            className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary placeholder:text-ink-placeholder focus:outline-none focus:border-line-focus"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Type</label>
            <Dropdown
              options={walletTypeOptions}
              value={form.type}
              onChange={(opt) =>
                setForm((prev) => ({ ...prev, type: opt.key }))
              }
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Currency</label>
            <Dropdown
              options={WALLET_CURRENCY_OPTIONS}
              value={form.currency || "INR"}
              onChange={(opt) =>
                setForm((prev) => ({ ...prev, currency: opt.key }))
              }
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Opening Balance</label>
            <input
              type="number"
              step="any"
              placeholder="0"
              value={form.opening_balance}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  opening_balance: e.target.value,
                }))
              }
              className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary placeholder:text-ink-placeholder tabular-nums focus:outline-none focus:border-line-focus"
            />
          </div>
        </div>

        {form.type === "credit" && (
          <div className="flex flex-col gap-3 pt-2 border-t border-line-subtle">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Credit Limit</label>
              <input
                type="number"
                placeholder="e.g. 100000"
                value={form.credit_limit}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, credit_limit: e.target.value }))
                }
                className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-ink-subtle">Statement Day (1-31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  placeholder="e.g. 15"
                  value={form.statement_day}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, statement_day: e.target.value }))
                  }
                  className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-ink-subtle">Due Day (1-31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  placeholder="e.g. 5"
                  value={form.due_day}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, due_day: e.target.value }))
                  }
                  className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-sm bg-surface-elevated text-ink-body hover:bg-surface-hover cursor-pointer transition-all active:scale-[0.97]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-5 py-2 rounded-full text-sm font-medium bg-cta text-cta-ink hover:bg-cta-hover cursor-pointer transition-all active:scale-[0.97] disabled:opacity-60"
          >
            {isPending ? pendingLabel : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ReconcileWalletModal({
  target,
  onClose,
  actualValue,
  onChangeActualValue,
  onConfirm,
  reconciling,
  currency,
}) {
  const diff = Number(actualValue) - Number(target?.balance || 0);

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      title={`Reconcile Balance: ${target?.name || ""}`}
      subtitle="Compare your recorded balance with your actual bank/statement balance."
      maxWidth="max-w-md"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between p-3.5 bg-surface rounded-xl border border-line-subtle text-sm">
          <span className="text-ink-subtle">Currently Recorded Balance</span>
          <span className="font-medium text-ink-primary tabular-nums">
            {cFormat(target?.balance ?? 0, { currency })}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-ink-subtle">Actual Statement / Bank Balance</label>
          <input
            type="number"
            step="any"
            value={actualValue}
            onChange={(e) => onChangeActualValue(e.target.value)}
            placeholder="0.00"
            autoFocus
            className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus"
          />
        </div>

        {actualValue !== "" && Number.isFinite(Number(actualValue)) && (
          <div className="p-3 bg-surface rounded-xl border border-line-subtle text-xs flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-ink-subtle">Adjustment Needed:</span>
              <span
                className={`font-medium tabular-nums ${
                  diff >= 0 ? "text-green-100" : "text-red-100"
                }`}
              >
                {diff >= 0 ? "+" : ""}
                {cFormat(diff, { currency })}
              </span>
            </div>
            <p className="text-[11px] text-ink-subtle">
              A balance adjustment transaction will be recorded to bring your balance to the exact amount.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-sm bg-surface-elevated text-ink-body hover:bg-surface-hover cursor-pointer transition-all active:scale-[0.97]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={reconciling || actualValue === ""}
            className="px-5 py-2 rounded-full text-sm font-medium bg-cta text-cta-ink hover:bg-cta-hover cursor-pointer transition-all active:scale-[0.97] disabled:opacity-60"
          >
            {reconciling ? "Reconciling..." : "Confirm & Adjust"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
