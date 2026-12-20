// Dasturchi statistikasi. Hamma raqam lib/data.js dagi shablonlardan
// hisoblanadi — hech qayerda qo'lda yozilgan son yo'q. Bazaga o'tganda
// faqat getByDeveloper() manbasi almashadi, bu fayl o'zgarmaydi.

import { getByDeveloper, getByDeveloperKey } from "@/lib/data";
import { DEVELOPER_SHARE } from "@/lib/config";

const OYLAR = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];

export function monthName(iso) {
  const d = new Date(iso);
  return `${d.getDate()} ${OYLAR[d.getMonth()]} ${d.getFullYear()}`;
}

// stats — lib/store.js dan kelgan { slug: { views, sales } }.
// Hali ko'rilmagan shablon u yerda bo'lmaydi, demak noldan boshlanadi.
export function developerStats(name, stats = {}) {
  return statsFromList(getByDeveloper(name), stats);
}

// Dasturchining o'z paneli uchun — hisob kaliti bo'yicha
export function developerStatsByKey(key, stats = {}) {
  return statsFromList(getByDeveloperKey(key), stats);
}

export function statsFromList(list, stats = {}) {
  const items = list.map((t) => ({
    ...t,
    views: stats[t.slug]?.views || 0,
    sales: stats[t.slug]?.sales || 0,
  }));

  const sales = items.reduce((sum, t) => sum + t.sales, 0);
  const views = items.reduce((sum, t) => sum + t.views, 0);
  const revenue = items.reduce((sum, t) => sum + t.sales * t.price, 0);
  const payout = Math.round(revenue * DEVELOPER_SHARE);

  const sold = items.filter((t) => t.sales > 0);
  const idle = items.filter((t) => t.sales === 0);

  // Eng ko'p sotilgani
  const best = items.reduce(
    (top, t) => (top === null || t.sales > top.sales ? t : top),
    null,
  );

  // Ko'rgandan sotib olgangacha — necha foizi
  const conversion = views > 0 ? (sales / views) * 100 : 0;

  // Jadval uchun: sotuvi ko'pidan kamiga
  const rows = [...items].sort((a, b) => b.sales - a.sales || b.price - a.price);

  // Diagramma uchun eng baland ustun
  const peak = Math.max(1, ...items.map((t) => t.sales));

  return {
    items,
    rows,
    total: items.length,
    sales,
    views,
    revenue,
    payout,
    sold: sold.length,
    idle: idle.length,
    idleItems: idle,
    best,
    conversion,
    peak,
    avgPrice: items.length
      ? Math.round(items.reduce((s, t) => s + t.price, 0) / items.length)
      : 0,
  };
}
