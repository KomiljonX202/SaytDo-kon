import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CatalogControls from "@/components/CatalogControls";
import { categories, categoryName } from "@/lib/data";
import { allTemplates } from "@/lib/catalog";

import { SITE_NAME } from "@/lib/config";

export const metadata = {
  title: `Katalog — ${SITE_NAME}`,
};

export const dynamic = "force-dynamic";

export default async function Catalog({ searchParams }) {
  const params = await searchParams;
  const active = params?.kategoriya || null;
  const everything = await allTemplates();
  const templates = active ? everything.filter((t) => t.category === active) : everything;
  const total = everything.length;

  // Har bir yo'nalishda nechta shablon borligi
  const counts = {};
  everything.forEach((t) => {
    counts[t.category] = (counts[t.category] || 0) + 1;
  });

  return (
    <>
      <Header />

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
                  className={`rounded-lg px-3 py-2.5 text-[15px] ${
                    active === category.slug
                      ? "bg-accent-soft font-medium text-accent-dark"
                      : "text-slate hover:bg-wash"
                  }`}
                >
                  {category.name}{" "}
                  <span className="text-muted">{counts[category.slug] || 0}</span>
                </Link>
              ))}
            </div>
          </aside>

          <div className="min-w-0 flex-[999_1_560px]">
            <CatalogControls templates={templates} />
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
