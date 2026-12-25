/**
 * Centralized Framer Motion presets and spring tokens.
 * Adjust animation feel across the entire application from this single file.
 */

export const MOTION_EASE = [0.22, 1, 0.36, 1];

export const MOTION_SPRINGS = {
  snappy: { type: "spring", stiffness: 420, damping: 32, mass: 0.8 },
  gentle: { type: "spring", stiffness: 280, damping: 28, mass: 0.9 },
  drawer: { type: "spring", stiffness: 360, damping: 34, mass: 0.85 },
};

export const PAGE_TRANSITION = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: MOTION_EASE },
  },
};

export const STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: MOTION_EASE },
  },
};

export const MODAL_BACKDROP = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: "easeIn" } },
};

export const MODAL_PANEL = {
  initial: { opacity: 0, y: 8, scale: 0.97 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: MOTION_SPRINGS.snappy,
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.97,
    transition: { duration: 0.14, ease: "easeIn" },
  },
};

export const DRAWER_PANEL = {
  initial: { x: "100%" },
  animate: { x: 0, transition: MOTION_SPRINGS.drawer },
  exit: { x: "100%", transition: { duration: 0.2, ease: "easeIn" } },
};
