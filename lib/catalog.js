// Katalogning yagona manbasi.
//
// Ikki joydan shablon keladi:
//
//   1. lib/data.js — kodda yozilgan 13 ta sayt (skrinshotlari public/shots da)
//   2. lib/store.js — dasturchilar yuborgan va siz tasdiqlagan saytlar
//
// Sahifalar faqat shu faylga murojaat qiladi, shuning uchun qaysi shablon
// qayerdan kelgani ularga farqi yo'q.

import { getTemplates as builtIn, categories } from "@/lib/data";
import { listStoredTemplates, getOverrides } from "@/lib/store";
import { shotUrls } from "@/lib/shoturl";

// Bazadagi qatorni katalog kutadigan ko'rinishga keltiramiz
function shape(row) {
  // Saqlangan manzillarni ISHLATMAYMIZ — havoladan qaytadan hisoblaymiz.
  // Shu sabab eski, noto'g'ri skrinshotlar o'z-o'zidan tuzaladi.
  const shots = shotUrls(row.url) || {};
  const gallery = [
    ["Bosh sahifa", shots.wide],
    ["Ichki qism", shots.s1],
    ["Telefonda", shots.mobile],
  ].filter(([, src]) => Boolean(src));

  return {
    slug: row.slug,
    code: row.code || "",
    title: row.title,
    // Shablon sahifasi kutadigan maydonlar. Dasturchi faqat qisqa izoh
    // yozadi, qolgani shundan to'ldiriladi.
    tagline: row.note || "Tayyor sayt",
    description: row.note || "Ishlab turgan tayyor sayt. Havolani bosib o'zingiz ko'rib chiqing.",
    features: Array.isArray(row.features) ? row.features : [],
    demoUrl: row.url,
    note: row.note || "",
    category: row.category,
    price: Number(row.price) || 0,
    url: row.url,
    developer: {
      key: row.dev_key || "",
      name: row.developer_name || "Dasturchi",
      initials: (row.developer_name || "D").trim().charAt(0).toUpperCase(),
      count: 0, // allTemplates() ichida to'g'ri songa almashtiriladi
    },
    listedAt: row.created_at,
    card: shots.card || shots.wide || null,
    wide: shots.wide || null,
    gallery: gallery.map(([label, src]) => ({ label, src })),
    fromStore: true,
  };
}

// Kodda yozilgan saytlarning HOZIRGI holati (26.12.2026).
// Sayt yangi qurilganda, ombor hali o'qilmasdan oldin ham o'chirilganlar
// qaytib chiqmasin va narxlar to'g'ri tursin. Paneldagi o'zgarish bundan ustun.
const BASE = {
  obyekt: { price: 1000000 },
  komilov: { price: 2000000 },
  horlogerie: { price: 3200000 },
  inomarka: { price: 200000 },
  "my-park": { price: 700000 },
  portfolio: { price: 700000 },
  viberr: { deleted: true },
  devmaster: { deleted: true },
  prolink: { deleted: true },
  voxiq: { deleted: true },
  theme: { deleted: true },
  flow: { deleted: true },
  quran: { deleted: true },
};

// Panelda kiritilgan o'zgarishlarni shablon ustiga qo'yamiz
function applyOverride(t, patch) {
  if (!patch) return t;
  const out = { ...t };
  if (patch.title) out.title = patch.title;
  if (patch.category) out.category = patch.category;
  if (patch.price != null) out.price = Number(patch.price);
  if (patch.note != null) {
    out.note = patch.note;
    out.tagline = patch.note || out.tagline;
    out.description = patch.note || out.description;
  }
  out.hidden = Boolean(patch.hidden ?? t.hidden);
  out.deleted = Boolean(patch.deleted ?? t.deleted);
  return out;
}

// includeDeleted faqat admin paneli uchun — u o'chirilganlarni ham
// ko'rsatishi va tiklay olishi kerak. Boshqa hamma joyda o'chirilgan
// shablon butunlay yo'q: katalogda ham, bosh sahifada ham, sitemap'da
// ham, dasturchi panelida ham.
export async function allTemplates(
  categorySlug,
  { includeHidden = false, includeDeleted = false } = {},
) {
  const [stored, overrides] = await Promise.all([listStoredTemplates(), getOverrides()]);
  const approved = stored.filter((t) => t.status === "ok").map(shape);
  const list = [...approved, ...builtIn().map((t) => applyOverride(t, BASE[t.slug]))]
    .map((t) => applyOverride(t, overrides[t.slug]))
    .filter((t) => (includeDeleted || !t.deleted) && (includeHidden || !t.hidden));

  // Har bir dasturchining katalogdagi shablonlari sonini aniqlaymiz
  const counts = {};
  list.forEach((t) => {
    const key = t.developer.key;
    if (key) counts[key] = (counts[key] || 0) + 1;
  });
  list.forEach((t) => {
    if (t.fromStore && t.developer.key) {
      t.developer.count = counts[t.developer.key] || 1;
    }
  });

  if (!categorySlug) return list;
  return list.filter((t) => t.category === categorySlug);
}

export async function findTemplate(slug) {
  const list = await allTemplates();
  return list.find((t) => t.slug === slug) || null;
}

export async function countInCategory(slug) {
  const list = await allTemplates();
  return list.filter((t) => t.category === slug).length;
}

// Dasturchining o'z shablonlari — tasdiqlanmaganlari ham ko'rinadi
export async function templatesOfDeveloper(devKey) {
  if (!devKey) return [];
  const stored = await listStoredTemplates();
  return stored.filter((t) => t.dev_key === devKey);
}

export { categories };
