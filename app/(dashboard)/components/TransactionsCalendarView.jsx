"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BiChevronLeft, BiChevronRight, BiPlus } from "react-icons/bi";
import { cFormat, cFormatCompact } from "@/app/utils/currencyFormat";
import { parseLocalDate, toIsoDate } from "@/app/utils/dateBounds";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function TransactionsCalendarView({
  items = [],
  currency = "INR",
  loading = false,
  excludeTransfers = true,
  activeMonthDate = null, // Date pointing to the month currently loaded
  onChangeMonth,
  renderRowAvatar,
  onSelectTransaction,
  onAddForDate,
}) {
  const todayKey = useMemo(() => toIsoDate(new Date()), []);

  const [viewMonth, setViewMonth] = useState(() => {
    if (activeMonthDate instanceof Date && !Number.isNaN(activeMonthDate.getTime())) {
      return new Date(activeMonthDate.getFullYear(), activeMonthDate.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDayKey, setSelectedDayKey] = useState(() => {
    if (activeMonthDate instanceof Date && !Number.isNaN(activeMonthDate.getTime())) {
      const prefix = `${activeMonthDate.getFullYear()}-${String(
        activeMonthDate.getMonth() + 1
      ).padStart(2, "0")}-`;
      if (todayKey.startsWith(prefix)) return todayKey;
      return `${prefix}01`;
    }
    return todayKey;
  });
  const [inspectorScope, setInspectorScope] = useState("nearby"); // "day" | "nearby" | "week"
  const inspectorListRef = useRef(null);
  const selectedGroupRef = useRef(null);

  // Sync viewed month when the global period selector changes externally
  useEffect(() => {
    if (!(activeMonthDate instanceof Date) || Number.isNaN(activeMonthDate.getTime())) {
      return;
    }
    const nextY = activeMonthDate.getFullYear();
    const nextM = activeMonthDate.getMonth();
    setViewMonth((prev) => {
      if (prev.getFullYear() === nextY && prev.getMonth() === nextM) return prev;
      return new Date(nextY, nextM, 1);
    });
    const prefix = `${nextY}-${String(nextM + 1).padStart(2, "0")}-`;
    setSelectedDayKey((prev) => {
      if (prev && prev.startsWith(prefix)) return prev;
      return todayKey.startsWith(prefix) ? todayKey : `${prefix}01`;
    });
  }, [activeMonthDate, todayKey]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;

  const goToMonth = useCallback(
    (targetYear, targetMonth, preferDayKey = null) => {
      const normalized = new Date(targetYear, targetMonth, 1);
      const y = normalized.getFullYear();
      const m = normalized.getMonth();
      const prefix = `${y}-${String(m + 1).padStart(2, "0")}-`;
      setViewMonth(normalized);

      if (preferDayKey && preferDayKey.startsWith(prefix)) {
        setSelectedDayKey(preferDayKey);
      } else if (todayKey.startsWith(prefix)) {
        setSelectedDayKey(todayKey);
      } else {
        setSelectedDayKey(`${prefix}01`);
      }

      onChangeMonth?.(y, m);
    },
    [onChangeMonth, todayKey]
  );

  const stepSelectedDay = useCallback(
    (deltaDays) => {
      const base = parseLocalDate(selectedDayKey) || new Date(year, month, 1);
      const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
      const nextKey = toIsoDate(next);
      setSelectedDayKey(nextKey);
      if (next.getFullYear() !== year || next.getMonth() !== month) {
        goToMonth(next.getFullYear(), next.getMonth(), nextKey);
      }
    },
    [selectedDayKey, year, month, goToMonth]
  );

  const byDate = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.iso_date;
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          income: 0,
          expense: 0,
          transfers: 0,
          txns: [],
        });
      }
      const bucket = map.get(key);
      const amt = Number(item.amount) || 0;
      if (item.type === "income") bucket.income += amt;
      else if (item.type === "expense") bucket.expense += amt;
      else if (item.type === "transfer") bucket.transfers += amt;
      bucket.txns.push(item);
    }
    return map;
  }, [items]);

  const {
    monthIncome,
    monthExpense,
    monthTransfers,
    monthNet,
    monthTxnCount,
    activeDays,
    maxDayExpense,
  } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    let trf = 0;
    let count = 0;
    let days = 0;
    let maxExp = 0;
    for (const [key, val] of byDate.entries()) {
      if (!key.startsWith(monthPrefix)) continue;
      inc += val.income;
      exp += val.expense;
      trf += val.transfers;
      count += val.txns.length;
      if (val.txns.length > 0) days += 1;
      const effectiveExp = excludeTransfers ? val.expense : val.expense + val.transfers;
      if (effectiveExp > maxExp) maxExp = effectiveExp;
    }
    const displayedOut = excludeTransfers ? exp : exp + trf;
    return {
      monthIncome: inc,
      monthExpense: displayedOut,
      monthTransfers: trf,
      monthNet: inc - displayedOut,
      monthTxnCount: count,
      activeDays: days,
      maxDayExpense: maxExp,
    };
  }, [byDate, monthPrefix, excludeTransfers]);

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = useMemo(() => {
    const list = [];
    for (let i = 0; i < firstWeekday; i += 1) list.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = `${monthPrefix}${String(d).padStart(2, "0")}`;
      list.push({ day: d, key, data: byDate.get(key) || null });
    }
    const remainder = list.length % 7;
    if (remainder !== 0) {
      for (let i = 0; i < 7 - remainder; i += 1) list.push(null);
    }
    return list;
  }, [firstWeekday, daysInMonth, monthPrefix, byDate]);

  const selectedDayData = selectedDayKey ? byDate.get(selectedDayKey) : null;
  const selectedDayIncome = selectedDayData?.income || 0;
  const selectedDayOutflow = excludeTransfers
    ? selectedDayData?.expense || 0
    : (selectedDayData?.expense || 0) + (selectedDayData?.transfers || 0);
  const selectedDayNet = selectedDayIncome - selectedDayOutflow;

  const selectedDayLabel = useMemo(() => {
    if (!selectedDayKey) return "Select a day";
    const d = parseLocalDate(selectedDayKey);
    if (!d) return selectedDayKey;
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [selectedDayKey]);

  const inspectorDays = useMemo(() => {
    const base = parseLocalDate(selectedDayKey) || new Date(year, month, 1);
    const keys = [];
    if (inspectorScope === "day") {
      keys.push(toIsoDate(base));
    } else if (inspectorScope === "week") {
      const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay());
      for (let i = 0; i < 7; i += 1) {
        keys.push(toIsoDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
      }
    } else {
      for (let offset = -3; offset <= 3; offset += 1) {
        keys.push(toIsoDate(new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset)));
      }
    }
    return keys
      .map((key) => {
        const d = parseLocalDate(key);
        const bucket = byDate.get(key) || { income: 0, expense: 0, transfers: 0, txns: [] };
        const outflow = excludeTransfers ? bucket.expense : bucket.expense + bucket.transfers;
        return {
          key,
          label: d
            ? d.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })
            : key,
          inCurrentMonth: key.startsWith(monthPrefix),
          isSelected: key === selectedDayKey,
          isToday: key === todayKey,
          income: bucket.income,
          outflow,
          net: bucket.income - outflow,
          txns: bucket.txns,
        };
      })
      .filter((entry) => entry.isSelected || entry.inCurrentMonth || entry.txns.length > 0);
  }, [selectedDayKey, year, month, inspectorScope, byDate, excludeTransfers, monthPrefix, todayKey]);

  const inspectorTxnTotal = useMemo(
    () => inspectorDays.reduce((sum, d) => sum + d.txns.length, 0),
    [inspectorDays]
  );

  // Scroll the selected day group into view inside the inspector when navigating
  useEffect(() => {
    if (inspectorScope === "day" || !selectedGroupRef.current || !inspectorListRef.current) return;
    selectedGroupRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedDayKey, inspectorScope]);

  const handleGridKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepSelectedDay(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepSelectedDay(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      stepSelectedDay(-7);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      stepSelectedDay(7);
    }
  };

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();

  return (
    <div className="flex flex-col gap-3.5 flex-1 min-h-0 overflow-y-auto scrollbar-minimal pr-1">
      {/* Row 1: Unified Year + Full 12-Month Strip + Today */}
      <div className="flex flex-col md:flex-row md:items-center gap-2.5 pb-3 border-b border-line-faint">
        <div className="flex items-center justify-between md:justify-start gap-1.5 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => goToMonth(year - 1, month)}
              className="p-1.5 rounded-lg hover:bg-surface-hover text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
              aria-label="Previous year"
              title="Previous year"
            >
              <BiChevronLeft size={15} />
            </button>
            <span className="text-sm font-medium text-ink-primary tabular-nums min-w-[42px] text-center">
              {year}
            </span>
            <button
              type="button"
              onClick={() => goToMonth(year + 1, month)}
              className="p-1.5 rounded-lg hover:bg-surface-hover text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
              aria-label="Next year"
              title="Next year"
            >
              <BiChevronRight size={15} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => goToMonth(currentYear, currentMonthIdx, todayKey)}
            className="md:hidden px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-secondary hover:text-ink-primary cursor-pointer transition-colors"
          >
            Today
          </button>
        </div>

        <div className="flex-1 min-w-0 grid grid-cols-6 sm:grid-cols-12 gap-1 bg-surface/60 border border-line-faint rounded-xl p-1">
          {MONTHS_SHORT.map((label, idx) => {
            const isSelectedMonth = idx === month;
            const isThisMonth = year === currentYear && idx === currentMonthIdx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => goToMonth(year, idx)}
                className={`relative py-1 rounded-lg text-xs text-center cursor-pointer transition-colors ${
                  isSelectedMonth
                    ? "bg-cta text-cta-ink font-medium"
                    : "text-ink-subtle hover:text-ink-primary hover:bg-surface-hover/80"
                }`}
              >
                {label}
                {isThisMonth && !isSelectedMonth && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-info-100" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => goToMonth(currentYear, currentMonthIdx, todayKey)}
          className="hidden md:inline-flex px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-secondary hover:text-ink-primary cursor-pointer transition-colors shrink-0"
        >
          Today
        </button>
      </div>

      {/* Main Split: Calendar Grid + Day Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        {/* Left: Calendar Grid */}
        <div
          className="lg:col-span-8 flex flex-col gap-2.5 outline-none"
          tabIndex={0}
          onKeyDown={handleGridKeyDown}
        >
          {/* Quiet Month Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-medium text-ink-primary">
                {viewMonth.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <span className="text-xs text-ink-faint tabular-nums">
                · {monthTxnCount} {monthTxnCount === 1 ? "txn" : "txns"} · {activeDays} active {activeDays === 1 ? "day" : "days"}
              </span>
              {loading && (
                <span className="text-[11px] text-ink-faint ml-1">Loading...</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1 text-green-100 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-green-100" />
                +{cFormat(monthIncome, { currency, decimals: 0 })}
              </span>
              <span className="inline-flex items-center gap-1 text-red-100 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-red-100" />
                -{cFormat(monthExpense, { currency, decimals: 0 })}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md bg-surface border border-line-faint font-medium ${
                  monthNet > 0
                    ? "text-green-100"
                    : monthNet < 0
                    ? "text-red-100"
                    : "text-ink-muted"
                }`}
              >
                Net {monthNet > 0 ? "+" : monthNet < 0 ? "-" : ""}
                {cFormat(Math.abs(monthNet), { currency, decimals: 0 })}
              </span>
            </div>
          </div>

          {/* Unified Hairline Calendar Surface */}
          <div className="rounded-2xl border border-line-subtle bg-surface overflow-hidden">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-line-faint bg-surface-elevated/60">
              {WEEKDAYS.map((w) => (
                <div
                  key={w}
                  className="px-3 py-2 text-[11px] font-medium text-ink-faint text-left"
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Day Grid with crisp 1px hairlines */}
            <div className="grid grid-cols-7 gap-px bg-line-faint">
              {cells.map((cell, idx) => {
                if (!cell) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="h-[88px] bg-surface/60"
                    />
                  );
                }
                const isSelected = cell.key === selectedDayKey;
                const isToday = cell.key === todayKey;
                const hasTxns = Boolean(cell.data && cell.data.txns.length > 0);
                const inc = cell.data?.income || 0;
                const exp = excludeTransfers
                  ? cell.data?.expense || 0
                  : (cell.data?.expense || 0) + (cell.data?.transfers || 0);
                const net = inc - exp;
                const hasTransferOnly =
                  !inc && !exp && Boolean(cell.data && cell.data.transfers > 0);

                // Discrete calm spend-heat tint (no stubby progress bars)
                const heatRatio =
                  maxDayExpense > 0 && exp > 0 ? Math.min(1, exp / maxDayExpense) : 0;
                const cellBg = isSelected
                  ? "bg-surface-hover"
                  : heatRatio >= 0.65
                  ? "bg-red-10/35"
                  : heatRatio >= 0.28
                  ? "bg-red-10/18"
                  : hasTxns
                  ? "bg-surface-elevated/55"
                  : "bg-surface";

                // Primary display amount (clean focal point)
                let primaryLabel = "";
                let primaryTone = "text-ink-faint";
                if (hasTransferOnly) {
                  primaryLabel = cFormatCompact(cell.data.transfers, { currency });
                  primaryTone = "text-info-100/90";
                } else if (inc > 0 && exp > 0) {
                  primaryLabel = `${net > 0 ? "+" : net < 0 ? "-" : ""}${cFormatCompact(
                    Math.abs(net),
                    { currency }
                  )}`;
                  primaryTone =
                    net > 0 ? "text-green-100" : net < 0 ? "text-red-100" : "text-ink-muted";
                } else if (inc > 0) {
                  primaryLabel = `+${cFormatCompact(inc, { currency })}`;
                  primaryTone = "text-green-100";
                } else if (exp > 0) {
                  primaryLabel = `-${cFormatCompact(exp, { currency })}`;
                  primaryTone = heatRatio >= 0.28 ? "text-red-100" : "text-ink-secondary";
                }

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    className={`group relative h-[88px] p-2.5 flex flex-col justify-between text-left cursor-pointer transition-colors ${cellBg} ${
                      isSelected
                        ? "ring-1 ring-inset ring-line-focus z-10"
                        : "hover:bg-surface-hover/80"
                    }`}
                  >
                    {/* Top: Day number + quiet hover/active count */}
                    <div className="w-full flex items-center justify-between gap-1">
                      <span
                        className={`text-xs tabular-nums leading-none ${
                          isToday
                            ? "px-1.5 py-0.5 rounded-full bg-cta text-cta-ink font-medium"
                            : isSelected
                            ? "font-semibold text-ink-primary"
                            : hasTxns
                            ? "font-medium text-ink-secondary"
                            : "text-ink-faint/70"
                        }`}
                      >
                        {cell.day}
                      </span>

                      {hasTxns && (
                        <span className="text-[10px] text-ink-faint tabular-nums opacity-70 group-hover:opacity-100 transition-opacity">
                          {cell.data.txns.length}
                        </span>
                      )}
                    </div>

                    {/* Bottom: One clear focal figure + quiet split when both exist */}
                    {hasTxns ? (
                      <div className="w-full flex flex-col items-start gap-1">
                        <span
                          className={`text-[13px] font-medium leading-none tabular-nums ${primaryTone}`}
                        >
                          {primaryLabel}
                        </span>
                        {inc > 0 && exp > 0 && (
                          <div className="flex items-center gap-1.5 text-[10px] leading-none tabular-nums text-ink-faint">
                            <span className="text-green-100/80">
                              +{cFormatCompact(inc, { currency })}
                            </span>
                            <span className="text-red-100/75">
                              -{cFormatCompact(exp, { currency })}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-faint px-1 pt-0.5">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-10/35 border border-line-faint" />
                Higher spend
              </span>
              {excludeTransfers && monthTransfers > 0 && (
                <span>
                  · {cFormatCompact(monthTransfers, { currency })} transfers hidden
                </span>
              )}
            </div>
            <span className="hidden sm:inline">Arrow keys step by day</span>
          </div>
        </div>

        {/* Right: Day-by-Day Inspector */}
        <div className="lg:col-span-4 bg-surface rounded-2xl border border-line-subtle p-4 flex flex-col gap-3 min-h-[300px] max-h-[540px]">
          {/* Inspector Header with Day Stepper */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line-faint">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => stepSelectedDay(-1)}
                className="p-1 rounded-lg hover:bg-surface-hover text-ink-muted hover:text-ink-primary cursor-pointer transition-colors shrink-0"
                aria-label="Previous day"
                title="Previous day"
              >
                <BiChevronLeft size={16} />
              </button>
              <div className="min-w-0">
                <div className="text-sm font-medium text-ink-primary truncate">
                  {selectedDayLabel}
                </div>
                <div className="text-[11px] text-ink-subtle tabular-nums">
                  {selectedDayData?.txns.length || 0}{" "}
                  {selectedDayData?.txns.length === 1 ? "transaction" : "transactions"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => stepSelectedDay(1)}
                className="p-1 rounded-lg hover:bg-surface-hover text-ink-muted hover:text-ink-primary cursor-pointer transition-colors shrink-0"
                aria-label="Next day"
                title="Next day"
              >
                <BiChevronRight size={16} />
              </button>
            </div>

            {onAddForDate && selectedDayKey && (
              <button
                type="button"
                onClick={() => onAddForDate(selectedDayKey)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs text-ink-primary cursor-pointer transition-colors shrink-0"
              >
                <BiPlus size={14} />
                <span>Log</span>
              </button>
            )}
          </div>

          {/* Window Scope Toggle: Day | ±3 days | Week */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center bg-surface-elevated border border-line-faint p-0.5 rounded-lg gap-0.5 text-[11px]">
              {[
                { key: "day", label: "Day" },
                { key: "nearby", label: "±3 days" },
                { key: "week", label: "Week" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setInspectorScope(opt.key)}
                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                    inspectorScope === opt.key
                      ? "bg-cta text-cta-ink font-medium"
                      : "text-ink-subtle hover:text-ink-primary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-ink-faint tabular-nums">
              {inspectorScope === "day"
                ? `${selectedDayData?.txns.length || 0} shown`
                : `${inspectorTxnTotal} across ${inspectorDays.length} days`}
            </span>
          </div>

          {/* Day Totals Strip (single-day mode) */}
          {inspectorScope === "day" && selectedDayData && selectedDayData.txns.length > 0 && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-surface-elevated border border-line-faint px-2 py-1.5">
                <div className="text-[10px] text-ink-faint">In</div>
                <div className="text-xs font-medium text-green-100 tabular-nums">
                  +{cFormat(selectedDayIncome, { currency, decimals: 0 })}
                </div>
              </div>
              <div className="rounded-xl bg-surface-elevated border border-line-faint px-2 py-1.5">
                <div className="text-[10px] text-ink-faint">Out</div>
                <div className="text-xs font-medium text-red-100 tabular-nums">
                  -{cFormat(selectedDayOutflow, { currency, decimals: 0 })}
                </div>
              </div>
              <div className="rounded-xl bg-surface-elevated border border-line-faint px-2 py-1.5">
                <div className="text-[10px] text-ink-faint">Net</div>
                <div
                  className={`text-xs font-medium tabular-nums ${
                    selectedDayNet > 0
                      ? "text-green-100"
                      : selectedDayNet < 0
                      ? "text-red-100"
                      : "text-ink-muted"
                  }`}
                >
                  {selectedDayNet > 0 ? "+" : selectedDayNet < 0 ? "-" : ""}
                  {cFormat(Math.abs(selectedDayNet), { currency, decimals: 0 })}
                </div>
              </div>
            </div>
          )}

          {/* Day / Nearby Days Transactions List */}
          {inspectorScope === "day" ? (
            !selectedDayData || selectedDayData.txns.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-3">
                <span className="text-xs text-ink-faint">
                  No transactions on this date.
                </span>
                {onAddForDate && selectedDayKey && (
                  <button
                    type="button"
                    onClick={() => onAddForDate(selectedDayKey)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-hover border border-line-subtle text-xs text-ink-secondary hover:text-ink-primary cursor-pointer transition-colors"
                  >
                    <BiPlus size={14} />
                    <span>Log for {selectedDayLabel.split(",")[1]?.trim() || "this day"}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 overflow-y-auto scrollbar-minimal pr-1">
                {selectedDayData.txns.map((item) => {
                  const isIncome = item.type === "income";
                  const isTransfer = item.type === "transfer";
                  const title =
                    item.payee &&
                    item.payee !== "Unknown" &&
                    item.payee !== "Transfer"
                      ? item.payee
                      : item.note || "Transaction";
                  const subtitle =
                    isTransfer && item.to_wallet
                      ? `${item.wallet} → ${item.to_wallet}`
                      : `${item.category}${item.subcategory ? ` › ${item.subcategory}` : ""} · ${item.wallet}`;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTransaction?.(item)}
                      className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover border border-line-faint text-left cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderRowAvatar ? renderRowAvatar(item) : null}
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-ink-primary truncate">
                            {title}
                          </div>
                          <div className="text-[11px] text-ink-subtle truncate">
                            {subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold tabular-nums shrink-0 ${
                          isIncome
                            ? "text-green-100"
                            : isTransfer
                            ? "text-info-100/80"
                            : "text-ink-primary"
                        }`}
                      >
                        {isIncome ? "+" : isTransfer ? "" : "-"}
                        {cFormat(item.amount, { currency })}
                      </span>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <div
              ref={inspectorListRef}
              className="flex flex-col gap-2.5 overflow-y-auto scrollbar-minimal pr-1"
            >
              {inspectorDays.map((day) => (
                <div
                  key={day.key}
                  ref={day.isSelected ? selectedGroupRef : null}
                  className={`rounded-xl border p-2 flex flex-col gap-1.5 transition-colors ${
                    day.isSelected
                      ? "bg-surface-elevated border-line-focus/60"
                      : "bg-surface-elevated/40 border-line-faint"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => setSelectedDayKey(day.key)}
                      className="flex items-center gap-1.5 text-left cursor-pointer min-w-0"
                    >
                      <span
                        className={`text-xs truncate ${
                          day.isSelected
                            ? "font-semibold text-ink-primary"
                            : "font-medium text-ink-secondary"
                        }`}
                      >
                        {day.label}
                      </span>
                      {day.isToday && (
                        <span className="px-1.5 py-0.5 rounded-full bg-cta text-cta-ink text-[9px] font-medium leading-none">
                          Today
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 text-[10px] tabular-nums shrink-0">
                      {day.income > 0 && (
                        <span className="text-green-100">
                          +{cFormatCompact(day.income, { currency })}
                        </span>
                      )}
                      {day.outflow > 0 && (
                        <span className="text-red-100">
                          -{cFormatCompact(day.outflow, { currency })}
                        </span>
                      )}
                      {day.txns.length === 0 && (
                        <span className="text-ink-faint">0</span>
                      )}
                    </div>
                  </div>

                  {day.txns.length === 0 ? (
                    <div className="flex items-center justify-between px-1 py-0.5 text-[11px] text-ink-faint">
                      <span>No transactions</span>
                      {onAddForDate && (
                        <button
                          type="button"
                          onClick={() => onAddForDate(day.key)}
                          className="text-ink-subtle hover:text-ink-primary cursor-pointer"
                        >
                          + Log
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {day.txns.map((item) => {
                        const isIncome = item.type === "income";
                        const isTransfer = item.type === "transfer";
                        const title =
                          item.payee &&
                          item.payee !== "Unknown" &&
                          item.payee !== "Transfer"
                            ? item.payee
                            : item.note || "Transaction";
                        const subtitle =
                          isTransfer && item.to_wallet
                            ? `${item.wallet} → ${item.to_wallet}`
                            : `${item.category}${item.subcategory ? ` › ${item.subcategory}` : ""}`;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectTransaction?.(item)}
                            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-left cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {renderRowAvatar ? renderRowAvatar(item) : null}
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-ink-primary truncate">
                                  {title}
                                </div>
                                <div className="text-[10px] text-ink-subtle truncate">
                                  {subtitle}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-xs font-semibold tabular-nums shrink-0 ${
                                isIncome
                                  ? "text-green-100"
                                  : isTransfer
                                  ? "text-info-100/80"
                                  : "text-ink-primary"
                              }`}
                            >
                              {isIncome ? "+" : isTransfer ? "" : "-"}
                              {cFormat(item.amount, { currency })}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
