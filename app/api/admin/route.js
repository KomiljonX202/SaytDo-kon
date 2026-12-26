import {
  listOrders,
  setOrderStatus,
  removeOrders,
  getStats,
  listDevelopers,
  setDeveloperPassword,
  setDeveloperKey,
  removeDeveloper,
  listStoredTemplates,
  storageKind,
  storagePersists,
  setTemplateStatus,
  removeTemplate,
  reassignTemplates,
  getDeveloper,
  setOverride,
  clearOverride,
  bumpSale,
  importTemplate,
  addDeveloper,
} from "@/lib/store";
import { hashPassword, tempPassword, authReady } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { secret } from "@/lib/secrets";
import { getTemplates, categories } from "@/lib/data";
import { allTemplates, findTemplate } from "@/lib/catalog";
import { sendTelegram, esc, telegramReady } from "@/lib/telegram";
import { revalidatePath } from "next/cache";
import { allowed, failed, passed, who } from "@/lib/ratelimit";
import { timingSafeEqual } from "crypto";
import { formatPrice } from "@/lib/format";

// Admin paneli shu yo'l orqali buyurtmalarni va dasturchi hisoblarini
// boshqaradi.
//
// Qulf: .env.local dagi ADMIN_KEY. Panel kalitni bir marta so'raydi va
// brauzerda saqlab turadi. Kalit qo'yilmasa, yo'l umuman ishlamaydi —
// ya'ni tasodifan kirgan odam hech narsani o'zgartira olmaydi.
//
//   ADMIN_KEY=uzun-va-tasodifiy-so'z
//
// Bu oddiy qulf, to'liq ro'yxatdan o'tish tizimi emas. Keyinroq Supabase
// Auth qo'shsangiz, shu yerni almashtirasiz.

// Kalitni bir xil vaqtda solishtiramiz — javob tezligidan kalitni
// taxmin qilib bo'lmasin

// Hech qachon keshlanmasin — admin o'zgarishi darhol ko'rinsin
export const dynamic = "force-dynamic";
export const revalidate = 0;
function sameKey(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  if (x.length !== y.length) return false;
  return timingSafeEqual(x, y);
}

function guard(request) {
  const expected = secret("ADMIN_KEY");
  if (!expected) return "no-key";

  // Ketma-ket terib topishga yo'l yo'q
  const key = "admin:" + who(request);
  const gate = allowed(key);
  if (!gate.ok) return "too-many:" + gate.waitSec;

  const given = request.headers.get("x-admin-key");
  if (!given || !sameKey(given, expected)) {
    failed(key);
    return "wrong-key";
  }
  passed(key);
  return null;
}

async function snapshot() {
  const [orders, stats, developers, submissions] = await Promise.all([
    listOrders(),
    getStats(),
    listDevelopers(),
    listStoredTemplates(),
  ]);

  // Har bir dasturchiga nechta shablon tegishli ekanini sanaymiz
  const templates = getTemplates();
  const approved = submissions.filter((t) => t.status === "ok");
  const withCounts = developers.map((d) => {
    // Kalit biriktirilmagan dasturchining kaliti — "u" + telefon
    const key = d.dev_key || `u${d.phone}`;
    return {
      ...d,
      templates:
        templates.filter((t) => t.developer.key === key).length +
        approved.filter((t) => t.dev_key === key).length,
    };
  });

  const totalViews = Object.values(stats).reduce((sum, v) => sum + (v.views || 0), 0);
  const totalSales = Object.values(stats).reduce((sum, v) => sum + (v.sales || 0), 0);

  // Katalogdagi hamma sayt — yashirilganlari ham
  const catalog = (await allTemplates(null, { includeHidden: true, includeDeleted: true })).map((t) => ({
    slug: t.slug,
    code: t.code || "",
    title: t.title,
    category: t.category,
    price: t.price,
    note: t.note || t.tagline || "",
    hidden: Boolean(t.hidden),
    deleted: Boolean(t.deleted),
    fromStore: Boolean(t.fromStore),
    developer: t.developer?.name || "",
    card: t.card || null,
    views: stats[t.slug]?.views || 0,
    sales: stats[t.slug]?.sales || 0,
  }));

  return {
    orders,
    stats,
    catalog,
    categories,
    developers: withCounts,
    submissions,
    totals: {
      templates: templates.length + approved.length,
      waiting: submissions.filter((t) => t.status === "wait").length,
      views: totalViews,
      sales: totalSales,
      developers: developers.length,
      // Oxirgi 7 kunda kirganlar
      active: developers.filter(
        (d) =>
          d.last_login && Date.now() - new Date(d.last_login).getTime() < 7 * 24 * 3600 * 1000,
      ).length,
      // Kaliti biriktirilmaganlar — admin ko'rib chiqishi kerak
      unlinked: developers.filter((d) => !d.dev_key).length,
    },
    authReady: authReady(),
    telegramReady: telegramReady(),
    storageKind,
  storagePersists,
  };
}

