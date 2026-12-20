"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { categoryName } from "@/lib/data";

// Yopishqoq galereya: sarlavha va hisoblagich ekranda qotib turadi,
// skroll qilganingizda shablonlar birin-ketin almashadi.
export default function Showcase({ items }) {
  const wrapRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let ticking = false;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const passed = Math.min(Math.max(-rect.top, 0), total);
      const p = total > 0 ? passed / total : 0;
      setProgress(p);
      setIndex(Math.min(items.length - 1, Math.floor(p * items.length * 0.999)));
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
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items.length]);

  const active = items[index];

  return (
    <section ref={wrapRef} style={{ height: `${items.length * 100}vh` }} className="relative">
      <div className="sticky top-0 h-screen overflow-clip bg-ink text-[#FFFBF4]">
        <div
          className="absolute inset-0 opacity-70 transition-opacity duration-700"
          style={{
            background: `radial-gradient(1100px 620px at ${20 + progress * 60}% ${30 + progress * 30}%, rgba(86,84,73,0.55), transparent 70%)`,
          }}
        />

        <div className="relative mx-auto flex h-full max-w-[1180px] flex-col px-6 py-10 sm:px-12">
          <div className="flex items-center gap-6 border-b border-white/15 pb-5">
            <span className="text-[12px] tracking-[3px] text-mist uppercase">Katalogdan</span>
            <div className="ml-auto flex gap-2">
              {items.map((item, i) => (
                <span
                  key={item.slug}
                  className={`h-[3px] rounded-full transition-all duration-500 ${
                    i === index ? "w-10 bg-[#FFFBF4]" : "w-4 bg-white/25"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative flex-1">
            {items.map((item, i) => (
              <div
                key={item.slug}
                className="absolute inset-0 flex items-center justify-center transition-[opacity,transform] duration-[700ms] ease-out"
                style={{
                  opacity: i === index ? 1 : 0,
                  transform: i === index ? "none" : `scale(${i < index ? 1.06 : 0.94})`,
                  pointerEvents: i === index ? "auto" : "none",
                }}
              >
                <img
                  src={item.wide}
                  alt={`${item.title} shabloni`}
                  className="max-h-full w-auto max-w-full rounded-xl border border-white/15 object-contain shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
                />
              </div>
            ))}
          </div>

          <div className="relative pt-6">
            <div className="mb-2 flex items-baseline gap-3">
              <span className="text-[12px] tracking-[3px] text-mist uppercase">Shablon</span>
              <span className="font-serif text-2xl text-mist tabular-nums">
                {String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
              </span>
            </div>
            <h3 className="mb-1 text-[38px] leading-none font-semibold tracking-[-1.2px] sm:text-[52px]">
              {active.title}
            </h3>
            <p className="mb-5 text-[15px] text-mist">
              {categoryName(active.category)} · {formatPrice(active.price)}
            </p>
            <Link
              href={`/templates/${active.slug}`}
              className="inline-flex items-center gap-3 rounded-full border border-white/30 px-6 py-3 text-[15px] font-medium transition-colors hover:border-[#FFFBF4] hover:bg-[#FFFBF4] hover:text-ink"
            >
              Shablonni ochish
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
