"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, MotionConfig, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  BiChevronDown,
  BiCommand,
  BiDesktop,
  BiDownload,
  BiFile,
  BiGitBranch,
  BiLockAlt,
  BiReceipt,
  BiRightArrowAlt,
  BiShieldQuarter,
  BiSync,
  BiTransfer,
  BiUserCheck,
} from "react-icons/bi";
import {
  AmbientHeroBackdrop,
  HeroProductFrame,
  Reveal,
  WindowFrame,
} from "./LandingMotion";
import {
  FlowPipelineSvg,
  StepIconSvg,
} from "./LandingSvgGraphics";
import FeatureShowcase from "./FeatureShowcase";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
];

const VALUE_PILLARS = [
  {
    icon: BiLockAlt,
    title: "Local-First Privacy",
    desc: "Run with your own local database or private instance. No ads, no data brokers.",
  },
  {
    icon: BiSync,
    title: "Multi-Account Sync",
    desc: "Debit, credit, cash, digital UPI, and investment wallets unified in one ledger.",
  },
  {
    icon: BiReceipt,
    title: "Smart Bill Matching",
    desc: "Recurring bills, salary cycles, and subscriptions automatically surfaced before due dates.",
  },
  {
    icon: BiUserCheck,
    title: "UPI & Debt Ledger",
    desc: "Split expenses, log repayments, and track net balances across every contact.",
  },
];

const HOW_IT_WORKS = [
  {
    step: 1,
    title: "Import statements",
    description:
      "Upload CSV, XLS, password-protected PDF bank statements, or Google Pay Activity HTML exports. FinTrack previews and reconciles before anything is saved.",
  },
  {
    step: 2,
    title: "Organize & set rules",
    description:
      "Auto-deduplicate rows, clean noisy UPI descriptions with merchant rules, tag self-transfers, and assign parent/subcategory budgets.",
  },
  {
    step: 3,
    title: "Spend with clarity",
    description:
      "Know your real safe daily spending limit, track 50/30/20 allocation health, monitor savings goals, and ask AI insights about your trends.",
  },
];

const REAL_WORLD_CARDS = [
  {
    icon: BiTransfer,
    title: "Self-transfer exclusion",
    description:
      "Moving money from checking to savings or paying your credit card bill shouldn't inflate your monthly expenses. Toggle transfers out in one click.",
  },
  {
    icon: BiGitBranch,
    title: "Merchant alias cleanup",
    description:
      "Turn cryptic UPI strings like `UPI/432981/BLUTOKAI@okhdfc` into clean, searchable merchant names automatically using reusable rules.",
  },
  {
    icon: BiReceipt,
    title: "Smart bill & reversal netting",
    description:
      "Failed UPI payments and instant refunds net out accurately so your spending totals never get distorted by pending reversals.",
  },
  {
    icon: BiCommand,
    title: "Quick Add & AI spend analysis",
    description:
      "Log entries fast from anywhere, ask plain-English questions about your spending, or check affordability before making a large purchase.",
  },
];

const RECONCILE_DEMO_ROWS = [
  {
    id: "upi",
    rawTitle: "UPI/43298102/BLUTOKAI@okhdfc/P2M",
    rawSub: "Uncategorized · Raw bank text",
    rawAmount: "−₹420",
    cleanTitle: "Blue Tokai Coffee",
    cleanSub: "Food & Dining · Coffee & Cafes",
    cleanAmount: "−₹420",
    cleanTag: "Auto-tagged",
    cleanTone: "neutral",
  },
  {
    id: "transfer",
    rawTitle: "HDFC SAVINGS → SBI / SIP AUTO",
    rawSub: "Counted as an expense",
    rawAmount: "−₹20,000",
    cleanTitle: "HDFC → Nifty Index SIP",
    cleanSub: "Self-transfer · Excluded from spend",
    cleanAmount: "₹20,000",
    cleanTag: "Excluded",
    cleanTone: "slate",
  },
  {
    id: "reversal",
    rawTitle: "REV-UPI/882103 FAILED DEBIT",
    rawSub: "Double-counted across summary",
    rawAmount: "+₹1,250",
    cleanTitle: "Failed UPI reversal",
    cleanSub: "Netted automatically against outflow",
    cleanAmount: "₹0 net",
    cleanTag: "Netted",
    cleanTone: "emerald",
  },
  {
    id: "split",
    rawTitle: "TOIT KITCHEN · FULL BILL",
    rawSub: "Needs separate split app note",
    rawAmount: "−₹2,400",
    cleanTitle: "Toit Kitchen",
    cleanSub: "Your share · ₹1,200 owed by Priya",
    cleanAmount: "−₹1,200",
    cleanTag: "Split tracked",
    cleanTone: "emerald",
  },
];

const PORTABILITY_ITEMS = [
  {
    icon: BiDesktop,
    title: "Windows desktop app",
    description:
      "Ships as a packaged Electron installer alongside the Next.js web app so you can run FinTrack natively on your machine.",
  },
  {
    icon: BiFile,
    title: "Protected PDF & UPI import",
    description:
      "Parse CSV, Excel (XLS/XLSX), password-protected bank PDFs, and Google Pay Activity HTML exports with reconciliation previews.",
  },
  {
    icon: BiDownload,
    title: "Spreadsheet exports",
    description:
      "Export filtered ledger views anytime to CSV or Excel whenever you want to archive records or share with an accountant.",
  },
  {
    icon: BiShieldQuarter,
    title: "One-click JSON backup",
    description:
      "Download and restore wallets, categories, rules, goals, recurring bills, and transaction history in a single portable file.",
  },
];

