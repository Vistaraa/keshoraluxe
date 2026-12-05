"use client";

import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";

/** Root Framer Motion provider splitting DOM animation features & honoring reduced-motion preferences. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.48 }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
