"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { WindowFrame } from "./LandingMotion";

const SHOWCASE_TABS = [
  {
    key: "overview",
    label: "Overview",
    url: "fintrack.local/dashboard",
    title: "Your financial pulse on one calm canvas",
    description:
      "Track liquid balance, daily cashflow pace, safe spending limits, and items that need attention—without spreadsheet clutter or noisy alerts.",
    highlights: [
      "Liquid balance & net worth snapshot",
      "Real-time safe daily spending pace",
      "Triage queue for upcoming bills & uncategorized rows",
    ],
    src: "/landing/screenshots/hero-dashboard.png",
    alt: "FinTrack Home Dashboard showing liquid balance, cashflow charts, and spending pace",
  },
  {
    key: "activity",
    label: "Activity",
    url: "fintrack.local/dashboard/transactions",
    title: "A searchable ledger built for real cleanup",
    description:
      "Filter by account, type, category, or date window. Toggle self-transfers off to see true spending, switch between list and calendar views, and recategorize inline.",
    highlights: [
      "Exclude transfers from totals with one click",
      "Inline category editing & bulk cleanup actions",
      "Calendar and list views with fast search",
    ],
    src: "/landing/screenshots/activity-ledger.png",
    alt: "FinTrack Activity Ledger showing clean transactions, filters, and category tags",
  },
  {
    key: "plan",
    label: "Plan",
    url: "fintrack.local/dashboard/planning",
    title: "Allocation rules that run ahead of payday",
    description:
      "Shape your monthly income with 50/30/20 sliders, reserve buffers for fixed bills, track recurring commitments, and fund long-term savings goals.",
    highlights: [
      "Customizable 50/30/20, 60/20/20, or 70/15/15 splits",
      "Recurring bills & income due-date tracking",
      "Milestone-based savings goals with monthly targets",
    ],
    src: "/landing/screenshots/plan-autopilot.png",
    alt: "FinTrack Plan and Autopilot view showing 50/30/20 allocation sliders and recurring bills",
  },
  {
    key: "categories",
    label: "Categories",
    url: "fintrack.local/dashboard/categories",
    title: "Structured hierarchies and spending share",
    description:
      "Organize expenses and income into parent categories and subcategories with a unified icon and color system. Merge duplicates cleanly without losing history.",
    highlights: [
      "Donut & trend views for spending share",
      "Parent/subcategory budgets with utilization tracking",
      "Safe one-click category merge tools",
    ],
    src: "/landing/screenshots/categories-share.png",
    alt: "FinTrack Categories view displaying donut chart and subcategory breakdown",
  },
  {
    key: "debts",
    label: "Debts & Loans",
    url: "fintrack.local/dashboard/debts",
    title: "Every split and repayment, transparently tracked",
    description:
      "Know exactly who owes you and whom you owe across trips, dinners, and shared bills. Record partial UPI settlements and keep contact histories tidy.",
    highlights: [
      "Net owed vs. owing summary at a glance",
      "Per-contact split history & settlement logging",
      "Merge duplicate contact names effortlessly",
    ],
    src: "/landing/screenshots/debts-ledger.png",
    alt: "FinTrack Debts and Splits ledger showing contact balances and net owed summary",
  },
];

export default function FeatureShowcase() {
  const [activeKey, setActiveKey] = useState("overview");
  const prefersReduced = useReducedMotion();
  const active = SHOWCASE_TABS.find((tab) => tab.key === activeKey) || SHOWCASE_TABS[0];

  return (
    <div className="flex flex-col gap-8">
      {/* Interactive Tab Bar */}
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="FinTrack product modules"
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-white/[0.08] bg-[#111113] p-1"
        >
          {SHOWCASE_TABS.map((tab) => {
            const isActive = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveKey(tab.key)}
                className={`relative whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                  isActive ? "text-[#09090B]" : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="landing-showcase-pill"
                    transition={{
                      type: "spring",
                      stiffness: prefersReduced ? 1000 : 420,
                      damping: 36,
                    }}
                    className="absolute inset-0 rounded-full bg-[#F4F4F5]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.key}
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
        >
          {/* Copy Column */}
          <div className="flex flex-col gap-5 lg:col-span-4">
            <h3 className="text-2xl font-medium tracking-[-0.02em] text-[#F4F4F5] sm:text-[28px] sm:leading-[1.2]">
              {active.title}
            </h3>
            <p className="text-[15px] leading-[1.65] text-[#A1A1AA]">
              {active.description}
            </p>
            <ul className="flex flex-col gap-3 pt-1">
              {active.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-[14px] text-[#D4D4D8]"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ADE80]/80" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Screenshot Column */}
          <div className="lg:col-span-8">
            <WindowFrame
              src={active.src}
              alt={active.alt}
              label={active.url}
            />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