const SECURITY_PILLARS = [
  {
    icon: BiLockAlt,
    title: "No bank login scraping",
    description:
      "FinTrack never asks for net-banking passwords or third-party aggregator tokens. Everything comes from your own statement exports or manual entries.",
  },
  {
    icon: BiDesktop,
    title: "Local-first storage",
    description:
      "Run FinTrack natively with the Windows desktop app or your own database instance. Your financial history stays under your control—not an ad network.",
  },
  {
    icon: BiFile,
    title: "Protected PDF handling",
    description:
      "Password-protected bank statements are decrypted only during import to extract your rows. Statement passwords are never persisted.",
  },
  {
    icon: BiShieldQuarter,
    title: "Optional AI, full portability",
    description:
      "Every core feature works deterministically with zero AI keys required. Export your entire ledger as portable JSON, CSV, or Excel anytime.",
  },
];

const QUICK_ADD_EXAMPLES = [
  { input: "180 iced coffee", result: "Food & Dining · ₹180" },
  { input: "1200/3 dinner split rahul", result: "Split · ₹400 each" },
  { input: "+50000 salary", result: "Income · ₹50,000" },
  { input: "450+120 groceries #home", result: "Groceries · ₹570 · #home" },
];

const FAQ_ITEMS = [
  {
    q: "Does FinTrack share my bank credentials or sell my data?",
    a: "No. FinTrack works from statement imports and manual entries with a local-first database architecture. There are no ads, third-party trackers, or credential scraping.",
  },
  {
    q: "Which Indian banks and export formats are supported?",
    a: "FinTrack supports CSV, Excel (XLS/XLSX), password-protected PDF bank statements, and Google Pay Activity HTML exports—with built-in deduplication and reconciliation previews.",
  },
  {
    q: "How are self-transfers and refunds handled?",
    a: "Transfers between your own accounts (such as bank-to-SIP or credit card payments) are separated from true expenses, and UPI reversals are netted so your cashflow totals stay accurate.",
  },
  {
    q: "Is AI spend analysis required to use FinTrack?",
    a: "Not at all. Every core workflow—dashboard analytics, activity ledger, 50/30/20 planning, budgets, categories, and debts—runs deterministically without an AI API key. AI insights are strictly optional.",
  },
  {
    q: "How does Salary Cycle mode work?",
    a: "When you switch the period selector to Salary Cycle, FinTrack anchors your cashflow window and daily spending pace to your latest salary credit instead of forcing a calendar-month reset.",
  },
  {
    q: "How does the Can I Afford It? check calculate safety?",
    a: "It simulates the purchase against your live liquid balance, upcoming recurring bills due this month, monthly reserve buffer, and remaining category budget to show whether the spend is safe or dips into commitments.",
  },
  {
    q: "How do backups and data migration work?",
    a: "FinTrack includes a built-in JSON backup endpoint exporting your wallets, categories, rules, plans, goals, recurring items, and transactions—plus one-click restore and CSV/XLSX exports.",
  },
  {
    q: "Can I use FinTrack as a desktop app or with multiple currencies?",
    a: "Yes. FinTrack ships as both a responsive web app and a packaged Electron desktop app for Windows, and includes currency formatting and conversion utilities across your account settings.",
  },
];

