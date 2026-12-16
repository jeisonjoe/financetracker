"use client";

import { useEffect, useMemo, useState } from "react";
import { BiChevronLeft, BiChevronRight, BiPlus } from "react-icons/bi";
import { cFormat } from "@/app/utils/currencyFormat";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export default function TransactionsCalendarView({
  items = [],
  currency = "INR",
  onSelectTransaction,
  onAddForDate,
}) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const [viewMonth, setViewMonth] = useState(() => {
    if (items.length > 0 && items[0].iso_date) {
      const [y, m] = items[0].iso_date.split("-").map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDayKey, setSelectedDayKey] = useState(() =>
    items.length > 0 && items[0].iso_date ? items[0].iso_date : todayKey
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
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;

  // Sync viewed month when filter/period changes items dramatically
  useEffect(() => {
    if (items.length > 0 && items[0].iso_date && !items[0].iso_date.startsWith(monthPrefix)) {
      const [y, m] = items[0].iso_date.split("-").map(Number);
      if (y && m) {
        setViewMonth(new Date(y, m - 1, 1));
        setSelectedDayKey(items[0].iso_date);
      }
    }
  }, [items, monthPrefix]);

  const { monthIncome, monthExpense, maxDayExpense } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    let maxExp = 0;
    for (const [key, val] of byDate.entries()) {
      if (!key.startsWith(monthPrefix)) continue;
      inc += val.income;
      exp += val.expense;
      if (val.expense > maxExp) maxExp = val.expense;
    }
    return { monthIncome: inc, monthExpense: exp, maxDayExpense: maxExp };
  }, [byDate, monthPrefix]);

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = `${monthPrefix}${String(d).padStart(2, "0")}`;
    cells.push({ day: d, key, data: byDate.get(key) || null });
  }

  const selectedDayData = selectedDayKey ? byDate.get(selectedDayKey) : null;
  const selectedDayLabel = useMemo(() => {
    if (!selectedDayKey) return "Select a day";
    const [y, m, d] = selectedDayKey.split("-").map(Number);
    if (!y || !m || !d) return selectedDayKey;
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [selectedDayKey]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 overflow-y-auto pr-1">
      {/* Left: Calendar Grid */}
      <div className="lg:col-span-8 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-base font-medium text-ink-primary">
              {viewMonth.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </span>
            <div className="flex items-center gap-2.5 text-xs tabular-nums">
              <span className="text-green-100">
                +{cFormat(monthIncome, { currency, decimals: 0 })}
              </span>
              <span className="text-red-100">
                -{cFormat(monthExpense, { currency, decimals: 0 })}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedDayKey(todayKey);
              }}
              className="px-3 py-1 rounded-full bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs text-ink-body cursor-pointer transition-colors"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              className="p-1.5 rounded-full bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-ink-muted cursor-pointer transition-colors"
              aria-label="Previous month"
            >
              <BiChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              className="p-1.5 rounded-full bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-ink-muted cursor-pointer transition-colors"
              aria-label="Next month"
            >
              <BiChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((w) => (
            <div key={w} className="text-[11px] font-medium text-ink-subtle py-1">
              {w}
            </div>
          ))}
          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-[74px] rounded-xl bg-transparent" />;
            }
            const isSelected = cell.key === selectedDayKey;
            const isToday = cell.key === todayKey;
            const inc = cell.data?.income || 0;
            const exp = cell.data?.expense || 0;
            const heatPct =
              maxDayExpense > 0 && exp > 0
                ? Math.max(15, Math.min(100, Math.round((exp / maxDayExpense) * 100)))
                : 0;

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedDayKey(cell.key)}
                className={`relative h-[74px] rounded-xl border p-2 flex flex-col items-start justify-between text-left cursor-pointer transition-all overflow-hidden ${
                  isSelected
                    ? "bg-surface-elevated border-line-focus"
                    : "bg-surface-elevated/45 border-line-faint hover:border-line"
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <span
                    className={`text-xs tabular-nums ${
                      isToday
                        ? "px-1.5 py-0.5 rounded-full bg-accent text-white font-medium leading-none"
                        : isSelected
                        ? "font-semibold text-ink-primary"
                        : "text-ink-secondary"
                    }`}
                  >
                    {cell.day}
                  </span>
                  {cell.data?.txns.length > 0 && (
                    <span className="text-[10px] text-ink-faint tabular-nums">
                      {cell.data.txns.length}
                    </span>
                  )}
                </div>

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

                {heatPct > 0 && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-tint">
                    <div
                      className="h-full bg-accent/70"
                      style={{ width: `${heatPct}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Selected Day Inspector */}
      <div className="lg:col-span-4 bg-surface-elevated/55 rounded-2xl border border-line-subtle p-4 flex flex-col gap-3 min-h-[260px]">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-line-faint">
          <div>
            <div className="text-sm font-medium text-ink-primary">
              {selectedDayLabel}
            </div>
            <div className="text-xs text-ink-subtle mt-0.5 tabular-nums flex items-center gap-2">
              <span>{selectedDayData?.txns.length || 0} txns</span>
              {(selectedDayData?.income || 0) > 0 && (
                <span className="text-green-100">
                  +{cFormat(selectedDayData.income, { currency })}
                </span>
              )}
              {(selectedDayData?.expense || 0) > 0 && (
                <span className="text-red-100">
                  -{cFormat(selectedDayData.expense, { currency })}
                </span>
              )}
            </div>
          </div>

          {onAddForDate && selectedDayKey && (
            <button
              type="button"
              onClick={() => onAddForDate(selectedDayKey)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tint hover:bg-tint-active text-xs text-ink-primary cursor-pointer transition-colors shrink-0"
            >
              <BiPlus size={14} />
              <span>Log</span>
            </button>
          )}
        </div>

        {!selectedDayData || selectedDayData.txns.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-2">
            <span className="text-xs text-ink-faint">
              No transactions on this date.
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 overflow-y-auto pr-1">
            {selectedDayData.txns.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTransaction?.(item)}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-surface hover:bg-surface-hover border border-line-faint text-left cursor-pointer transition-colors"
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
