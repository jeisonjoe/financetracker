"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BiX } from "react-icons/bi";
import { MODAL_BACKDROP, MODAL_PANEL } from "@/app/utils/motion";

/**
 * Reusable accessible modal shell with backdrop fade, scale-in transition,
 * and Escape-key dismissal matching the workspace dark surface design.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-md",
  children,
}) {
  const mouseDownOnBackdropRef = useRef(false);
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={MODAL_BACKDROP.initial}
          animate={MODAL_BACKDROP.animate}
          exit={MODAL_BACKDROP.exit}
          className="fixed z-50 inset-0 flex items-center justify-center bg-backdrop backdrop-blur-xs p-4"
          onMouseDown={(e) => {
            mouseDownOnBackdropRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (mouseDownOnBackdropRef.current && e.target === e.currentTarget) {
              onClose?.();
            }
            mouseDownOnBackdropRef.current = false;
          }}
        >
          <motion.div
            initial={MODAL_PANEL.initial}
            animate={MODAL_PANEL.animate}
            exit={MODAL_PANEL.exit}
            onClick={(e) => e.stopPropagation()}
            className={`flex flex-col gap-4 bg-surface p-6 rounded-2xl w-full ${maxWidth} border border-line`}
          >
            {(title || onClose) && (
              <div className="flex items-start justify-between gap-3">
                <div>
                  {title && (
                    <h3 className="text-lg font-normal text-ink-primary">{title}</h3>
                  )}
                  {subtitle && (
                    <p className="text-xs text-ink-subtle mt-0.5">{subtitle}</p>
                  )}
                </div>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="p-1.5 rounded-full bg-surface-elevated hover:bg-surface-hover text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
                  >
                    <BiX size={18} />
                  </button>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

