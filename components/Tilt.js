"use client";

import { useRef } from "react";

// Kartochka sichqoncha ortidan biroz egiladi — uch o'lchamli tuyg'u.
export default function Tilt({ children, max = 7, className = "" }) {
  const ref = useRef(null);

  function move(e) {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${(px * max).toFixed(2)}deg) rotateX(${(-py * max).toFixed(2)}deg) translateY(-6px)`;
  }

  function leave() {
    if (ref.current) ref.current.style.transform = "";
  }

  return (
    <div
      ref={ref}
      onMouseMove={move}
      onMouseLeave={leave}
      className={className}
      style={{ transition: "transform .5s cubic-bezier(.16,1,.3,1)", transformStyle: "preserve-3d" }}
    >
      {children}
    </div>
  );
}
