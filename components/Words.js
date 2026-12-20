"use client";

import { Fragment, useEffect, useRef } from "react";

// Matnni so'zma-so'z ochadi: har bir so'z pastdan ko'tarilib chiqadi.
export default function Words({ text, className = "", delay = 0, step = 70, as: Tag = "h1" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) el.classList.add("is-in");
    else requestAnimationFrame(() => el.classList.add("is-in"));
  }, []);

  const words = text.split(" ");

  return (
    <Tag ref={ref} className={`words ${className}`}>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="word-mask">
            <span className="word" style={{ transitionDelay: `${delay + i * step}ms` }}>
              {word}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