// Ommaviy sahifalar CDN da turadi. O'zgarish kiritilganda ularni
// darhol yangilaymiz — admin 60 soniya kutib o'tirmasin.
function refresh() {
  revalidatePath("/");
  revalidatePath("/templates");
  revalidatePath("/templates/[slug]", "page");
}

async function fresh(extra = {}) {
  refresh();
  return Response.json({ ok: true, ...extra, ...(await snapshot()) });
}

export async function GET(request) {
  const problem = guard(request);
  if (problem) {
    return Response.json(
      { ok: false, reason: problem.split(":")[0], waitSec: Number(problem.split(":")[1]) || undefined },
      { status: problem.startsWith("too-many") ? 429 : 401 },
    );
  }
  return Response.json({ ok: true, ...(await snapshot()) });
}

export async function POST(request) {
  const problem = guard(request);
  if (problem) {
    return Response.json(
      { ok: false, reason: problem.split(":")[0], waitSec: Number(problem.split(":")[1]) || undefined },
      { status: problem.startsWith("too-many") ? 429 : 401 },
    );
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }

  const { action } = body;

  // ------------------------------------------------- dasturchi hisoblari
  // Dasturchiga shablon kalitini biriktirish
  if (action === "set-key") {
    const phone = normalizePhone(body.phone);
    const devKey = String(body.devKey || "").trim().toLowerCase();
    if (devKey && !/^[a-z0-9_-]{2,32}$/.test(devKey)) {
      return Response.json({ ok: false, reason: "bad-key" }, { status: 400 });
    }
    // Eski kalitni bilib olamiz — shablonlarini ham ko'chiramiz
    const before = await getDeveloper(phone);
    const oldKey = before?.dev_key || `u${phone}`;

    const result = await setDeveloperKey(phone, devKey);
    if (!result.ok) return Response.json(result, { status: 400 });

    await reassignTemplates(oldKey, devKey || `u${phone}`);
    return fresh();
  }

  // Parolni unutgan dasturchiga yangisini berish
  if (action === "reset-password") {
    const phone = normalizePhone(body.phone);
    const password = tempPassword();
    const result = await setDeveloperPassword(phone, hashPassword(password));
    if (!result.ok) {
      return Response.json(result, { status: 400 });
    }
    return fresh({ password, phone });
  }

  // Zaxiradan dasturchini qaytarish. Parol hech kimga ko'rsatilmaydi —
  // egasi keyin paneldan "yangi parol" tugmasi bilan beradi.
  if (action === "developer-add") {
    const phone = normalizePhone(body.phone);
    const name = String(body.name || "").trim();
    if (!phone || !name) {
      return Response.json({ ok: false, reason: "missing" }, { status: 400 });
    }
    const result = await addDeveloper({ phone, name, passwordHash: hashPassword(tempPassword()) });
    if (!result.ok) {
      return Response.json(result, { status: 400 });
    }
    return fresh();
  }

  if (action === "remove-developer") {
    const phone = normalizePhone(body.phone);
    const result = await removeDeveloper(phone);
    if (!result.ok) {
      return Response.json(result, { status: 400 });
    }
    return fresh();
  }

  // Sotuvni qo'lda belgilash — buyurtma yozilmagan bo'lsa ham.
  // Mijoz Telegramda to'g'ridan-to'g'ri yozganda shu ishlatiladi.
  if (action === "sale") {
    const slug = String(body.slug || "").trim();
    const step = Number(body.step) === -1 ? -1 : 1;
    if (!slug) return Response.json({ ok: false, reason: "missing" }, { status: 400 });
    await bumpSale(slug, step);

    // Sotuv qo'shilganda botga xabar ketadi
    if (step === 1) {
      const t = await findTemplate(slug);
      if (t) {
        await sendTelegram(
          [
            "💰 <b>Sotildi</b>",
            "",
            `${esc(t.code || "")} ${esc(t.title)}`,
            `Narx: ${esc(formatPrice(t.price))}`,
            t.developer?.name ? `👤 Dasturchi: ${esc(t.developer.name)}` : null,
          ]
            .filter((line) => line !== null)
            .join("\n"),
        );
      }
    }
    return fresh();
  }

  // Hozirgi holatni Telegramga yuborish
  // Skrinshotlarni tekshirish.
  //
  // Har bir shablonning rasmini o'z serverimizdan so'rab ko'ramiz va
  // rost rasm kelyaptimi, hammasi boshqa-boshqami — shuni aytamiz.
  // Avvalgi xatoda CDN hamma saytga bitta rasmni qaytargan edi; shu
  // tekshiruv aynan o'shani ushlaydi.
  // Zaxiradan shablonlarni qaytarish (bir nechtasini bir yo'la)
  if (action === "template-import") {
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length) return Response.json({ ok: false, reason: "bo'sh" }, { status: 400 });
    const natija = [];
    for (const row of rows) {
      const r = await importTemplate(row);
      natija.push({ slug: row.slug, ok: r.ok, reason: r.reason || null });
    }
    refresh();
    return Response.json({ ok: true, natija, ...(await snapshot()) });
  }

  if (action === "shots-check") {
    const origin = new URL(request.url).origin;
    const list = await allTemplates(null, { includeHidden: true });
    const rows = [];
    const sizes = new Map();

    for (const t of list) {
      const src = t.card || t.wide;
      if (!src) { rows.push({ slug: t.slug, title: t.title, holat: "rasm yo'q" }); continue; }
      // Manzilni so'rovning o'zidan olamiz — sozlamaga bog'liq bo'lmaylik
      const full = src.startsWith("http") ? src : origin + src;
      try {
        const res = await fetch(full, { cache: "no-store" });
        const type = res.headers.get("content-type") || "";
        const buf = await res.arrayBuffer();
        const bytes = buf.byteLength;
        const ok = res.ok && type.startsWith("image/") && !type.includes("svg");
        rows.push({
          slug: t.slug, title: t.title, bytes,
          holat: ok ? "yaxshi" : (type.includes("svg") ? "olinmadi" : "xato " + res.status),
        });
        if (ok) sizes.set(bytes, (sizes.get(bytes) || 0) + 1);
      } catch {
        rows.push({ slug: t.slug, title: t.title, holat: "javob yo'q" });
      }
    }

    // Bir xil o'lchamli rasmlar = bitta rasm hammasiga qaytyapti
    const takror = [...sizes.entries()].filter(([, n]) => n > 1);
    const yaxshi = rows.filter((r) => r.holat === "yaxshi").length;

    return Response.json({
      ok: true,
      jami: rows.length,
      yaxshi,
      muammoli: rows.filter((r) => r.holat !== "yaxshi"),
      takrorlangan: takror.map(([bytes, n]) => ({ bytes, nechta: n })),
      xulosa: takror.length
        ? "DIQQAT: bir nechta shablonga bitta rasm kelyapti"
        : yaxshi === rows.length
          ? "hammasi joyida"
          : "ba'zi rasmlar olinmadi",
      rows,
    });
  }

  if (action === "report") {
    const snap = await snapshot();
    const top = [...snap.catalog]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
      .filter((t) => t.views > 0);

    const income = snap.catalog.reduce((sum, t) => sum + t.sales * t.price, 0);

    const text = [
      "📊 <b>SaytDo'kon — hisobot</b>",
      "",
      `🗂 Katalogda: <b>${snap.totals.templates}</b> ta sayt`,
      `👁 Ko'rishlar: <b>${snap.totals.views}</b>`,
      `💰 Sotuvlar: <b>${snap.totals.sales}</b>`,
      income ? `💵 Savdo: <b>${esc(formatPrice(income))}</b>` : null,
      "",
      `👤 Dasturchilar: <b>${snap.totals.developers}</b> ta`,
      `🔥 Shu hafta faol: <b>${snap.totals.active}</b> ta`,
      snap.totals.waiting ? `⏳ Tekshiruvni kutyapti: <b>${snap.totals.waiting}</b> ta sayt` : null,
      "",
      top.length ? "<b>Eng ko'p ko'rilganlar</b>" : "Hali hech kim sayt ochmagan.",
      ...top.map((t, i) => `${i + 1}. ${esc(t.title)} — ${t.views} ko'rish, ${t.sales} sotuv`),
    ]
      .filter((line) => line !== null)
      .join("\n");

    const sent = await sendTelegram(text);
    return Response.json({ ok: sent.ok, reason: sent.reason, detail: sent.detail, ...snap });
  }

  // --------------------------------------------- katalogdagi saytni tahrirlash
  if (action === "template-edit") {
    const slug = String(body.slug || "").trim();
    const patch = {};

    if (typeof body.title === "string" && body.title.trim()) {
      patch.title = body.title.trim();
    }
    if (typeof body.note === "string") {
      patch.note = body.note.trim().slice(0, 300);
    }
    if (body.category && categories.some((c) => c.slug === body.category)) {
      patch.category = body.category;
    }
    if (body.price != null) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 100000) {
        return Response.json({ ok: false, reason: "bad-price" }, { status: 400 });
      }
      patch.price = Math.round(price);
    }
    if (typeof body.hidden === "boolean") {
      patch.hidden = body.hidden;
    }

    const result = await setOverride(slug, patch);
    if (!result.ok) return Response.json(result, { status: 400 });
    return fresh();
  }

  // O'zgarishlarni bekor qilib, asl holiga qaytarish
  if (action === "template-reset") {
    const slug = String(body.slug || "").trim();
    const result = await clearOverride(slug);
    if (!result.ok) return Response.json(result, { status: 400 });
    return fresh();
  }

  // ------------------------------------------------- shablonni tasdiqlash
  if (action === "template-status") {
    const slug = String(body.slug || "").trim();
    const status = String(body.status || "").trim();
    const result = await setTemplateStatus(slug, status);
    if (!result.ok) return Response.json(result, { status: 400 });
    return fresh();
  }

  // Saytni o'chirish. Dasturchi yuborgani butunlay o'chadi; kodda
  // yozilganini o'chirib bo'lmaydi, shuning uchun u "o'chirilgan" deb
  // belgilanadi va ro'yxat pastiga tushadi — kerak bo'lsa qaytariladi.
  if (action === "template-remove") {
    const slug = String(body.slug || "").trim();
    const result = await removeTemplate(slug);
    if (!result.ok) {
      const marked = await setOverride(slug, { hidden: true, deleted: true });
      if (!marked.ok) return Response.json(marked, { status: 400 });
    }
    return fresh();
  }

  // O'chirilganni qaytarish
  if (action === "template-restore") {
    const slug = String(body.slug || "").trim();
    const result = await setOverride(slug, { hidden: false, deleted: false });
    if (!result.ok) return Response.json(result, { status: 400 });
    return fresh();
  }

  // Keraksiz buyurtmalarni ro'yxatdan o'chirish
  if (action === "order-remove") {
    const result = await removeOrders(Array.isArray(body.codes) ? body.codes : []);
    if (!result.ok) return Response.json(result, { status: 400 });
    return fresh();
  }

  // ------------------------------------------------------- buyurtma holati
  const { code, status } = body;
  if (!code || !status) {
    return Response.json({ ok: false, reason: "missing" }, { status: 400 });
  }

  const result = await setOrderStatus(code, status);
  if (!result.ok) {
    return Response.json(result, { status: result.reason === "not-found" ? 404 : 400 });
  }

  return fresh();
}
