"use client";

import { useEffect, useState } from "react";
import { SITE_NAME_A, SITE_NAME_B } from "@/lib/config";

// Sahifa ochilganda qulf ko'tarilgandek: qora parda tepadan pastga ketadi
// va sayt ostidan ochiladi.
export default function Intro() {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setGone(true);
      return;
    }
    document.documentElement.classList.add("intro-lock");
    const t = setTimeout(() => {
      setGone(true);
      document.documentElement.classList.remove("intro-lock");
    }, 1750);
    return () => {
      clearTimeout(t);
      document.documentElement.classList.remove("intro-lock");
    };
  }, []);

  if (gone) return null;

  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-mark">
        <div className="text-[34px] font-semibold tracking-[-1px] text-[#FFFBF4] sm:text-[46px]">
          {SITE_NAME_A}
          <span className="text-mist">{SITE_NAME_B}</span>
        </div>
        <div className="intro-line mt-5 h-px bg-[#FFFBF4]/40" />
        <div className="mt-4 text-center text-[11px] tracking-[4px] text-mist uppercase">
          Tayyor saytlar bozori
        </div>
      </div>
    </div>
  );
}
