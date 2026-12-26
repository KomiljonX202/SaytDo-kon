import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/auth";
import { addTemplate, freeTitle, getDeveloper, nextTemplateCode } from "@/lib/store";
import { templatesOfDeveloper } from "@/lib/catalog";
import { categories, getTemplates, categoryName } from "@/lib/data";
import { sendTelegram, esc } from "@/lib/telegram";
import { formatPrice } from "@/lib/format";
import { formatPhone, telegramPhoneLink } from "@/lib/phone";

// Dasturchi yangi shablon yuborganda shu yo'l chaqiriladi.
// Shablon "tekshiruvda" holatida saqlanadi — katalogga siz tasdiqlagandan
// keyin chiqadi.

// Nomdan manzil yasaymiz: "Obyekt Nazorat" -> "obyekt-nazorat"

// Hech qachon keshlanmasin — admin o'zgarishi darhol ko'rinsin
export const dynamic = "force-dynamic";
export const revalidate = 0;
function makeSlug(title) {
  const map = { "'": "", "ʻ": "", "’": "", ç: "c", ğ: "g", ş: "s", ı: "i" };
  return title
    .toLowerCase()
    .replace(/[''ʻ’çğşı]/g, (c) => map[c] ?? c)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export async function GET() {
  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return Response.json({ ok: false }, { status: 401 });

  const dev = await getDeveloper(session.login);
  if (!dev) return Response.json({ ok: false }, { status: 401 });

  return Response.json({ ok: true, items: await templatesOfDeveloper(dev.dev_key) });
}

export async function POST(request) {
  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  if (!session) {
    return Response.json({ ok: false, reason: "no-session" }, { status: 401 });
  }

  const dev = await getDeveloper(session.login);
  if (!dev) {
    return Response.json({ ok: false, reason: "no-session" }, { status: 401 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }

  let title = String(body.title || "").trim();
  const url = String(body.url || "").trim();
  const category = String(body.category || "").trim();
  const note = String(body.note || "").trim().slice(0, 300);
  const price = Number(body.price);

  if (title.length < 2) {
    return Response.json({ ok: false, reason: "bad-title" }, { status: 400 });
  }
  if (!categories.some((c) => c.slug === category)) {
    return Response.json({ ok: false, reason: "bad-category" }, { status: 400 });
  }
  if (!Number.isFinite(price) || price < 100000) {
    return Response.json({ ok: false, reason: "bad-price" }, { status: 400 });
  }

  let host;
  try {
    host = new URL(url);
  } catch {
    return Response.json({ ok: false, reason: "bad-url" }, { status: 400 });
  }
  if (host.protocol !== "https:") {
    return Response.json({ ok: false, reason: "bad-url" }, { status: 400 });
  }

  // Hisobga kalit biriktirilmagan bo'lsa, loginidan vaqtincha kalit beramiz
  const devKey = dev.dev_key || `u${dev.phone}`;

  // Bir xil nomli saytlar aralashmasin
  title = await freeTitle(title);

  const base = makeSlug(title) || `sayt-${Date.now().toString(36)}`;
  let slug = base;

  const shots = body.shots && typeof body.shots === "object" ? body.shots : null;

  // AI topgan xususiyatlar — qisqartirib, beshtagacha olamiz
  const features = Array.isArray(body.features)
    ? body.features.map((f) => String(f).trim().slice(0, 40)).filter(Boolean).slice(0, 5)
    : [];

  // Saytga ochiq ID beramiz: SD-14, SD-15, ...
  const code = await nextTemplateCode(getTemplates().map((t) => t.code));

  // Nom band bo'lsa, oxiriga raqam qo'shamiz
  for (let i = 2; i <= 20; i += 1) {
    const result = await addTemplate({
      slug,
      code,
      title,
      note,
      category,
      price: Math.round(price),
      url,
      devKey,
      developerName: dev.name,
      features,
      shots,
    });
    if (result.ok) {
      // Yangi sayt kelganda botga xabar — tekshirib, katalogga
      // chiqarishingiz kerakligini unutmaysiz
      await sendTelegram(
        [
          "🆕 <b>Yangi sayt joylandi</b>",
          "",
          `${esc(code)} ${esc(title)}`,
          `Yo'nalish: ${esc(categoryName(category))}`,
          `Narx: ${esc(formatPrice(Math.round(price)))}`,
          `Havola: ${esc(url)}`,
          "",
          `👤 ${esc(dev.name)}`,
          `📞 ${esc(formatPhone(dev.phone))}`,
          `💬 ${esc(telegramPhoneLink(dev.phone))}`,
          "",
          !dev.dev_key
            ? "⚠️ Bu dasturchiga shablon kaliti hali biriktirilmagan."
            : null,
          "Panelda ko'rib chiqing: /komiljon",
        ]
          .filter((line) => line !== null)
          .join("\n"),
      );

      return Response.json({ ok: true, slug, title, code, devKeyMissing: !dev.dev_key });
    }
    if (result.reason !== "exists") {
      return Response.json(result, { status: 400 });
    }
    slug = `${base}-${i}`;
  }

  return Response.json({ ok: false, reason: "slug" }, { status: 400 });
}
