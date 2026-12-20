"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Shot from "./Shot";
import { categoryName } from "@/lib/data";
import { formatPrice } from "@/lib/format";

// Sayt qotib turadi, siz pastga aylantirasiz — shablonlar esa
// chapdan o'ngga qarab surilib o'tadi.
export default function HScroll({ items }) {
  const wrapRef = useRef(null);
  const trackRef = useRef(null);
  const [p, setP] = useState(0);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!wrap || !track) return;

    let ticking = false;
    const measure = () => Math.max(0, track.scrollWidth - window.innerWidth + 48);

    const update = () => {
      const rect = wrap.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const passed = Math.min(Math.max(-rect.top, 0), total);
      const prog = total > 0 ? passed / total : 0;
      setP(prog);
      setShift(prog * measure());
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

  return (
    <section
      ref={wrapRef}
      style={{ height: `${Math.round(Math.max(220, items.length * 44))}vh` }}
      className="relative bg-wash"
    >
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="mx-auto mb-8 flex w-full max-w-[1180px] flex-wrap items-end gap-4 px-6 sm:px-12">
          <div className="grow">
            <h2 className="text-[28px] font-semibold tracking-[-0.8px] sm:text-[36px] sm:tracking-[-1px]">
              Butun katalog
            </h2>
            <p className="mt-1 text-[15px] text-muted">
              Pastga aylantiring — shablonlar yon tomonga suriladi
            </p>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <span className="text-[13px] text-muted tabular-nums">
              {Math.min(items.length, Math.round(p * (items.length - 1)) + 1)} / {items.length}
            </span>
            <div className="h-[3px] w-28 overflow-hidden rounded-full bg-line">
              <div
                className="h-full origin-left bg-ink"
                style={{ transform: `scaleX(${p})`, transition: "transform .1s linear" }}
              />
            </div>
          </div>
        </div>

        <div
          ref={trackRef}
          className="flex gap-6 pl-6 will-change-transform sm:pl-12"
          style={{ transform: `translate3d(${-shift}px,0,0)` }}
        >
          {items.map((t) => (
            <Link
              key={t.slug}
              href={`/templates/${t.slug}`}
              className="group block w-[260px] shrink-0 overflow-clip rounded-xl border border-line bg-white transition-shadow duration-300 hover:shadow-[0_14px_38px_rgba(17,18,13,0.14)] sm:w-[330px]"
            >
              <div className="overflow-clip border-b border-line">
                <Shot
                  src={t.card}
                  label={`${t.title} shabloni`}
                  className="transition-transform duration-[600ms] ease-out group-hover:scale-[1.06]"
                />
              </div>
              <div className="p-5">
                <div className="mb-1.5 text-xs text-muted">{categoryName(t.category)}</div>
                <div className="mb-4 text-lg font-medium">{t.title}</div>
                <div className="flex items-center">
                  <span className="text-[17px] font-semibold text-accent">
                    {formatPrice(t.price)}
                  </span>
                  <span className="ml-auto text-[13px] text-muted transition-transform group-hover:translate-x-1">
                    Ochish →
                  </span>
                </div>
              </div>
            </Link>
          ))}
          <div className="w-12 shrink-0" />
        </div>
      </div>
    </section>
  );
}
