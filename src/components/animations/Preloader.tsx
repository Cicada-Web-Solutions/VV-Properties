"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";

export function Preloader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const alreadyShown = sessionStorage.getItem("vv_intro_seen");
    if (alreadyShown) return;

    sessionStorage.setItem("vv_intro_seen", "1");
    const showTimer = setTimeout(() => {
      setVisible(true);
    }, 0);

    const hideTimer = setTimeout(() => {
      setVisible(false);
    }, 1050);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [pathname]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 0 }}
          exit={{
            y: "-100%",
            transition: { duration: 0.72, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#090D12] text-white"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-4"
          >
            <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-2.5 shadow-[0_0_50px_rgba(56,189,248,0.28)]">
              <Image
                src="/assets/logo.png"
                alt="V.V Properties"
                width={64}
                height={64}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <div className="text-center">
              <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#38BDF8]">
                Coimbatore · Tamil Nadu
              </p>
              <p className="mt-1 text-2xl font-medium tracking-[-0.03em] text-white">
                V.V <span className="font-semibold text-[#38BDF8]">Properties</span>
              </p>
            </div>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.75, ease: "easeInOut" }}
              className="h-[2px] w-32 origin-left rounded-full bg-gradient-to-r from-[#38BDF8] to-[#0284C7]"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