export default function LandingClient() {
  const [openFaq, setOpenFaq] = useState(0);
  const [compareMode, setCompareMode] = useState("reconciled");
  const [highlightedRow, setHighlightedRow] = useState(null);
  const prefersReduced = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen w-full bg-[#0A0A0B] text-[#F4F4F5]">
        {/* 1. Minimal Sticky Navbar */}
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0A0A0B]/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-8">
            <Link
              href="/landing"
              className="group flex items-center gap-2.5 text-[15px] font-medium tracking-[-0.015em] text-[#F4F4F5]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.12] bg-[#141417] transition-all duration-200 group-hover:scale-105 group-hover:border-[#4ADE80]/40 group-hover:shadow-[0_0_16px_-4px_rgba(74,222,128,0.4)]">
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-3" aria-hidden="true">
                  <path
                    d="M4 13.5 L8.2 9.3 L11.2 12.1 L16 6.5"
                    stroke="#F4F4F5"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="16" cy="6.5" r="1.5" fill="#4ADE80" />
                </svg>
              </span>
              FinTrack
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-7 md:flex"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="group relative py-1 text-[13.5px] text-[#A1A1AA] transition-colors duration-150 hover:text-[#F4F4F5]"
                >
                  {link.label}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-[#4ADE80]/75 transition-transform duration-200 ease-out group-hover:scale-x-100"
                  />
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="hidden text-[13.5px] text-[#A1A1AA] transition-colors hover:text-[#F4F4F5] sm:inline-flex"
              >
                Sign in
              </Link>
              <Link
                href="/dashboard"
                className="group inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F4F4F5] px-4 text-[13px] font-medium text-[#09090B] transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_8px_24px_-8px_rgba(255,255,255,0.3)] active:translate-y-0 active:scale-[0.97]"
              >
                Launch App
                <BiRightArrowAlt className="text-[16px] transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </header>

        <main className="relative">
          {/* 2. Hero Section */}
          <section className="relative isolate px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:pb-28">
            <AmbientHeroBackdrop />

            <div className="relative z-10 mx-auto flex max-w-[820px] flex-col items-center text-center">
              {/* Interactive status pill with calm pulsing emerald halo */}
              <motion.a
                href="#features"
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={prefersReduced ? undefined : { y: -1 }}
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="group mb-6 inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 py-1.5 text-[12px] text-[#D4D4D8] backdrop-blur-sm transition-colors duration-200 hover:border-white/[0.2] hover:bg-white/[0.055]"
              >
                <span className="relative flex h-2 w-2 items-center justify-center">
                  {!prefersReduced && (
                    <motion.span
                      animate={{ scale: [1, 2.2, 1], opacity: [0.55, 0, 0.55] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 rounded-full bg-[#4ADE80]"
                    />
                  )}
                  <span className="relative h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                </span>
                <span>Personal Finance, Reconciled</span>
                <BiRightArrowAlt className="text-[14px] text-[#A1A1AA] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#F4F4F5]" />
              </motion.a>

              {/* Masked staggered headline reveal + kinetic underline on "actually" */}
              <h1 className="text-[38px] font-medium leading-[1.08] tracking-[-0.035em] text-[#F4F4F5] sm:text-[56px] lg:text-[64px]">
                <span className="block overflow-hidden pb-1">
                  <motion.span
                    className="block"
                    initial={
                      prefersReduced
                        ? false
                        : { opacity: 0, y: "65%", filter: "blur(6px)" }
                    }
                    animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
                    transition={{
                      duration: 0.62,
                      delay: 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    See where your money
                  </motion.span>
                </span>
                <span className="block overflow-hidden pb-2">
                  <motion.span
                    className="block"
                    initial={
                      prefersReduced
                        ? false
                        : { opacity: 0, y: "65%", filter: "blur(6px)" }
                    }
                    animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
                    transition={{
                      duration: 0.62,
                      delay: 0.16,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <span className="relative inline-block">
                      actually
                      <motion.span
                        aria-hidden="true"
                        initial={prefersReduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.65,
                          delay: 0.58,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="pointer-events-none absolute -bottom-1 left-0 right-0 h-[2.5px] origin-left rounded-full"
                        style={{
                          background:
                            "linear-gradient(90deg, rgba(74,222,128,0.85) 0%, rgba(147,197,253,0.55) 75%, transparent 100%)",
                        }}
                      />
                    </span>{" "}
                    goes.
                  </motion.span>
                </span>
              </h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 max-w-[600px] text-[15.5px] leading-[1.65] text-[#A1A1AA] sm:text-[17px]"
              >
                FinTrack separates real expenses from self-transfers, cleans noisy
                UPI descriptions, tracks friend splits, and keeps upcoming bills
                visible—inside one calm, private workspace.
              </motion.p>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 flex flex-wrap items-center justify-center gap-3"
              >
                <Link
                  href="/dashboard"
                  className="group inline-flex h-11 items-center gap-2 rounded-xl bg-[#F4F4F5] px-6 text-[14px] font-medium text-[#09090B] transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_10px_28px_-10px_rgba(255,255,255,0.35)] active:translate-y-0 active:scale-[0.97]"
                >
                  Open FinTrack
                  <BiRightArrowAlt className="text-[18px] transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.1] bg-[#111113] px-6 text-[14px] font-medium text-[#F4F4F5] transition-all duration-150 hover:-translate-y-0.5 hover:border-white/[0.22] hover:bg-[#19191E] active:translate-y-0 active:scale-[0.97]"
                >
                  Explore Features
                </a>
              </motion.div>
            </div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 mt-14 sm:mt-16"
            >
              <HeroProductFrame
                src="/landing/screenshots/hero-dashboard.png"
                alt="FinTrack dashboard overview showing balance, cashflow charts, and spending pace"
              />
            </motion.div>
          </section>

          {/* 3. Key Value Strip */}
          <section className="border-y border-white/[0.06] bg-[#0D0D0F] px-5 py-12 sm:px-8">
            <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {VALUE_PILLARS.map((pillar, i) => {
                const Icon = pillar.icon;
                return (
                  <Reveal key={pillar.title} delay={i * 0.05} className="group flex flex-col gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111113] text-[#D4D4D8] transition-all duration-200 group-hover:scale-110 group-hover:border-[#4ADE80]/30 group-hover:text-[#4ADE80]">
                      <Icon className="text-[18px]" />
                    </div>
                    <h2 className="text-[14.5px] font-medium text-[#F4F4F5]">
                      {pillar.title}
                    </h2>
                    <p className="text-[13.5px] leading-[1.6] text-[#A1A1AA]">
                      {pillar.desc}
                    </p>
                  </Reveal>
                );
              })}
            </div>
          </section>

          {/* 4. Interactive Feature Showcase */}
          <section id="features" className="scroll-mt-20 px-5 py-24 sm:px-8 lg:py-28">
            <div className="mx-auto max-w-[1200px]">
              <Reveal className="mx-auto mb-12 max-w-[640px] text-center">
                <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.028em] text-[#F4F4F5] sm:text-[42px]">
                  Every workflow, designed for quiet precision.
                </h2>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-[#A1A1AA]">
                  Switch between FinTrack&apos;s core modules—from your daily home
                  pulse to category share and friend settlements.
                </p>
              </Reveal>

              <FeatureShowcase />
            </div>
          </section>

          {/* Bento Grid Spotlight */}
          <section className="px-5 pb-24 sm:px-8 lg:pb-28">
            <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Wide Card 1: Multi-Account Sync */}
              <Reveal className="flex flex-col justify-between gap-6 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-colors duration-200 hover:border-white/[0.14] lg:col-span-7 sm:p-8">
                <div className="max-w-[460px]">
                  <h3 className="text-[20px] font-medium tracking-[-0.02em] text-[#F4F4F5]">
                    All your accounts in one balanced view
                  </h3>
                  <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#A1A1AA]">
                    Reconcile debit, credit, cash, digital UPI wallets, and SIP
                    investments side by side—with credit utilization and statement
                    due days always in sight.
                  </p>
                </div>
                <div className="flex items-end justify-center pt-2">
                  <div className="w-full max-w-[490px] mix-blend-lighten">
                    <img
                      src="/landing/accounts-wallet.jpg"
                      alt="Matte obsidian organizer holding four aligned account cards in obsidian, aluminum, smoked glass, and titanium"
                      loading="lazy"
                      decoding="async"
                      className="block h-auto w-full select-none object-contain"
                      style={{
                        filter: "brightness(0.86) contrast(1.16)",
                        maskImage:
                          "radial-gradient(ellipse 80% 78% at 50% 54%, #000 58%, transparent 100%)",
                        WebkitMaskImage:
                          "radial-gradient(ellipse 80% 78% at 50% 54%, #000 58%, transparent 100%)",
                      }}
                    />
                  </div>
                </div>
              </Reveal>

              {/* Card 2: Mobile Preview */}
              <Reveal
                delay={0.08}
                className="flex flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-colors duration-200 hover:border-white/[0.14] lg:col-span-5 sm:p-8"
              >
                <div>
                  <h3 className="text-[20px] font-medium tracking-[-0.02em] text-[#F4F4F5]">
                    Responsive wherever you check in
                  </h3>
                  <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#A1A1AA]">
                    Glance at your liquid balance, daily pace, and pending bills
                    cleanly on phone or desktop.
                  </p>
                </div>
                <div className="mx-auto w-[220px] overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#0A0A0B] p-1.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
                  <div className="overflow-hidden rounded-[17px] border border-white/[0.05]">
                    <img
                      src="/landing/screenshots/mobile-preview.png"
                      alt="FinTrack mobile responsive dashboard preview"
                      width={390}
                      height={844}
                      loading="lazy"
                      className="block h-[270px] w-full object-cover object-top"
                    />
                  </div>
                </div>
              </Reveal>

              {/* Alternating Spotlight Row: Plan & Categories */}
              <Reveal className="flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-colors duration-200 hover:border-white/[0.14] lg:col-span-6">
                <div>
                  <h3 className="text-[19px] font-medium tracking-[-0.015em] text-[#F4F4F5]">
                    50/30/20 planning &amp; goal pacing
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.6] text-[#A1A1AA]">
                    Tune needs, wants, and savings sliders against real recurring
                    commitments so you always know what is truly free to spend.
                  </p>
                </div>
                <WindowFrame
                  src="/landing/screenshots/plan-autopilot.png"
                  alt="FinTrack planning sliders and recurring bills"
                />
              </Reveal>

              <Reveal
                delay={0.08}
                className="flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-colors duration-200 hover:border-white/[0.14] lg:col-span-6"
              >
                <div>
                  <h3 className="text-[19px] font-medium tracking-[-0.015em] text-[#F4F4F5]">
                    Category share &amp; subcategory drilldowns
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.6] text-[#A1A1AA]">
                    Spot where spending creeps up with icon-coded categories,
                    monthly utilization caps, and clean merge tools.
                  </p>
                </div>
                <WindowFrame
                  src="/landing/screenshots/categories-share.png"
                  alt="FinTrack category donut chart and subcategory share"
                />
              </Reveal>
            </div>
          </section>

          {/* 5. How It Works (3-Step Visual Flow) */}
          <section
            id="how-it-works"
            className="scroll-mt-20 border-t border-white/[0.06] bg-[#0D0D0F] px-5 py-24 sm:px-8 lg:py-28"
          >
            <div className="mx-auto max-w-[1200px]">
              <Reveal className="mx-auto mb-12 max-w-[600px] text-center">
                <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.028em] text-[#F4F4F5] sm:text-[40px]">
                  From messy statements to clear cashflow.
                </h2>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-[#A1A1AA]">
                  Bring in months of bank and UPI history in minutes without
                  manual data entry.
                </p>
              </Reveal>

              <Reveal className="mb-14 overflow-x-auto no-scrollbar rounded-2xl border border-white/[0.08] bg-[#111113] p-6 sm:p-10">
                <FlowPipelineSvg className="min-w-[640px]" />
              </Reveal>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {HOW_IT_WORKS.map((item, i) => (
                  <Reveal
                    key={item.step}
                    delay={i * 0.06}
                    className="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#111113] p-6"
                  >
                    <div className="flex items-center justify-between">
                      <StepIconSvg step={item.step} />
                      <span className="text-[12px] text-[#71717A] tabular-nums">
                        0{item.step}
                      </span>
                    </div>
                    <h3 className="text-[17px] font-medium text-[#F4F4F5]">
                      {item.title}
                    </h3>
                    <p className="text-[14px] leading-[1.65] text-[#A1A1AA]">
                      {item.description}
                    </p>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* 6. Built for Real-World Finances */}
          <section className="px-5 py-24 sm:px-8 lg:py-28">
            <div className="mx-auto max-w-[1200px]">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                <Reveal className="flex flex-col gap-4 lg:col-span-5">
                  <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.028em] text-[#F4F4F5] sm:text-[38px]">
                    Built for real UPI &amp; Indian finances.
                  </h2>
                  <p className="text-[15px] leading-[1.65] text-[#A1A1AA]">
                    Most finance apps break on everyday realities—duplicate UPI
                    narrations, failed payment reversals, salary-cycle budgets, and
                    splitting dinner with friends. FinTrack handles them natively.
                  </p>
                  <div className="mt-2 flex justify-center lg:justify-start">
                    <div className="w-[240px] mix-blend-lighten sm:w-[270px]">
                      <img
                        src="/landing/upi-mobile.jpg"
                        alt="Minimalist matte obsidian smartphone with frosted glass contactless payment waves"
                        loading="lazy"
                        decoding="async"
                        className="block h-auto w-full select-none object-contain"
                        style={{
                          filter: "brightness(0.88) contrast(1.14)",
                          maskImage:
                            "radial-gradient(ellipse 88% 88% at 50% 50%, #000 70%, transparent 100%)",
                          WebkitMaskImage:
                            "radial-gradient(ellipse 88% 88% at 50% 50%, #000 70%, transparent 100%)",
                        }}
                      />
                    </div>
                  </div>
                </Reveal>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                  {REAL_WORLD_CARDS.map((card, i) => {
                    const Icon = card.icon;
                    return (
                      <Reveal
                        key={card.title}
                        delay={i * 0.05}
                        className="group flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-white/[0.2] hover:bg-[#151519]"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#E4E4E7] transition-all duration-200 group-hover:scale-110 group-hover:border-[#4ADE80]/35 group-hover:bg-[#4ADE80]/10 group-hover:text-[#4ADE80]">
                          <Icon className="text-[18px]" />
                        </div>
                        <h3 className="text-[16px] font-medium text-[#F4F4F5]">
                          {card.title}
                        </h3>
                        <p className="text-[13.5px] leading-[1.6] text-[#A1A1AA]">
                          {card.description}
                        </p>
                      </Reveal>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Insights & AI Spend Analysis Spotlight */}
          <section className="border-t border-white/[0.06] bg-[#0D0D0F] px-5 py-24 sm:px-8 lg:py-28">
            <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <Reveal className="flex flex-col gap-4 lg:col-span-4">
                <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.028em] text-[#F4F4F5] sm:text-[36px]">
                  Insights that uncover quiet habits.
                </h2>
                <p className="text-[15px] leading-[1.65] text-[#A1A1AA]">
                  See your top merchants, small-spend leakage under ₹200,
                  day-of-week patterns, spending heatmaps, and emergency runway
                  in one clear view.
                </p>
                <p className="text-[14px] leading-[1.6] text-[#71717A]">
                  Core analytics run deterministically on your ledger. Optional
                  AI spend analysis and natural-language Q&amp;A work with your
                  own key whenever you want them.
                </p>
                <ul className="flex flex-col gap-2.5 pt-2 text-[14px] text-[#D4D4D8]">
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ADE80]/80" />
                    Top merchants with visit frequency and average ticket
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ADE80]/80" />
                    Micro-spend leakage summary and frequent spots
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ADE80]/80" />
                    Day-of-week profile, tag breakdown, and runway chart
                  </li>
                </ul>
              </Reveal>

              <Reveal delay={0.08} className="lg:col-span-8">
                <WindowFrame
                  src="/landing/screenshots/insights-overview.png"
                  alt="FinTrack Insights page showing top merchants, frequency bar chart, and small-spend leakage"
                  label="fintrack.local/dashboard/insights"
                />
              </Reveal>
            </div>
          </section>

          {/* Quick Add & Can I Afford It? Strip */}
          <section className="px-5 py-24 sm:px-8 lg:py-28">
            <div className="mx-auto max-w-[1200px]">
              <Reveal className="mx-auto mb-12 max-w-[600px] text-center">
                <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.028em] text-[#F4F4F5] sm:text-[38px]">
                  Fast entry when you spend. Clarity before you do.
                </h2>
              </Reveal>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <Reveal className="flex flex-col justify-between gap-6 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 sm:p-8">
                  <div>
                    <h3 className="text-[20px] font-medium tracking-[-0.015em] text-[#F4F4F5]">
                      Natural-language Quick Add (⌘K)
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-[1.6] text-[#A1A1AA]">
                      Type inline math, splits, tags, and descriptions from
                      anywhere in FinTrack. Amounts, categories, and split
                      entries are parsed automatically.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    {QUICK_ADD_EXAMPLES.map((ex) => (
                      <div
                        key={ex.input}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0A0A0B] px-3.5 py-2.5 text-[13px] transition-all duration-150 hover:translate-x-1 hover:border-white/[0.14] hover:bg-[#141418]"
                      >
                        <span className="truncate text-[#F4F4F5]">
                          {ex.input}
                        </span>
                        <span className="shrink-0 text-[#A1A1AA] tabular-nums">
                          {ex.result}
                        </span>
                      </div>
                    ))}
                  </div>
                </Reveal>

                <Reveal
                  delay={0.08}
                  className="flex flex-col justify-between gap-6 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 sm:p-8"
                >
                  <div>
                    <h3 className="text-[20px] font-medium tracking-[-0.015em] text-[#F4F4F5]">
                      Can I Afford It? simulation
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-[1.6] text-[#A1A1AA]">
                      Test a purchase before making it. FinTrack checks your
                      liquid balance against upcoming fixed bills, reserve
                      buffers, and your daily spending allowance.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-[#0A0A0B] p-4">
                    <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                      <span className="text-[13px] text-[#A1A1AA]">
                        Test purchase
                      </span>
                      <span className="text-[18px] font-medium text-[#F4F4F5] tabular-nums">
                        ₹5,000
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[13px]">
                      <div>
                        <p className="text-[#71717A]">Liquid after bills</p>
                        <p className="mt-0.5 font-medium text-[#F4F4F5] tabular-nums">
                          ₹1,43,971
                        </p>
                      </div>
                      <div>
                        <p className="text-[#71717A]">Updated daily pace</p>
                        <p className="mt-0.5 font-medium text-[#F4F4F5] tabular-nums">
                          ₹1,854/day
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-[#4ADE80]/[0.08] px-3 py-2 text-[12.5px] text-[#4ADE80]">
                      <span>Safe to spend</span>
                      <span className="tabular-nums">Bills covered</span>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* Interactive Storytelling: Raw Bank Export vs True Spending */}
          <section className="border-t border-white/[0.06] bg-[#0D0D0F] px-5 py-24 sm:px-8 lg:py-28">
            <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 lg:grid-cols-12">
              {/* Left Narrative Column */}
              <Reveal className="flex flex-col gap-7 lg:col-span-5">
                <div>
                  <h2 className="text-[32px] font-medium leading-[1.12] tracking-[-0.032em] text-[#F4F4F5] sm:text-[40px]">
                    <span className="block text-[#8E8E98]">
                      Your bank says{" "}
                      <span className="line-through decoration-[#D97777]/60 decoration-[2px] tabular-nums">
                        ₹22,820
                      </span>
                      .
                    </span>
                    <span className="mt-1 block text-[#F4F4F5]">
                      You spent <span className="tabular-nums">₹1,620</span>.
                    </span>
                  </h2>
                  <p className="mt-4 max-w-[420px] text-[15px] leading-[1.65] text-[#A1A1AA]">
                    A coffee, a SIP transfer, a failed payment, and dinner with
                    a friend—four ordinary entries that break raw bank totals.
                  </p>
                </div>

                {/* Open editorial reconciliation receipt (hover highlights matching row) */}
                <div className="flex flex-col">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 text-[13px] text-[#8E8E98]">
                    <span>Raw bank outflow</span>
                    <span className="tabular-nums">₹22,820</span>
                  </div>

                  <div className="flex flex-col divide-y divide-white/[0.05]">
                    {[
                      {
                        rowId: "transfer",
                        dot: "bg-[#93C5FD]",
                        label: "Self-transfer to your SIP",
                        delta: "−₹20,000",
                      },
                      {
                        rowId: "split",
                        dot: "bg-[#4ADE80]",
                        label: "Priya’s half of dinner",
                        delta: "−₹1,200",
                      },
                      {
                        rowId: "reversal",
                        dot: "bg-[#A1A1AA]",
                        label: "Failed UPI debit & refund",
                        delta: "₹0 net",
                      },
                    ].map((item) => {
                      const isActive = highlightedRow === item.rowId;
                      return (
                        <button
                          key={item.rowId}
                          type="button"
                          onMouseEnter={() => setHighlightedRow(item.rowId)}
                          onMouseLeave={() => setHighlightedRow(null)}
                          onFocus={() => setHighlightedRow(item.rowId)}
                          onBlur={() => setHighlightedRow(null)}
                          className={`group flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors duration-150 ${
                            isActive ? "text-[#F4F4F5]" : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5 text-[13.5px]">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full transition-transform duration-150 ${item.dot} ${
                                isActive ? "scale-150" : "group-hover:scale-125"
                              }`}
                            />
                            <span>{item.label}</span>
                          </span>
                          <span className="shrink-0 text-[13.5px] font-medium tabular-nums text-[#D4D4D8]">
                            {item.delta}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.14] pt-3.5">
                    <span className="text-[13.5px] font-medium text-[#F4F4F5]">
                      Actual personal spending
                    </span>
                    <span className="text-[16px] font-medium text-[#4ADE80] tabular-nums">
                      ₹1,620
                    </span>
                  </div>
                </div>
              </Reveal>

              {/* Right Interactive Proof Column */}
              <Reveal delay={0.08} className="lg:col-span-7">
                <div className="mb-5 flex items-center justify-between gap-4">
                  <div
                    role="tablist"
                    aria-label="Compare raw statement vs reconciled ledger"
                    className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#111113] p-1"
                  >
                    {[
                      { key: "raw", label: "Raw statement" },
                      { key: "reconciled", label: "With FinTrack" },
                    ].map((tab) => {
                      const active = compareMode === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setCompareMode(tab.key)}
                          className={`relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                            active
                              ? "text-[#09090B]"
                              : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="compare-mode-pill"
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
                  <span className="hidden text-[12.5px] text-[#71717A] sm:inline">
                    4 sample entries
                  </span>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111113]">
                  {/* Summary header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] bg-[#141418] px-6 py-5">
                    <div>
                      <p className="text-[12.5px] text-[#A1A1AA]">
                        {compareMode === "raw"
                          ? "Reported outflow (inflated)"
                          : "True personal spending"}
                      </p>
                      <p
                        className={`mt-1 text-[30px] font-medium tracking-[-0.025em] tabular-nums transition-colors duration-200 ${
                          compareMode === "raw"
                            ? "text-[#D97777]"
                            : "text-[#F4F4F5]"
                        }`}
                      >
                        {compareMode === "raw" ? "₹22,820" : "₹1,620"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors duration-200 ${
                        compareMode === "raw"
                          ? "bg-[#D97777]/12 text-[#D97777]"
                          : "bg-[#4ADE80]/12 text-[#4ADE80]"
                      }`}
                    >
                      {compareMode === "raw"
                        ? "₹21,200 overstated"
                        : "Reconciled cleanly"}
                    </span>
                  </div>

                  {/* Morphing transaction list */}
                  <div className="divide-y divide-white/[0.06]">
                    {RECONCILE_DEMO_ROWS.map((row) => {
                      const isRaw = compareMode === "raw";
                      const tagClass =
                        row.cleanTone === "slate"
                          ? "bg-[#38BDF8]/10 text-[#93C5FD]"
                          : row.cleanTone === "emerald"
                          ? "bg-[#4ADE80]/10 text-[#4ADE80]"
                          : "bg-white/[0.06] text-[#D4D4D8]";

                      const isLinked = highlightedRow === row.id;
                      return (
                        <div
                          key={row.id}
                          onMouseEnter={() => setHighlightedRow(row.id)}
                          onMouseLeave={() => setHighlightedRow(null)}
                          className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition-all duration-150 ${
                            isLinked
                              ? "bg-white/[0.04]"
                              : highlightedRow
                              ? "opacity-45"
                              : !isRaw && row.id === "transfer"
                              ? "opacity-60"
                              : "opacity-100"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-[14px] font-medium transition-colors duration-200 ${
                                isRaw ? "text-[#A1A1AA]" : "text-[#F4F4F5]"
                              }`}
                            >
                              {isRaw ? row.rawTitle : row.cleanTitle}
                            </p>
                            <p className="mt-0.5 text-[12.5px] text-[#7C7C88]">
                              {isRaw ? row.rawSub : row.cleanSub}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            {!isRaw && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${tagClass}`}
                              >
                                {row.cleanTag}
                              </span>
                            )}
                            <span
                              className={`min-w-[78px] text-right text-[14px] font-medium tabular-nums ${
                                !isRaw && row.id === "transfer"
                                  ? "text-[#7C7C88] line-through"
                                  : isRaw
                                  ? "text-[#A1A1AA]"
                                  : "text-[#F4F4F5]"
                              }`}
                            >
                              {isRaw ? row.rawAmount : row.cleanAmount}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Reveal>
            </div>
          </section>

              {/* Desktop & Data Portability Band */}
          <section className="px-5 py-24 sm:px-8 lg:py-28">
            <div className="mx-auto max-w-[1200px]">
              <div className="mb-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <Reveal className="lg:col-span-7">
                  <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.028em] text-[#F4F4F5] sm:text-[38px]">
                    Desktop ready. Completely portable.
                  </h2>
                  <p className="mt-3 max-w-[520px] text-[15px] leading-[1.65] text-[#A1A1AA]">
                    Run locally, bring your own bank files, and export your full
                    ledger whenever you choose.
                  </p>
                </Reveal>
                <Reveal delay={0.08} className="flex justify-center lg:col-span-5 lg:justify-end">
                  <div className="w-[260px] mix-blend-lighten sm:w-[300px]">
                    <img
                      src="/landing/portability-docs.jpg"
                      alt="Stacked frosted glass and obsidian statement sheets above a brushed metal folder"
                      loading="lazy"
                      decoding="async"
                      className="block h-auto w-full select-none object-contain"
                      style={{
                        filter: "brightness(0.86) contrast(1.16)",
                        maskImage:
                          "radial-gradient(ellipse 74% 72% at 50% 50%, #000 58%, transparent 100%)",
                        WebkitMaskImage:
                          "radial-gradient(ellipse 74% 72% at 50% 50%, #000 58%, transparent 100%)",
                      }}
                    />
                  </div>
                </Reveal>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {PORTABILITY_ITEMS.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <Reveal
                      key={item.title}
                      delay={i * 0.05}
                      className="group flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-white/[0.2] hover:bg-[#151519]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#E4E4E7] transition-all duration-200 group-hover:scale-110 group-hover:border-[#4ADE80]/35 group-hover:bg-[#4ADE80]/10 group-hover:text-[#4ADE80]">
                        <Icon className="text-[18px]" />
                      </div>
                      <h3 className="text-[15.5px] font-medium text-[#F4F4F5]">
                        {item.title}
                      </h3>
                      <p className="text-[13.5px] leading-[1.6] text-[#A1A1AA]">
                        {item.description}
                      </p>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Security & Privacy Section */}
          <section
            id="security"
            className="scroll-mt-20 border-y border-white/[0.06] bg-[#0D0D0F] px-5 py-24 sm:px-8 lg:py-28"
          >
            <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <Reveal className="flex flex-col items-start gap-5 lg:col-span-5">
                <div className="w-[148px] mix-blend-lighten sm:w-[172px]">
                  <img
                    src="/landing/security-vault.jpg"
                    alt="Minimalist matte obsidian and frosted glass security padlock"
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full select-none object-contain"
                    style={{
                      filter: "brightness(0.86) contrast(1.16)",
                      maskImage:
                        "radial-gradient(ellipse 76% 76% at 50% 50%, #000 58%, transparent 100%)",
                      WebkitMaskImage:
                        "radial-gradient(ellipse 76% 76% at 50% 50%, #000 58%, transparent 100%)",
                    }}
                  />
                </div>
                <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.028em] text-[#F4F4F5] sm:text-[38px]">
                  Your ledger stays yours.
                </h2>
                <p className="max-w-[460px] text-[15px] leading-[1.65] text-[#A1A1AA]">
                  Most free finance apps monetize your spending habits through
                  loan upsells, credit-card ads, or silent data sharing.
                  FinTrack is built the opposite way: private by architecture,
                  transparent in how your files are processed, and portable
                  whenever you want to leave.
                </p>
                <div className="pt-1">
                  <Link
                    href="/dashboard"
                    className="group inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#141417] px-5 text-[13.5px] font-medium text-[#F4F4F5] transition-colors hover:border-white/[0.2] hover:bg-[#1A1A1F]"
                  >
                    Open Workspace
                    <BiRightArrowAlt className="text-[16px] transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </Reveal>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                {SECURITY_PILLARS.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <Reveal
                      key={item.title}
                      delay={i * 0.05}
                      className="group flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-white/[0.2] hover:bg-[#151519]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141417] text-[#4ADE80] transition-transform duration-200 group-hover:scale-110">
                        <Icon className="text-[18px]" />
                      </div>
                      <h3 className="text-[16px] font-medium text-[#F4F4F5]">
                        {item.title}
                      </h3>
                      <p className="text-[13.5px] leading-[1.6] text-[#A1A1AA]">
                        {item.description}
                      </p>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section id="faq" className="scroll-mt-20 px-5 py-24 sm:px-8">
            <div className="mx-auto max-w-[760px]">
              <Reveal className="mb-10 text-center">
                <h2 className="text-[28px] font-medium tracking-[-0.025em] text-[#F4F4F5] sm:text-[36px]">
                  Frequently asked questions
                </h2>
              </Reveal>

              <div className="flex flex-col divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-[#111113]">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-white/[0.02]"
                      >
                        <span className="text-[15px] font-medium text-[#F4F4F5]">
                          {item.q}
                        </span>
                        <BiChevronDown
                          className={`shrink-0 text-[20px] text-[#A1A1AA] transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-[#F4F4F5]" : ""
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={prefersReduced ? { opacity: 1 } : { height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="px-6 pb-5 text-[14px] leading-[1.65] text-[#A1A1AA]">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 7. Final CTA */}
          <section className="px-5 pb-24 pt-6 sm:px-8">
            <Reveal className="relative isolate mx-auto max-w-[1120px] overflow-hidden rounded-3xl border border-white/[0.1] bg-[#111113] px-6 py-20 text-center sm:px-12 sm:py-24">
              {/* Atmospheric background dot field + soft emerald/slate bottom glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 opacity-[0.3]"
                style={{
                  backgroundImage:
                    "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                  maskImage:
                    "radial-gradient(ellipse 72% 72% at 50% 50%, #000 10%, transparent 100%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 72% 72% at 50% 50%, #000 10%, transparent 100%)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0"
                style={{
                  background:
                    "radial-gradient(ellipse 52% 60% at 50% 108%, rgba(74,222,128,0.13) 0%, rgba(96,138,196,0.06) 44%, transparent 74%)",
                }}
              />
              {/* Subtle top edge catchlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-24 top-0 z-10 h-px"
                style={{
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)",
                }}
              />

              {/* Left bespoke sculptural artwork — upper-left diagonal balance */}
              <motion.div
                aria-hidden="true"
                animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -left-8 -top-6 z-10 hidden w-[290px] -rotate-6 mix-blend-lighten lg:block xl:-left-4 xl:w-[330px]"
              >
                <img
                  src="/landing/cta-art-left.jpg"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full select-none object-contain"
                  style={{
                    filter: "brightness(0.84) contrast(1.16)",
                    maskImage:
                      "radial-gradient(ellipse 72% 70% at 50% 52%, #000 56%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 72% 70% at 50% 52%, #000 56%, transparent 100%)",
                  }}
                />
              </motion.div>

              {/* Right bespoke sculptural artwork — grounded bottom-right */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -right-4 z-10 hidden w-[320px] mix-blend-lighten lg:block xl:right-2 xl:w-[360px]"
              >
                <img
                  src="/landing/cta-art-right.jpg"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full select-none object-contain"
                  style={{
                    filter: "brightness(0.86) contrast(1.16)",
                    maskImage:
                      "radial-gradient(ellipse 76% 72% at 50% 58%, #000 60%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 76% 72% at 50% 58%, #000 60%, transparent 100%)",
                  }}
                />
              </div>

              {/* Center hero content */}
              <div className="relative z-20 mx-auto flex max-w-[500px] flex-col items-center">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.14] bg-[#16161A] shadow-[0_12px_32px_-12px_rgba(74,222,128,0.28)]">
                  <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                    <path
                      d="M4.5 16.5 L9.5 11.2 L13.2 14.6 L19.5 7.5"
                      stroke="#F4F4F5"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="19.5" cy="7.5" r="2" fill="#4ADE80" />
                  </svg>
                </div>

                <h2 className="text-[32px] font-medium tracking-[-0.03em] text-[#F4F4F5] sm:text-[42px]">
                  Quiet clarity for every rupee.
                </h2>
                <p className="mx-auto mt-4 max-w-[440px] text-[15px] leading-[1.65] text-[#A1A1AA]">
                  Launch FinTrack to reconcile your accounts, automate recurring
                  commitments, and understand your real monthly cashflow.
                </p>
                <div className="mt-8 flex justify-center">
                  <Link
                    href="/dashboard"
                    className="group inline-flex h-11 items-center gap-2 rounded-xl bg-[#F4F4F5] px-7 text-[14px] font-medium text-[#09090B] transition-all duration-150 hover:bg-white active:scale-[0.98]"
                  >
                    Open FinTrack
                    <BiRightArrowAlt className="text-[18px] transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        {/* Clean Footer */}
        <footer className="border-t border-white/[0.06] px-5 py-10 sm:px-8">
          <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2 text-[14px] font-medium text-[#F4F4F5]">
              FinTrack
              <span className="text-[12.5px] font-normal text-[#71717A]">
                · Personal finance, reconciled
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-[13px] text-[#A1A1AA]">
              <a href="#features" className="transition-colors hover:text-[#F4F4F5]">
                Features
              </a>
              <a href="#how-it-works" className="transition-colors hover:text-[#F4F4F5]">
                How it works
              </a>
              <a href="#security" className="transition-colors hover:text-[#F4F4F5]">
                Security
              </a>
              <Link href="/dashboard" className="transition-colors hover:text-[#F4F4F5]">
                Launch App
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
