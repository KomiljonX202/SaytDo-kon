import { secret } from "@/lib/secrets";
import { shotUrls } from "@/lib/shoturl";

// Dasturchi Netlify havolasini yuborganda shu yo'l chaqiriladi.
// Saytni ochib, uchta kadr oladi: kompyuter, ichki qism, telefon.
//
// Ikki xizmatdan birini ishlatadi:
//
//   ScreenshotOne — kalit kerak, lekin tez va sozlanadigan.
//     .env.local ga:  SCREENSHOTONE_ACCESS_KEY=xxxx
//     Bepul tarif: oyiga 100 ta rasm. screenshotone.com
//
//   Microlink — kalitsiz ham ishlaydi, kuniga ~50 ta so'rov.
//     Hech narsa yozmasangiz, shu ishlatiladi.
//
// Ikkalasi ham javob bermasa, forma namuna rejimiga o'tadi.


// Hech qachon keshlanmasin — admin o'zgarishi darhol ko'rinsin
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 30;

function ok(url) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function screenshotOne(key, url, opts) {
  const p = new URLSearchParams({
    access_key: key,
    url,
    format: "webp",
    image_quality: "82",
    block_ads: "true",
    block_cookie_banners: "true",
    cache: "true",
    cache_ttl: "2592000",
    ...opts,
  });
  return `https://api.screenshotone.com/take?${p.toString()}`;
}

async function microlink(url, opts) {
  const p = new URLSearchParams({
    url,
    screenshot: "true",
    meta: "false",
    embed: "screenshot.url",
    ...opts,
  });
  const res = await fetch(`https://api.microlink.io/?${p.toString()}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`microlink ${res.status}`);
  const data = await res.json();
  const shot = data?.data?.screenshot?.url || data?.screenshot?.url;
  if (!shot) throw new Error("microlink: rasm yo'q");
  return shot;
}

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }

  const url = (body.url || "").trim();
  if (!ok(url)) {
    return Response.json({ ok: false, reason: "bad-url" }, { status: 400 });
  }

  // Rasmlar to'g'ridan-to'g'ri xizmatdan emas, o'z serverimiz orqali
  // beriladi (app/api/shot/img). Shunda kalit sahifa kodida ko'rinmaydi
  // va havolalar eskirmaydi.
  const proxy = (v) => shotUrls(url)[v === "card" ? "card" : v];

  // Sayt haqiqatan ochiladimi — bir marta tekshirib ko'ramiz
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "SaytDokon/1.0 (+shablon katalogi)" },
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) {
      return Response.json({ ok: false, reason: "site-down" });
    }
  } catch {
    return Response.json({ ok: false, reason: "site-down" });
  }

  return Response.json({
    ok: true,
    service: secret("SCREENSHOTONE_ACCESS_KEY") ? "screenshotone" : "microlink",
    shots: {
      card: proxy("wide"),
      wide: proxy("wide"),
      s1: proxy("s1"),
      mobile: proxy("mobile"),
    },
  });
}
