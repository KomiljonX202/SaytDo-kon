"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import TemplateCard from "./TemplateCard";
import { categoryName } from "@/lib/data";

const SORTS = [
  { k: "new", t: "Yangilari" },
  { k: "cheap", t: "Arzondan" },
  { k: "rich", t: "Qimmatdan" },
];

export default function CatalogControls({ templates }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("new");

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = templates;
    if (needle) {
      out = out.filter((t) =>
        [t.title, t.tagline, categoryName(t.category), t.description]
          .join(" ")
          .toLowerCase()
          .includes(needle),
      );
    }
    if (sort === "cheap") out = [...out].sort((a, b) => a.price - b.price);
    if (sort === "rich") out = [...out].sort((a, b) => b.price - a.price);
    return out;
  }, [templates, q, sort]);

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-[999_1_260px]">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Shablon qidirish — nom yoki yo'nalish"
            aria-label="Shablon qidirish"
            className="w-full rounded-full border border-line bg-white py-3.5 pr-4 pl-12 text-[15px] outline-none transition-colors focus:border-muted"
          />
          <span
            className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          >
            ⌕
          </span>
        </div>
        <div className="flex gap-1.5">
          {SORTS.map((s) => (
            <button
              key={s.k}
              type="button"
              onClick={() => setSort(s.k)}
              className={`rounded-full px-4 py-2.5 text-[14px] transition-colors ${
                sort === s.k
                  ? "bg-ink text-[#FFFBF4]"
                  : "border border-line text-slate hover:border-muted"
              }`}
            >
              {s.t}
            </button>
          ))}
        </div>
      </div>

      {list.length > 0 ? (
        <>
          <div className="mb-5 text-[14px] text-muted">
            {list.length} ta shablon
            {q.trim() ? ` — "${q.trim()}" bo'yicha` : ""}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((t) => (
              <TemplateCard key={t.slug} template={t} compact />
            ))}
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="mb-1.5 text-base font-medium">Hech narsa topilmadi</p>
          <p className="mb-5 text-[15px] text-muted">
            Boshqa so'z bilan qidirib ko'ring yoki butun katalogni oching.
          </p>
          <button
            type="button"
            onClick={() => setQ("")}
            className="rounded-full bg-ink px-6 py-3 text-[15px] font-medium text-[#FFFBF4]"
          >
            Qidiruvni tozalash
          </button>
        </div>
      )}

      <div className="mt-12 rounded-xl border border-dashed border-line p-8 text-center">
        <p className="mb-1.5 text-base font-medium">O'z websiteingiz bormi?</p>
        <p className="mb-5 text-[15px] text-muted">
          Netlify havolasini yuboring — skrinshotlarni tizim o'zi oladi.
        </p>
        <Link
          href="/dasturchi"
          className="inline-block rounded-full bg-ink px-6 py-3 text-[15px] font-medium text-[#FFFBF4]"
        >
          Website joylash
        </Link>
      </div>
    </div>
  );
}
