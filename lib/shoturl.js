// Skrinshot manzillarini bir joyda yasaymiz.
//
// Nega alohida fayl? Avval bu manzillar shablon yuborilgan paytda
// hisoblanib, bazaga SAQLANARDI. Agar o'shanda xato bo'lsa (bizda shunday
// bo'ldi — CDN hamma saytga bitta rasmni qaytarardi), xato manzil bazada
// abadiy qolib ketardi.
//
// Endi hech narsa saqlanmaydi: manzil har safar saytning o'z havolasidan
// hisoblanadi. Ya'ni noto'g'ri skrinshot "yopishib" qololmaydi — kod
// tuzatilsa, hamma shablon o'zi tuzaladi.

// Sayt havolasi -> yo'lga yaroqli belgi.
// Yo'l ichida ketgani muhim: Netlify CDN si so'rov parametrlarini kesh
// kalitiga qo'shmaydi, yo'lni esa doim qo'shadi.
export function shotTag(url) {
  return Buffer.from(String(url), "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Faqat haqiqiy https havolalar uchun skrinshot olamiz
function usable(url) {
  try {
    const u = new URL(String(url));
    return u.protocol === "https:" && u.hostname.includes(".");
  } catch {
    return false;
  }
}

// Bitta saytning barcha skrinshot manzillari.
// Havola yaroqsiz bo'lsa null qaytadi — kartochka o'rinbosar ko'rsatadi.
export function shotUrls(url) {
  if (!usable(url)) return null;
  const tag = shotTag(url);
  const at = (v) => `/api/shot/img/${tag}/${v}`;
  return { card: at("wide"), wide: at("wide"), s1: at("s1"), mobile: at("mobile") };
}
