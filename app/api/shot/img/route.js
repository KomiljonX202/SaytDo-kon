import { secret } from "@/lib/secrets";

// Skrinshotni serverdan o'tkazib beradi.
//
// Nega kerak? Agar skrinshot xizmatining manzilini to'g'ridan-to'g'ri
// <img src> ga qo'ysak, kalit sahifa kodida ochiq qoladi va uni har kim
// nusxalab oladi. Shu yo'l orqali kalit faqat serverda qoladi.
//
// Manzil ko'rinishi:  /api/shot/img?u=<sayt>&v=wide
// v: wide (kompyuter) | s1 (pastki qism) | mobile (telefon)

export const maxDuration = 30;

// Bir kun brauzerda, bir hafta CDN da saqlansin — xizmat behuda
// chaqirilmasin
const CACHE = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";

function safeHost(host) {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return false;
  if (h.includes(":")) return false;
  return h.includes(".");
}

// Rasm topilmasa, kulrang o'rin qaytaramiz — buzilgan rasm belgisi
// chiqmasin
function placeholder() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">
<rect width="1200" height="900" fill="#ede7da"/>
<text x="600" y="460" text-anchor="middle" font-family="sans-serif" font-size="30" fill="#565449">Skrinshot olinmadi</text>
</svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      // Qisqa saqlaymiz: keyingi safar qaytadan urinib ko'rsin
      "Cache-Control": "public, max-age=300",
    },
  });
}

const SIZES = {
  wide: { w: 1440, h: 900, scale: 1, device: "macbook pro 13" },
  s1: { w: 1440, h: 900, scale: 1, device: "macbook pro 13", footer: true },
  mobile: { w: 390, h: 844, scale: 2, device: "iPhone X" },
};

function screenshotOneUrl(key, url, size) {
  const p = new URLSearchParams({
    access_key: key,
    url,
    format: "webp",
    image_quality: "82",
    block_ads: "true",
    block_cookie_banners: "true",
    cache: "true",
    cache_ttl: "2592000",
    viewport_width: String(size.w),
    viewport_height: String(size.h),
    device_scale_factor: String(size.scale),
  });
  if (size.footer) p.set("scroll_into_view", "footer");
  return `https://api.screenshotone.com/take?${p.toString()}`;
}

// Microlink: embed berilsa rasmning o'zini qaytaradi, JSON emas.
// Shuning uchun uni to'g'ridan-to'g'ri rasm manzili sifatida ishlatamiz.
function microlinkUrl(url, size, bare = false) {
  const p = new URLSearchParams({
    url,
    screenshot: "true",
    meta: "false",
    embed: "screenshot.url",
  });

  if (!bare) {
    // Qo'shimcha sozlamalar. Microlink ularni tanimasa, "bare" rejimda
    // qaytadan urinib ko'ramiz.
    if (size.device) p.set("device", size.device);
    if (size.footer) p.set("fullPage", "true");
  }
  return `https://api.microlink.io/?${p.toString()}`;
}

// Rasmni olib kelamiz. Javob rasm bo'lmasa null qaytadi.
async function grab(source) {
  try {
    const res = await fetch(source, { cache: "no-store" });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "";
    if (!type.startsWith("image/")) return null;
    return { body: res.body, type };
  } catch {
    return null;
  }
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const raw = params.get("u") || "";
  const variant = params.get("v") || "wide";
  const size = SIZES[variant] || SIZES.wide;

  let target;
  try {
    target = new URL(raw);
  } catch {
    return placeholder();
  }
  if (target.protocol !== "https:" || !safeHost(target.hostname)) {
    return placeholder();
  }

  const key = secret("SCREENSHOTONE_ACCESS_KEY");
  const site = target.toString();

  // Avval sozlamalar bilan, bo'lmasa eng sodda holda urinib ko'ramiz
  const attempts = key
    ? [screenshotOneUrl(key, site, size)]
    : [microlinkUrl(site, size), microlinkUrl(site, size, true)];

  for (const source of attempts) {
    const got = await grab(source);
    if (got) {
      return new Response(got.body, {
        headers: { "Content-Type": got.type, "Cache-Control": CACHE },
      });
    }
  }

  return placeholder();
}
