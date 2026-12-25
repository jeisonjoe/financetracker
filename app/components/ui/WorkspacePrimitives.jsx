"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { GoArrowUpRight } from "react-icons/go";
import DotMatrixSparkline from "@/app/components/charts/DotMatrixSparkline";
import { MOTION_SPRINGS, STAGGER_ITEM } from "@/app/utils/motion";

/**
 * Standardized page intro header matching the Kiln-inspired design system.
 */
export function PageHeader({ title, subtitle, badges, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5 min-w-0">
        <h1 className="text-2xl font-semibold text-ink-primary leading-tight truncate">
          {title}
        </h1>
        {(subtitle || badges) && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
            {subtitle && <span>{subtitle}</span>}
            {badges}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

/**
 * Reusable KPI card with icon badge, large tabular value, optional delta/meta,
 * optional dot-matrix sparkline, and optional link target.
 */
export function KpiCard({
  label,
  value,
  meta,
  icon: Icon,
  tone = "neutral",
  sparkValues,
  href,
  valueClassName = "",
  stagger = true,
}) {
  const iconToneCls =
    tone === "green"
      ? "bg-green-10 text-green-100"
      : tone === "red"
      ? "bg-red-10 text-red-100"
      : tone === "amber"
      ? "bg-amber-10 text-amber-100"
      : tone === "info"
      ? "bg-info-10 text-info-100"
      : "bg-tint text-ink-secondary";

  const inner = (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconToneCls}`}
            >
              <Icon size={15} />
            </span>
          )}
          <span className="text-xs font-medium text-ink-secondary truncate">
            {label}
          </span>
        </div>
        {href && (
          <GoArrowUpRight
            size={14}
            className="text-ink-faint group-hover:text-ink-primary transition-colors shrink-0"
          />
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span
            className={`text-2xl font-semibold text-ink-primary tabular-nums truncate ${valueClassName}`}
          >
            {value}
          </span>
          {meta && (
            <span className="text-[11px] text-ink-subtle tabular-nums truncate">
              {meta}
            </span>
          )}
        </div>
        {Array.isArray(sparkValues) && sparkValues.length > 0 && (
          <DotMatrixSparkline
            values={sparkValues}
            tone={tone === "amber" || tone === "info" ? "neutral" : tone}
          />
        )}
      </div>
    </>
  );

  const cardClass =
    "group ui-card hover:border-line p-4 flex flex-col justify-between gap-3 h-full transition-colors";

  const content = href ? (
    <Link href={href} className={cardClass}>
      {inner}
    </Link>
  ) : (
    <div className={cardClass}>{inner}</div>
  );

  if (!stagger) return content;

  return (
    <motion.div variants={STAGGER_ITEM} whileHover={{ y: -2 }}>
      {content}
    </motion.div>
  );
}

/**
 * Reusable Framer Motion segmented tab control with shared layoutId indicator.
 */
export function SegmentedTabs({
  tabs = [],
  value,
  onChange,
  layoutId = "segmented-tabs",
  size = "md",
  activeStyle = "elevated", // "elevated" | "solid"
}) {
  const pad = size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs";
  const isSolid = activeStyle === "solid";

  return (
    <div className="inline-flex flex-wrap items-center bg-surface border border-line-subtle p-0.5 rounded-xl gap-0.5">
      {tabs.map((tab) => {
        const active = value === tab.key;
        const Icon = tab.icon;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`relative ${pad} rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
              active
                ? isSolid
                  ? "text-cta-ink font-medium"
                  : "text-ink-primary font-medium"
                : "text-ink-subtle hover:text-ink-primary"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={MOTION_SPRINGS.snappy}
                className={`absolute inset-0 rounded-lg ${
                  isSolid
                    ? "bg-cta"
                    : "bg-surface-elevated border border-line-subtle"
                }`}
              />
            )}
            {Icon && <Icon size={14} className="relative z-10 shrink-0" />}
            <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span
                className={`relative z-10 px-1.5 py-0.5 rounded-full text-[10px] leading-none tabular-nums ${
                  active && isSolid
                    ? "bg-cta-badge text-cta-badge-ink"
                    : tab.badgeTone === "red"
                    ? "bg-red-10 text-red-100"
                    : "bg-tint text-ink-muted"
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Clean tokenized card container with optional header row.
 */
export function SurfaceCard({
  title,
  subtitle,
  actions,
  className = "",
  children,
}) {
  return (
    <section className={`ui-card p-5 flex flex-col gap-4 ${className}`}>
      {(title || subtitle || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-semibold text-ink-primary truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-ink-subtle mt-0.5">{subtitle}</p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">{actions}</div>
          )}
        </div>
      )}
      {children}
    </section>
  );
}
