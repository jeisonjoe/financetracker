"use client";

import { useMemo, useState } from "react";
import { BiChevronLeft, BiChevronRight } from "react-icons/bi";
import { cFormat } from "@/app/utils/currencyFormat";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function TransactionsCalendarView({
  items = [],
  currency = "INR",
  onSelectTransaction,
}) {
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const byDate = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.iso_date;
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, { income: 0, expense: 0, txns: [] });
      }
      const bucket = map.get(key);
      if (item.type === "income") bucket.income += Number(item.amount) || 0;
      else if (item.type === "expense") bucket.expense += Number(item.amount) || 0;
      bucket.txns.push(item);
    }
    return map;
  }, [items]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, key, data: byDate.get(key) || null });
  }

  const selectedDayData = selectedDayKey ? byDate.get(selectedDayKey) : null;

  return (
    <div className="flex flex-col gap-4 overflow-y-auto pr-1">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink-primary">
          {viewMonth.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMonth(new Date(year, month - 1, 1))}
            className="p-1.5 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-ink-muted cursor-pointer"
          >
            <BiChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setViewMonth(new Date(year, month + 1, 1))}
            className="p-1.5 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-ink-muted cursor-pointer"
          >
            <BiChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-[11px] text-ink-subtle py-1">
            {w}
          </div>
        ))}
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-16 rounded-xl bg-transparent" />;
          }
          const isSelected = cell.key === selectedDayKey;
          const inc = cell.data?.income || 0;
          const exp = cell.data?.expense || 0;
          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => setSelectedDayKey(cell.key)}
              className={`h-16 rounded-xl border p-1.5 flex flex-col items-start justify-between text-left cursor-pointer transition-colors ${
                isSelected
                  ? "bg-surface-elevated border-line-strong"
                  : "bg-surface/70 border-line-faint hover:border-line"
              }`}
            >
              <span className="text-xs font-medium text-ink-secondary tabular-nums">
                {cell.day}
              </span>
              <div className="w-full flex flex-col items-end text-[10px] leading-tight tabular-nums truncate">
                {inc > 0 && (
                  <span className="text-green-100 truncate">
                    +{cFormat(inc, { currency, decimals: 0 })}
                  </span>
                )}
                {exp > 0 && (
                  <span className="text-red-100 truncate">
                    -{cFormat(exp, { currency, decimals: 0 })}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Transactions */}
      <div className="bg-surface rounded-2xl border border-line-subtle p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-ink-primary">
            {selectedDayKey || "Select a day"}
          </span>
          <span className="text-ink-subtle">
            {selectedDayData?.txns.length || 0} transactions
          </span>
        </div>

        {!selectedDayData || selectedDayData.txns.length === 0 ? (
          <span className="text-xs text-ink-faint py-2">
            No transactions on this date.
          </span>
        ) : (
          <div className="flex flex-col gap-1.5">
            {selectedDayData.txns.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTransaction?.(item)}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-tint-subtle text-left cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm text-ink-primary truncate">
                    {item.payee || item.note || "Transaction"}
                  </div>
                  <div className="text-[11px] text-ink-subtle truncate">
                    {item.category} · {item.wallet}
                  </div>
                </div>
                <span
                  className={`text-xs sm:text-sm font-medium tabular-nums shrink-0 ${
                    item.type === "income"
                      ? "text-green-100"
                      : item.type === "transfer"
                      ? "text-ink-body"
                      : "text-red-100"
                  }`}
                >
                  {item.type === "income" ? "+" : item.type === "transfer" ? "" : "-"}
                  {cFormat(item.amount, { currency })}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
