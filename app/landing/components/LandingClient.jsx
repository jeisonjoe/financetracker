"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, MotionConfig, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  BiChevronDown,
  BiCommand,
  BiGitBranch,
  BiLockAlt,
  BiReceipt,
  BiRightArrowAlt,
  BiShield,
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
  MultiAccountMotifSvg,
  StepIconSvg,
  UpiReconcileSvg,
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
    q: "Can I use FinTrack as a desktop app?",
    a: "Yes. FinTrack ships as both a responsive Next.js web application and a packaged Electron desktop app for Windows, plus JSON backup and export tools.",
  },
];

export default function LandingClient() {
  const [openFaq, setOpenFaq] = useState(0);
  const prefersReduced = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen w-full bg-[#0A0A0B] text-[#F4F4F5]">
        {/* 1. Minimal Sticky Navbar */}
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0A0A0B]/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-8">
            <Link
              href="/landing"
              className="flex items-center gap-2.5 text-[15px] font-medium tracking-[-0.015em] text-[#F4F4F5]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.12] bg-[#141417]">
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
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
                  className="text-[13.5px] text-[#A1A1AA] transition-colors duration-150 hover:text-[#F4F4F5]"
                >
                  {link.label}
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
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F4F4F5] px-4 text-[13px] font-medium text-[#09090B] transition-colors duration-150 hover:bg-white"
              >
                Launch App
                <BiRightArrowAlt className="text-[16px]" />
              </Link>
            </div>
          </div>
        </header>

        <main className="relative">
          {/* 2. Hero Section */}
          <section className="relative isolate px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:pb-28">
            <AmbientHeroBackdrop />

            <div className="relative z-10 mx-auto flex max-w-[820px] flex-col items-center text-center">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.03] px-3.5 py-1 text-[12px] text-[#D4D4D8]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                Personal Finance, Reconciled
              </motion.div>

              <motion.h1
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="text-[38px] font-medium leading-[1.08] tracking-[-0.035em] text-[#F4F4F5] sm:text-[56px] lg:text-[64px]"
              >
                See where your money actually goes.
              </motion.h1>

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
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F4F4F5] px-6 text-[14px] font-medium text-[#09090B] transition-colors duration-150 hover:bg-white"
                >
                  Open FinTrack
                  <BiRightArrowAlt className="text-[18px]" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.1] bg-[#111113] px-6 text-[14px] font-medium text-[#F4F4F5] transition-colors duration-150 hover:border-white/[0.18] hover:bg-[#17171B]"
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
                  <Reveal key={pillar.title} delay={i * 0.05} className="flex flex-col gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111113] text-[#D4D4D8]">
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
                <div className="flex items-end justify-end pt-2">
                  <MultiAccountMotifSvg className="max-w-[380px]" />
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
                  <div className="mt-2 rounded-2xl border border-white/[0.08] bg-[#111113] p-4">
                    <UpiReconcileSvg />
                  </div>
                </Reveal>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                  {REAL_WORLD_CARDS.map((card, i) => {
                    const Icon = card.icon;
                    return (
                      <Reveal
                        key={card.title}
                        delay={i * 0.05}
                        className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111113] p-6 transition-colors duration-200 hover:border-white/[0.15]"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#E4E4E7]">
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

          {/* Security Band */}
          <section
            id="security"
            className="scroll-mt-20 border-y border-white/[0.06] bg-[#0D0D0F] px-5 py-16 sm:px-8"
          >
            <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#141417] text-[#4ADE80]">
                  <BiShield className="text-[22px]" />
                </div>
                <div>
                  <h2 className="text-[20px] font-medium tracking-[-0.015em] text-[#F4F4F5]">
                    Your ledger stays yours.
                  </h2>
                  <p className="mt-1.5 max-w-[560px] text-[14.5px] leading-[1.6] text-[#A1A1AA]">
                    Password-protected PDFs are parsed locally with your session,
                    full JSON backups can be exported anytime, and no third-party
                    bank login aggregators are ever required.
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#141417] px-5 text-[13.5px] font-medium text-[#F4F4F5] transition-colors hover:border-white/[0.2] hover:bg-[#1A1A1F]"
              >
                Open Workspace
                <BiRightArrowAlt className="text-[16px]" />
              </Link>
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
            <Reveal className="mx-auto max-w-[1000px] rounded-3xl border border-white/[0.09] bg-[#111113] px-6 py-16 text-center sm:px-12 sm:py-20">
              <h2 className="text-[30px] font-medium tracking-[-0.03em] text-[#F4F4F5] sm:text-[42px]">
                Quiet clarity for every rupee.
              </h2>
              <p className="mx-auto mt-4 max-w-[480px] text-[15px] leading-[1.65] text-[#A1A1AA]">
                Launch FinTrack to reconcile your accounts, automate recurring
                commitments, and understand your real monthly cashflow.
              </p>
              <div className="mt-8 flex justify-center">
                <Link
                  href="/dashboard"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F4F4F5] px-7 text-[14px] font-medium text-[#09090B] transition-colors duration-150 hover:bg-white"
                >
                  Open FinTrack
                  <BiRightArrowAlt className="text-[18px]" />
                </Link>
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
