"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BiBell, BiMenu, BiPlus, BiSearch } from "react-icons/bi";
import { usePathname } from "next/navigation";
import AddTransactionSidebar from "./AddTransactionSidebar";
import QuickAddModal from "./QuickAddModal";
import { nav, navBottom, ROUTE_TITLES } from "@/app/utils/navItems";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import { useAnalytics, usePlanningOverview } from "@/app/hooks/useFinanceData";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import { useAuth } from "@/app/contexts/AuthContext";
import PeriodSelector from "@/app/components/PeriodSelector";
import RhsSidebar from "@/app/components/RhsSidebar";

export default function Header({ onOpenMobileNav }) {
  const { open } = useRhsSidebarStore();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();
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
  const initials = (user?.fullName || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="shrink-0 z-20 flex w-full px-5 sm:px-7 lg:px-8 py-3 items-center justify-between gap-4 bg-surface-elevated/80 border-b border-line-subtle">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMobileNav && (
            <button
              type="button"
              onClick={onOpenMobileNav}
              className="lg:hidden p-2 rounded-xl bg-surface-elevated border border-line-subtle text-ink-body cursor-pointer"
              aria-label="Open navigation"
            >
              <BiMenu size={18} />
            </button>
          )}
          <h2 className="text-base font-medium text-ink-primary truncate">
            {pageTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!hidePeriodSelector && (
            <PeriodSelector
              value={period}
              onChange={setPeriod}
              salaryCycle={period === "salary_cycle" ? analyticsData?.salaryCycle : null}
            />
          )}

          <button
            type="button"
            className="px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover border border-line-subtle text-ink-subtle hover:text-ink-primary text-xs font-normal cursor-pointer transition-colors inline-flex items-center gap-2"
            onClick={() => setQuickAddOpen(true)}
            title="Quick Add (Shortcut: N or Ctrl+K)"
          >
            <BiSearch size={14} />
            <span className="hidden sm:inline">Quick add...</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] rounded bg-surface-elevated border border-line-subtle text-ink-muted font-mono">
              ⌘K
            </kbd>
          </button>

          {attentionCount > 0 && (
            <Link
              href="/dashboard/planning?tab=recurring"
              className={`relative p-2 rounded-xl border transition-colors ${
                overdueCount > 0
                  ? "bg-red-10 border-red-100/20 text-red-100"
                  : "bg-surface-elevated border-line-subtle text-ink-muted hover:text-ink-primary"
              }`}
              title={
                overdueCount > 0
                  ? `${overdueCount} overdue bills`
                  : `${dueSoonCount} bills due soon`
              }
            >
              <BiBell size={16} />
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cta text-cta-ink text-[10px] font-medium flex items-center justify-center">
                {attentionCount}
              </span>
            </Link>
          )}

          <button
            type="button"
            className="px-3.5 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-cta-ink text-xs font-medium cursor-pointer transition-colors inline-flex items-center gap-1.5"
            onClick={() => open(AddTransactionSidebar)}
          >
            <BiPlus size={15} />
            <span className="hidden sm:inline">Add Transaction</span>
          </button>

          <Link
            href="/dashboard/preferences"
            className="hidden sm:flex w-8 h-8 rounded-full bg-surface border border-line-subtle text-ink-secondary text-xs font-medium items-center justify-center hover:border-line transition-colors"
            title={user?.fullName || "Preferences"}
          >
            {initials}
          </Link>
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
