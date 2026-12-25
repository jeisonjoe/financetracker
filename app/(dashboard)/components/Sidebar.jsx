"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { navBottom, navGroups } from "@/app/utils/navItems";
import { useAuth } from "@/app/contexts/AuthContext";
import {
  BiBarChartAlt2,
  BiCalendarCheck,
  BiCategoryAlt,
  BiGroup,
  BiHomeAlt,
  BiListUl,
  BiLogOut,
  BiPieChartAlt2,
  BiWallet,
  BiX,
} from "react-icons/bi";
import { useState } from "react";
import { motion } from "framer-motion";
import ActionModal from "@/app/components/ActionModal";
import { MOTION_SPRINGS } from "@/app/utils/motion";

const NAV_ICONS = {
  "/dashboard": BiHomeAlt,
  "/dashboard/insights": BiBarChartAlt2,
  "/dashboard/transactions": BiListUl,
  "/dashboard/wallets": BiWallet,
  "/dashboard/debts": BiGroup,
  "/dashboard/planning": BiCalendarCheck,
  "/dashboard/budgets": BiPieChartAlt2,
  "/dashboard/categories": BiCategoryAlt,
};

export default function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const [showLogout, setShowLogout] = useState(false);
  const pathname = usePathname();
  const { logout } = useAuth();
  const router = useRouter();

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
            <img
              src="/icon.png"
              alt="FinTrack"
              className="w-7 h-7 rounded-lg object-cover shrink-0"
            />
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

        {/* Grouped Primary Nav — every destination one click away */}
        <div className="flex flex-col gap-3.5">
          {navGroups.map((group) => (
            <div key={group.label} className="flex flex-col gap-0.5">
              <span className="px-2.5 pb-1 text-[11px] font-medium text-ink-faint">
                {group.label}
              </span>
              <nav className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = Array.isArray(item.matches)
                    ? item.matches.includes(pathname)
                    : pathname === item.url;
                  const Icon = NAV_ICONS[item.url] || BiHomeAlt;
                  return (
                    <Link
                      key={item.url}
                      href={item.url}
                      onClick={onCloseMobile}
                      className={`relative px-2.5 py-1.5 rounded-xl text-[13px] flex items-center gap-2.5 transition-colors duration-150 ${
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
          ))}
        </div>

      </div>

      {/* Bottom Utility Nav */}
      <div className="flex flex-col gap-2 pt-4">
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
