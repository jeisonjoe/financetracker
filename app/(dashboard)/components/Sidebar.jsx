"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { nav, navBottom } from "@/app/utils/navItems";
import { useAuth } from "@/app/contexts/AuthContext";
import { useAnalytics } from "@/app/hooks/useFinanceData";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import { cFormat } from "@/app/utils/currencyFormat";
import {
  BiCalendarCheck,
  BiHomeAlt,
  BiListUl,
  BiLogOut,
  BiPlus,
  BiWallet,
  BiX,
} from "react-icons/bi";
import { useState } from "react";
import { motion } from "framer-motion";
import ActionModal from "@/app/components/ActionModal";
import { MOTION_SPRINGS } from "@/app/utils/motion";

const NAV_ICONS = {
  "/dashboard": BiHomeAlt,
  "/dashboard/transactions": BiListUl,
  "/dashboard/planning": BiCalendarCheck,
  "/dashboard/wallets": BiWallet,
};

export default function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const [showLogout, setShowLogout] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { period } = useGlobalPeriod();
  const { data: analytics } = useAnalytics(period);
  const router = useRouter();

  const currency = user?.currency || "INR";
  const wallets = analytics?.wallets || [];
  const pace = analytics?.spendingPace || {};
  const summary = analytics?.summary || {};
  // Sync Monthly pace spend with the transfer-excluded expense math used on Home & Activity
  const paceSpent = Number(summary.expense ?? pace.spent ?? 0);
  const paceCap = Number(pace.spendingCap || 0);
  const paceRemaining = paceCap - paceSpent;
  const pacePct =
    paceCap > 0
      ? Math.min(100, Math.max(0, Math.round((paceSpent / paceCap) * 100)))
      : 0;
  const filledDots = Math.round((pacePct / 100) * 12);

  const handleLogout = async () => {
    await logout();
    setShowLogout(false);
    router.push("/");
  };

  const navContent = (
    <div className="flex flex-col h-full justify-between px-3.5 pt-4 pb-12 overflow-y-auto scrollbar-minimal">
      <div className="flex flex-col gap-5">
        {/* Top brand bar */}
        <div className="flex items-center justify-between px-1.5 pt-0.5">
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 text-ink-primary hover:opacity-90 transition-opacity"
          >
            <div className="w-7 h-7 rounded-lg bg-cta text-cta-ink flex items-center justify-center text-xs font-semibold">
              F
            </div>
            <span className="text-sm font-semibold text-ink-primary">FinTrack</span>
          </Link>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-ink-muted hover:text-ink-primary cursor-pointer"
              aria-label="Close navigation"
            >
              <BiX size={20} />
            </button>
          )}
        </div>

        {/* Primary Nav */}
        <div className="flex flex-col gap-1">
          <span className="px-2.5 pb-1 text-[11px] font-medium text-ink-faint">
            Menu
          </span>
          <nav className="flex flex-col gap-0.5">
            {nav.map((item) => {
              const active = Array.isArray(item.matches)
                ? item.matches.includes(pathname)
                : pathname === item.url;
              const Icon = NAV_ICONS[item.url] || BiHomeAlt;
              return (
                <Link
                  key={item.url}
                  href={item.url}
                  onClick={onCloseMobile}
                  className={`relative px-2.5 py-2 rounded-xl text-[13px] flex items-center gap-2.5 transition-colors duration-150 ${
                    active
                      ? "text-ink-primary font-medium"
                      : "text-ink-muted hover:bg-nav-hover hover:text-ink-primary"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={MOTION_SPRINGS.snappy}
                      className="absolute inset-0 rounded-xl bg-nav-active border border-line-subtle"
                    />
                  )}
                  <Icon
                    size={16}
                    className={`relative z-10 ${
                      active ? "text-ink-primary" : "text-ink-subtle"
                    }`}
                  />
                  <span className="relative z-10">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Wallets Quick List */}
        {wallets.length > 0 && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between px-2.5 pb-1">
              <span className="text-[11px] font-medium text-ink-faint">
                Accounts
              </span>
              <Link
                href="/dashboard/wallets"
                onClick={onCloseMobile}
                className="text-ink-subtle hover:text-ink-primary transition-colors"
                title="Manage accounts"
              >
                <BiPlus size={14} />
              </Link>
            </div>
            <div className="flex flex-col gap-0.5">
              {wallets.slice(0, 4).map((w) => (
                <Link
                  key={w.id}
                  href="/dashboard/wallets"
                  onClick={onCloseMobile}
                  className="px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between gap-2 text-ink-muted hover:bg-nav-hover hover:text-ink-primary transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        w.type === "credit" ? "bg-accent" : "bg-green-100"
                      }`}
                    />
                    <span className="truncate">{w.name}</span>
                  </span>
                  <span className="text-[11px] text-ink-subtle tabular-nums shrink-0">
                    {cFormat(w.balance ?? 0, { currency, decimals: 0 })}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Pace Card & Utility Nav */}
      <div className="flex flex-col gap-3 pt-4">
        {paceCap > 0 && (
          <div className="p-3 rounded-xl bg-surface-elevated border border-line-subtle flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-ink-subtle font-medium">Monthly pace</span>
              <span className="text-ink-primary font-medium tabular-nums">
                {cFormat(paceSpent, { currency, decimals: 0 })} /{" "}
                {cFormat(paceCap, { currency, decimals: 0 })}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1">
              {Array.from({ length: 12 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full ${
                    idx < filledDots
                      ? paceRemaining < 0
                        ? "bg-red-100"
                        : "bg-green-100"
                      : "bg-tint-active"
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] text-ink-subtle tabular-nums">
              {pace.daysRemaining ?? 0}d left · {pacePct}% used
              {Number(summary.transfers) > 0 ? " · excl. transfers" : ""}
            </span>
          </div>
        )}

        <nav className="flex flex-col gap-0.5 pt-2 border-t border-line-faint">
          {navBottom.map((item) => {
            const active = pathname === item.url;
            return (
              <Link
                key={item.url}
                href={item.url}
                onClick={onCloseMobile}
                className={`px-2.5 py-1.5 rounded-xl text-[13px] flex gap-2.5 items-center transition-colors duration-150 ${
                  active
                    ? "bg-nav-active border border-line-subtle text-ink-primary font-medium"
                    : "text-ink-muted hover:text-ink-primary hover:bg-nav-hover border border-transparent"
                }`}
              >
                <item.icon size={15} className="text-ink-subtle" />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            className="px-2.5 py-1.5 rounded-xl text-[13px] flex gap-2.5 items-center text-ink-muted hover:text-red-100 hover:bg-nav-hover cursor-pointer transition-colors duration-150 text-left"
            onClick={() => setShowLogout(true)}
          >
            <BiLogOut size={15} className="text-ink-subtle" />
            <span>Logout</span>
          </button>
        </nav>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[236px] shrink-0 bg-app-bg border-r border-line-subtle h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-backdrop backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        >
          <aside
            className="w-68 max-w-[85vw] bg-app-bg h-full border-r border-line-subtle"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      )}

      <ActionModal
        content="Are you sure you want to log out?"
        secAction={() => setShowLogout(false)}
        primaryAction={handleLogout}
        primaryBtnText="Logout"
        secBtnText="Cancel"
        isOpen={showLogout}
      />
    </>
  );
}
