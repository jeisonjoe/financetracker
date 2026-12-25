"use client";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import { useAuth } from "../contexts/AuthContext";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import LoadingAnim from "../components/LoadingAnim";
import { PAGE_TRANSITION } from "../utils/motion";

export default function DashboardLayout({ children }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/");
    }
  }, [user, isLoading, router]);

  if (!user || isLoading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-app-bg">
        <LoadingAnim />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex w-full min-h-screen lg:h-screen lg:overflow-hidden bg-app-bg">
        <Sidebar
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />
        <div className="grow flex flex-col min-w-0 bg-surface overflow-hidden">
          <Header onOpenMobileNav={() => setMobileNavOpen(true)} />
          <motion.div
            key={pathname}
            initial={PAGE_TRANSITION.initial}
            animate={PAGE_TRANSITION.animate}
            className="grow flex flex-col min-h-0 lg:overflow-y-auto scrollbar-minimal px-5 sm:px-7 lg:px-8 py-5 sm:py-6"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </MotionConfig>
  );
}
