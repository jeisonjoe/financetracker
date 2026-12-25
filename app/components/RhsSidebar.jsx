"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRhsSidebarStore } from "../store/RhsSidebarStore";
import { BiX } from "react-icons/bi";
import { DRAWER_PANEL, MODAL_BACKDROP } from "@/app/utils/motion";

export default function RhsSidebar() {
  const { isOpen, component: Component, close, props } = useRhsSidebarStore();
  const { title, onclose } = props;
  const ref = useRef();
  const mouseDownOnBackdropRef = useRef(false);

  const handleClose = () => {
    onclose && onclose();
    close();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={MODAL_BACKDROP.initial}
          animate={MODAL_BACKDROP.animate}
          exit={MODAL_BACKDROP.exit}
          className="fixed inset-0 z-40 w-full h-full bg-backdrop backdrop-blur-xs"
          onMouseDown={(e) => {
            mouseDownOnBackdropRef.current = e.target === e.currentTarget;
          }}
          onMouseUp={(e) => {
            if (mouseDownOnBackdropRef.current && e.target === e.currentTarget) {
              handleClose();
            }
            mouseDownOnBackdropRef.current = false;
          }}
        >
          <motion.aside
            ref={ref}
            initial={DRAWER_PANEL.initial}
            animate={DRAWER_PANEL.animate}
            exit={DRAWER_PANEL.exit}
            className="fixed z-50 right-0 top-0 h-screen w-full max-w-lg bg-surface p-6 sm:p-8 flex flex-col justify-between border-l border-line-subtle"
          >
            <div className="flex flex-col gap-5 grow overflow-y-auto scrollbar-minimal pr-1 pb-2">
              <div className="flex items-center justify-between text-ink-primary pb-3 border-b border-line-subtle">
                <span className="text-xl font-normal">{title || ""}</span>
                <button
                  type="button"
                  className="p-2 rounded-full bg-surface-elevated hover:bg-surface-hover text-ink-muted hover:text-ink-primary cursor-pointer transition-colors"
                  onClick={handleClose}
                  aria-label="Close panel"
                >
                  <BiX size={20} />
                </button>
              </div>

              {Component && <Component {...props} />}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
