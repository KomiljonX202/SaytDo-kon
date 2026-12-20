"use client";

import { useEffect, useRef } from "react";

// Blokni skroll tezligidan sekinroq siljitadi.
// speed: 0.1 sekin, 0.3 kuchli.
export default function Parallax({ children, speed = 0.12, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ticking = false;
    const base = el.getBoundingClientRect().top + window.scrollY;

    const update = () => {
      const offset = (window.scrollY - base) * speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [speed]);

  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}
