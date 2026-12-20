// Telegram botga xabar yuborish.
//
// secrets.local.json da ikkita qiymat kerak:
//   TELEGRAM_BOT_TOKEN — @BotFather bergan token
//   TELEGRAM_CHAT_ID   — xabar kimga borishi (@userinfobot aytadi)
//
// Token yo'q bo'lsa xabar yuborilmaydi, lekin sayt ishlayveradi.

import { secret } from "@/lib/secrets";

// Bir nechta manzilga yuborish mumkin: TELEGRAM_CHAT_ID ga vergul bilan
// ajratib yozasiz. Masalan o'zingiz va guruh:
//   "TELEGRAM_CHAT_ID": "123456789,-1001234567890"
function chatIds() {
  return secret("TELEGRAM_CHAT_ID")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

export function telegramReady() {
  return Boolean(secret("TELEGRAM_BOT_TOKEN") && chatIds().length);
}

async function sendOne(base, token, chatId, text, preview) {
  try {
    const res = await fetch(`${base}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: !preview,
      }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      // Telegram xatoni o'zi tushuntiradi — shuni qaytaramiz
      return {
        ok: false,
        chatId,
        reason: `api-${res.status}`,
        detail: data?.description || "",
      };
    }
    return { ok: true, chatId };
  } catch {
    return { ok: false, chatId, reason: "network", detail: "" };
  }
}

export async function sendTelegram(text, { preview = false } = {}) {
  const token = secret("TELEGRAM_BOT_TOKEN");
  const ids = chatIds();
  if (!token || !ids.length) return { ok: false, reason: "no-token" };

  // Manzilni sozlash mumkin — sinov uchun. Odatda bo'sh qoladi.
  const base = secret("TELEGRAM_BASE") || "https://api.telegram.org";

  const results = await Promise.all(
    ids.map((id) => sendOne(base, token, id, text, preview)),
  );

  const failed = results.filter((r) => !r.ok);

  // Bittasiga yetib borsa ham yuborilgan hisoblanadi
  if (failed.length < results.length) {
    return {
      ok: true,
      // Qolganlari yetmagan bo'lsa, aytib qo'yamiz
      detail: failed.length
        ? failed.map((f) => `${f.chatId}: ${f.detail || f.reason}`).join("; ")
        : "",
    };
  }

  return {
    ok: false,
    reason: failed[0].reason,
    detail: failed.map((f) => `${f.chatId}: ${f.detail || f.reason}`).join("; "),
  };
}

// Matnni HTML uchun xavfsiz qilamiz — sayt nomida < yoki & bo'lsa
// xabar buzilmasin
export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
