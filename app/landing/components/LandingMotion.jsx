"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function Reveal({ children, delay = 0, className = "", y = 18 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.55, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroProductFrame({ src, alt }) {
  const frameRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "center center"],
  });

  const rotateX = useTransform(scrollYProgress, [0, 1], [prefersReduced ? 0 : 9, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [prefersReduced ? 1 : 0.96, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [prefersReduced ? 0 : 28, 0]);

  return (
    <div
      ref={frameRef}
      className="relative mx-auto w-full max-w-[1160px]"
      style={{ perspective: "1400px" }}
    >
      <motion.div
        style={{
          rotateX,
          scale,
          y,
          transformOrigin: "center top",
        }}
        className="rounded-2xl border border-white/[0.09] bg-[#111113]/90 p-1.5 sm:p-2 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)]"
      >
        <div className="overflow-hidden rounded-[13px] border border-white/[0.06] bg-[#0A0A0B]">
          {/* Subtle browser chrome */}
          <div className="flex h-9 items-center justify-between border-b border-white/[0.06] bg-[#111113] px-3.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] px-3 py-0.5 text-[11px] text-[#A1A1AA] tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]/80" />
              fintrack.local/dashboard
            </div>
            <div className="w-10" />
          </div>

          <img
            src={src}
            alt={alt}
            width={1440}
            height={900}
            loading="eager"
            className="block h-auto w-full select-none object-cover object-top"
          />
        </div>
      </motion.div>
    </div>
  );
}

export function WindowFrame({ src, alt, label, className = "" }) {
  return (
    <div
      className={`group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111113] p-1.5 transition-colors duration-200 hover:border-white/[0.14] ${className}`}
    >
      <div className="overflow-hidden rounded-[11px] border border-white/[0.05] bg-[#0A0A0B]">
        {label ? (
          <div className="flex h-8 items-center justify-between border-b border-white/[0.06] bg-[#111113] px-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-white/[0.1]" />
              <span className="h-2 w-2 rounded-full bg-white/[0.1]" />
              <span className="h-2 w-2 rounded-full bg-white/[0.1]" />
            </div>
            <span className="text-[11px] text-[#A1A1AA]">{label}</span>
            <span className="w-8" />
          </div>
        ) : null}
        <img
          src={src}
          alt={alt}
          width={1440}
          height={900}
          loading="lazy"
          className="block h-auto w-full select-none object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.01]"
        />
      </div>
    </div>
  );
}

export function AmbientHeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] overflow-hidden"
    >
      {/* Restrained hairline grid */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse 75% 65% at 50% 25%, #000 30%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 65% at 50% 25%, #000 30%, transparent 100%)",
        }}
      />
      {/* Very soft matte neutral-slate radial lift */}
      <div
        className="absolute left-1/2 top-[-140px] h-[540px] w-[900px] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,255,255,0.055) 0%, rgba(125,148,180,0.025) 45%, transparent 72%)",
        }}
      />
    </div>
  );
}
