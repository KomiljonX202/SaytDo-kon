"use client";

// Katalogning yo'nalish bo'yicha saralashi.
//
// Nega mijoz tomonida? Agar sahifa serverda ?kategoriya= ni o'qisa,
// Netlify uni oldindan tayyorlab qo'ya olmaydi va har bir mehmon
// serverni uyg'otishini kutadi (8 soniyagacha). Shu yerda saralasak,
// sahifa CDN dan darhol keladi.

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import Link from "next/link";
import CatalogControls from "./CatalogControls";
import { categories, categoryName } from "@/lib/data";

// Manzildagi ?kategoriya= ni o'qiydigan qism. Next.js buni oldindan
// tayyorlay olmaydi, shuning uchun u Suspense ichida turadi.
export default function CatalogBrowser({ templates }) {
  const params = useSearchParams();
  return <CatalogShell templates={templates} active={params.get("kategoriya") || null} />;
}

// Hoziroq chiziladigan qism — serverda ham ishlaydi, shuning uchun
// shablonlar HTML ichida bo'ladi va Google ularni ko'radi.
export function CatalogShell({ templates: everything, active = null }) {
  const { templates, total, counts } = useMemo(() => {
    const counts = {};
    everything.forEach((t) => {
      counts[t.category] = (counts[t.category] || 0) + 1;
    });
    return {
      templates: active ? everything.filter((t) => t.category === active) : everything,
      total: everything.length,
      counts,
    };
  }, [everything, active]);

  return (
    <div className="mx-auto max-w-[1180px] px-6 pt-32 pb-20 sm:px-12 sm:pt-40">
      <h1 className="mb-2 text-[38px] font-semibold tracking-[-0.8px]">Tayyor saytlar</h1>
      <p className="mb-10 text-base text-muted">
        {active ? `${categoryName(active)} · ${templates.length} ta` : `${total} ta shablon`} ·
        yo'nalish bo'yicha saralang
      </p>

      <div className="flex flex-wrap gap-10">
        <aside className="min-w-0 flex-[1_1_220px]">
          <div className="mb-3.5 text-[13px] font-medium text-muted">Yo'nalish</div>
          <div className="mb-9 flex flex-col gap-0.5">
            <Link
              href="/templates"
              scroll={false}
              className={`rounded-lg px-3 py-2.5 text-[15px] ${
                !active ? "bg-fill font-medium" : "text-slate hover:bg-wash"
              }`}
            >
              Hammasi <span className="text-muted">{total}</span>
            </Link>
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/templates?kategoriya=${category.slug}`}
                scroll={false}
                className={`rounded-lg px-3 py-2.5 text-[15px] ${
                  active === category.slug
                    ? "bg-accent-soft font-medium text-accent-dark"
                    : "text-slate hover:bg-wash"
                }`}
              >
                {category.name} <span className="text-muted">{counts[category.slug] || 0}</span>
              </Link>
            ))}
          </div>
        </aside>

        <div className="min-w-0 flex-[999_1_560px]">
          <CatalogControls templates={templates} />
        </div>
      </div>
    </div>
  );
}
