"use client";

import Link from "next/link";
import { useRef } from "react";

// Tugma: sichqoncha tomon tortiladi, ustidan yorug'lik yugurib o'tadi,
// strelka siljiydi. Teginish bilan ishlaydigan qurilmalarda magnit o'chadi.
export default function Btn({
  href,
  children,
  variant = "solid",
  arrow = false,
  className = "",
  onClick,
  type,
  ...rest
}) {
  const ref = useRef(null);

  const base =
    "btn-shine group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full px-8 py-4 text-base font-medium select-none";

  const skin = {
    solid: "bg-ink text-[#FFFBF4] shadow-[0_10px_30px_rgba(17,18,13,0.22)]",
    light: "bg-[#FFFBF4] text-ink shadow-[0_10px_30px_rgba(0,0,0,0.25)]",
    ghost: "border border-line text-ink hover:border-muted",
    ghostLight: "border border-white/30 text-[#FFFBF4] hover:border-[#FFFBF4]",
    glass: "glass text-ink",
  }[variant];

  function move(e) {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    el.style.transform = `translate(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)`;
  }

  function leave() {
    if (ref.current) ref.current.style.transform = "";
  }

  const inner = (
    <>
      <span className="relative z-10">{children}</span>
      {arrow && (
        <span
          className="relative z-10 transition-transform duration-300 group-hover:translate-x-1.5"
          aria-hidden="true"
        >
          →
        </span>
      )}
    </>
  );

  const props = {
    ref,
    className: `${base} ${skin} ${className}`,
    onMouseMove: move,
    onMouseLeave: leave,
    style: { transition: "transform .3s cubic-bezier(.16,1,.3,1), box-shadow .3s" },
    ...rest,
  };

  if (href) {
    return (
      <Link href={href} {...props}>
        {inner}
      </Link>
    );
  }

  return (
    <button type={type || "button"} onClick={onClick} {...props}>
      {inner}
    </button>
  );
}
