"use client";

import { useEffect, useRef, useState } from "react";

// Raqam aylanib chiqadi: har bir xona pastdan yuqoriga dumalaydi,
// xonalar ketma-ket, biroz kechikish bilan. Ko'rinishga kirganda
// bir marta ishlaydi.
export default function RollNumber({ to, className = "" }) {
  const ref = useRef(null);
  const [run, setRun] = useState(false);

  const digits = String(Math.max(0, Math.round(to || 0))).split("");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRun(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(el);
          setRun(true);
        });
      },
      { threshold: 0.4 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={ref}
      className={`inline-flex tabular-nums ${className}`}
      // Ekran o'quvchilar uchun oddiy raqam
      aria-label={String(to)}
      role="text"
    >
      {digits.map((d, i) => (
        <span
          key={`${i}-${d}`}
          aria-hidden="true"
          className="relative inline-block overflow-hidden"
          style={{ height: "1em", lineHeight: "1em", width: "0.62em" }}
        >
          <span
            className="absolute inset-x-0 top-0 flex flex-col items-center"
            style={{
              transform: run
                ? `translateY(-${Number(d)}em)`
                : // Boshlanishida biroz pastdan: bir to'liq aylanish qo'shamiz
                  "translateY(1em)",
              transition: "transform 1400ms cubic-bezier(0.16, 1, 0.3, 1)",
              transitionDelay: `${i * 110}ms`,
            }}
          >
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <span key={n} style={{ height: "1em", lineHeight: "1em" }}>
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
