"use client";

import Link from "next/link";
import {
  BiCalendarExclamation,
  BiCheckCircle,
  BiRightArrowAlt,
  BiTag,
  BiTimeFive,
} from "react-icons/bi";
import { cFormat } from "@/app/utils/currencyFormat";

/**
 * Compact action-queue card inspired by Kiln's "Waiting on you" panel.
 * Surfaces overdue bills, upcoming recurring items, and uncategorized/triage items.
 */
export default function AttentionQueueCard({
  planning,
  triageSummary,
  currency = "INR",
}) {
  const recurring = planning?.recurring || [];
  const overdueItems = recurring.filter(
    (r) => r.is_active && r.type === "expense" && r.days_until_due < 0
  );
  const dueSoonItems = recurring.filter(
    (r) =>
      r.is_active &&
      r.type === "expense" &&
      r.days_until_due >= 0 &&
      r.days_until_due <= 7
  );
  const uncategorizedCount = triageSummary?.uncategorizedCount || 0;

  const queueItems = [
    ...overdueItems.map((r) => ({
      id: `rec-${r.id}`,
      title: r.title,
      meta: `${cFormat(r.amount, { currency })} · ${Math.abs(r.days_until_due)}d overdue`,
      badge: "Overdue",
      tone: "red",
      href: "/dashboard/planning?tab=recurring",
      icon: BiCalendarExclamation,
    })),
    ...dueSoonItems.map((r) => ({
      id: `rec-${r.id}`,
      title: r.title,
      meta: `${cFormat(r.amount, { currency })} · ${
        r.days_until_due === 0 ? "Due today" : `Due in ${r.days_until_due}d`
      }`,
      badge: r.days_until_due <= 2 ? "Soon" : "Upcoming",
      tone: r.days_until_due <= 2 ? "amber" : "neutral",
      href: "/dashboard/planning?tab=recurring",
      icon: BiTimeFive,
    })),
  ];

  if (uncategorizedCount > 0) {
    queueItems.push({
      id: "uncat",
      title: `${uncategorizedCount} uncategorized ${
        uncategorizedCount === 1 ? "transaction" : "transactions"
      }`,
      meta: "Assign categories for accurate insights",
      badge: "Review",
      tone: "neutral",
      href: "/dashboard/transactions",
      icon: BiTag,
    });
  }

  const totalCount = queueItems.length;
  const urgentCount = overdueItems.length;
  const soonCount = dueSoonItems.length;
  const reviewCount = uncategorizedCount > 0 ? 1 : 0;
  const barTotal = Math.max(1, urgentCount + soonCount + reviewCount);
  const totalDueAmount = [...overdueItems, ...dueSoonItems].reduce(
    (s, r) => s + (Number(r.amount) || 0),
    0
  );

  return (
    <div className="ui-card p-5 flex flex-col justify-between gap-4 h-full">
      <div className="flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink-primary">
              Needs attention
            </h3>
            <p className="text-xs text-ink-subtle mt-0.5">
              {totalCount > 0
                ? "Bills due and items to review"
                : "Everything is up to date"}
            </p>
          </div>
          <span className="w-6 h-6 rounded-full bg-surface border border-line-subtle text-xs font-medium text-ink-secondary flex items-center justify-center tabular-nums">
            {totalCount}
          </span>
        </div>

        {/* Segmented Status Bar */}
        {totalCount > 0 && (
          <div className="flex flex-col gap-1.5">
            <div className="w-full h-1.5 rounded-full bg-tint overflow-hidden flex gap-0.5">
              {urgentCount > 0 && (
                <div
                  style={{ width: `${(urgentCount / barTotal) * 100}%` }}
                  className="h-full bg-red-100 rounded-full"
                />
              )}
              {soonCount > 0 && (
                <div
                  style={{ width: `${(soonCount / barTotal) * 100}%` }}
                  className="h-full bg-amber-100 rounded-full"
                />
              )}
              {reviewCount > 0 && (
                <div
                  style={{ width: `${(reviewCount / barTotal) * 100}%` }}
                  className="h-full bg-green-100 rounded-full"
                />
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-subtle">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-100" />
                Overdue {urgentCount}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-100" />
                Due soon {soonCount}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-100" />
                Review {reviewCount}
              </span>
            </div>
          </div>
        )}

        {/* Queue List - Hairline rows (no box-inside-box clutter) */}
        {totalCount === 0 ? (
          <div className="py-10 flex flex-col items-center justify-center text-center gap-2">
            <BiCheckCircle size={24} className="text-green-100" />
            <span className="text-xs font-medium text-ink-secondary">
              All clear
            </span>
            <span className="text-[11px] text-ink-subtle">
              No overdue bills or pending reviews.
            </span>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-line-faint border-t border-line-faint -mx-2">
            {queueItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              const pillCls =
                item.tone === "red"
                  ? "bg-red-10 text-red-100"
                  : item.tone === "amber"
                  ? "bg-amber-10 text-amber-100"
                  : "bg-surface text-ink-muted border border-line-subtle";
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-center justify-between gap-2.5 px-2 py-2.5 rounded-lg hover:bg-surface-hover/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-surface border border-line-subtle flex items-center justify-center text-ink-muted shrink-0">
                      <Icon size={15} />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-medium text-ink-primary truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] text-ink-subtle truncate tabular-nums">
                        {item.meta}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${pillCls}`}
                  >
                    {item.badge}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5 pt-3 border-t border-line-faint">
        {totalDueAmount > 0 && (
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-ink-subtle">Total bills pending</span>
            <span className="font-semibold text-ink-primary">
              {cFormat(totalDueAmount, { currency, decimals: 0 })}
            </span>
          </div>
        )}
        <Link
          href="/dashboard/planning?tab=recurring"
          className="flex items-center justify-between text-xs text-ink-muted hover:text-ink-primary transition-colors"
        >
          <span>Open planning</span>
          <BiRightArrowAlt size={16} />
        </Link>
      </div>
    </div>
  );
}
