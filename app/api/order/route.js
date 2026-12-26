import { newOrderCode } from "@/lib/code";
import { addOrder, listDevelopers } from "@/lib/store";
import { findTemplate } from "@/lib/catalog";
import { formatPhone, telegramPhoneLink } from "@/lib/phone";
import { formatPrice } from "@/lib/format";
import { sendTelegram, esc } from "@/lib/telegram";

// Mijoz "Telegramda buyurtma berish" tugmasini bosganda shu yo'l chaqiriladi.
// Bu yerda buyurtma kodi yaratiladi va siz mijozdan OLDIN xabar olasiz.
//
// .env.local ga qo'shiladigan kalitlar:
//   TELEGRAM_BOT_TOKEN=123456:AA...   (@BotFather beradi)
//   TELEGRAM_CHAT_ID=123456789        (o'zingizning id ingiz)
//
// Chat id ni bilish: botingizga bitta xabar yozing, keyin brauzerda
// https://api.telegram.org/bot<TOKEN>/getUpdates ni oching — "chat":{"id":...}
//
// Kalitlar yo'q bo'lsa kod baribir yaratiladi, faqat xabar yuborilmaydi.


// Hech qachon keshlanmasin — admin o'zgarishi darhol ko'rinsin
export const dynamic = "force-dynamic";
export const revalidate = 0;
export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }

  const { template, templateCode, price, category, slug } = body;
  if (!template) {
    return Response.json({ ok: false, reason: "missing" }, { status: 400 });
  }

  const code = newOrderCode();

  // Shablon kimniki ekanini topamiz — siz darhol dasturchi bilan
  // bog'lana olishingiz uchun
  // Ombor band bo'lsa ham buyurtma to'xtamasin
  const found = slug ? await findTemplate(slug).catch(() => null) : null;
  const devKey = found?.developer?.key || "";
  let devName = found?.developer?.name || "";
  let devPhone = "";

  if (devKey) {
    const accounts = await listDevelopers().catch(() => []);
    // Kaliti biriktirilmagan dasturchining vaqtinchalik kaliti
    // "u" + telefon ko'rinishida bo'ladi
    const account = accounts.find(
      (a) => a.dev_key === devKey || `u${a.phone}` === devKey,
    );
    if (account) {
      devName = account.name || devName;
      devPhone = account.phone || "";
    }
  }

  // Narx raqam holida saqlansin — brauzerdan formatlangan matn keladi
  const numericPrice =
    Number(found?.price) || Number(String(price || "").replace(/\D/g, "")) || null;

  // Buyurtma avval yozib qo'yiladi — Telegram ishlamasa ham yo'qolmaydi
  const saved = await addOrder({
    code,
    slug,
    template,
    templateCode: templateCode || found?.code || "",
    category,
    price: numericPrice,
    devKey,
    devName,
    devPhone,
  });

  const id = templateCode || found?.code || "";

  const text = [
    "🔔 <b>Yangi buyurtma</b>",
    "",
    `Buyurtma kodi: <code>${esc(code)}</code>`,
    id ? `Sayt ID: <b>${esc(id)}</b>` : null,
    `Sayt: ${esc(template)}`,
    category ? `Yo'nalish: ${esc(category)}` : null,
    numericPrice ? `Narx: ${esc(formatPrice(numericPrice))}` : null,
    slug ? `Sahifa: /templates/${esc(slug)}` : null,
    "",
    devName ? `👤 Dasturchi: ${esc(devName)}` : "👤 Dasturchi: noma'lum",
    devPhone ? `📞 ${esc(formatPhone(devPhone))}` : null,
    devPhone ? `💬 ${esc(telegramPhoneLink(devPhone))}` : null,
    "",
    saved ? null : "⚠️ Bu buyurtma panelga yozilmadi — kodini saqlab qo'ying.",
    "Mijoz hozir yozadi — xabari shu xabardan keyin keladi.",
  ]
    .filter((line) => line !== null)
    .join("\n");

  const sent = await sendTelegram(text);

  return Response.json({ ok: true, code, saved, notified: sent.ok });
}
