"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BiBell, BiBoltCircle, BiMenu } from "react-icons/bi";
import { usePathname } from "next/navigation";
import AddTransactionSidebar from "./AddTransactionSidebar";
import QuickAddModal from "./QuickAddModal";
import { nav, navBottom, ROUTE_TITLES } from "@/app/utils/navItems";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import { useAnalytics, usePlanningOverview } from "@/app/hooks/useFinanceData";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import PeriodSelector from "@/app/components/PeriodSelector";
import RhsSidebar from "@/app/components/RhsSidebar";

export default function Header({ onOpenMobileNav }) {
  const { open } = useRhsSidebarStore();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const pathname = usePathname();
  const { data: planning } = usePlanningOverview();
  const { period, setPeriod } = useGlobalPeriod();
  const { data: analyticsData } = useAnalytics(
    period === "salary_cycle" ? "salary_cycle" : undefined
  );
  const hidePeriodSelector = [
    "/dashboard/planning",
    "/dashboard/preferences",
    "/dashboard/debts",
    "/import",
    "/help",
  ].includes(pathname);

  const navItems = [...nav, ...navBottom];
  const currentPath = navItems.find((item) => item.url === pathname);
  const pageTitle = ROUTE_TITLES[pathname] || currentPath?.name || "Home";

  useEffect(() => {
    if (typeof document !== "undefined" && pageTitle) {
      document.title = `${pageTitle} | FinTrack`;
    }
  }, [pageTitle]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = e.target;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickAddOpen(true);
        return;
      }

      if (!isEditable && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setQuickAddOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const overdueCount = planning?.recurringSummary?.overdueCount || 0;
  const dueSoonCount = planning?.recurringSummary?.dueSoonCount || 0;
  const attentionCount = overdueCount + dueSoonCount;

  return (
    <>
      <header className="shrink-0 z-20 flex w-full px-5 sm:px-8 lg:px-10 py-4 items-center justify-between gap-4 bg-surface border-b border-line-faint">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMobileNav && (
            <button
              type="button"
              onClick={onOpenMobileNav}
              className="lg:hidden p-2 rounded-xl bg-surface-elevated text-ink-body cursor-pointer"
              aria-label="Open navigation"
            >
              <BiMenu size={20} />
            </button>
          )}
          <h2 className="text-2xl sm:text-3xl font-light text-ink-primary truncate">
            {pageTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!hidePeriodSelector && (
            <PeriodSelector
              value={period}
              onChange={setPeriod}
              salaryCycle={period === "salary_cycle" ? analyticsData?.salaryCycle : null}
            />
          )}

          {attentionCount > 0 && (
            <Link
              href="/dashboard/planning?tab=recurring"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
                overdueCount > 0
                  ? "bg-red-10 text-red-100 hover:bg-red-10"
                  : "bg-surface-elevated border border-line-subtle text-ink-body hover:bg-surface-hover"
              }`}
            >
              <BiBell size={14} />
              <span>
                {overdueCount > 0
                  ? `${overdueCount} overdue`
                  : `${dueSoonCount} due soon`}
              </span>
            </Link>
          )}

          <button
            type="button"
            className="px-3.5 py-2.5 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-ink-secondary text-sm font-normal cursor-pointer transition-colors inline-flex items-center gap-1.5"
            onClick={() => setQuickAddOpen(true)}
            title="Quick Add (Shortcut: N or Ctrl+K)"
          >
            <BiBoltCircle size={15} className="text-accent" />
            <span className="hidden sm:inline">Quick Add</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] rounded bg-tint text-ink-muted font-mono">
              N
            </kbd>
          </button>

          <button
            type="button"
            className="px-4 py-2.5 rounded-full bg-surface-elevated hover:bg-surface-hover border border-line text-ink-secondary text-sm font-normal cursor-pointer transition-colors inline-flex items-center gap-2"
            onClick={() => open(AddTransactionSidebar)}
          >
            <span>Add Transaction</span>
          </button>
        </div>
      </header>

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onOpenFullForm={(parsed) =>
          open(
            AddTransactionSidebar,
            parsed ? { initialValues: parsed } : undefined
          )
        }
      />

      <RhsSidebar />
    </>
  );
}
