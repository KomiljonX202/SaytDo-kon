// HTML sahifadan o'qiladigan matnni ajratib olish.
// Alohida faylda turibdi, shunda uni sinovdan o'tkazish oson.

// Eng ko'p uchraydigan HTML belgilarini oddiy harfga aylantiramiz
function decode(text) {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&(?:apos|#39|#x27);/gi, "'")
    .replace(/&(?:quot|#34);/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

export function textFromHtml(html) {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() || "";
  // Diqqat: o'zbekcha matnlarda apostrof ko'p ("bog'lar"), shuning uchun
  // qiymatni qaysi tirnoq ochgan bo'lsa, o'shangacha o'qiymiz.
  const desc = (
    /<meta[^>]+name=["']description["'][^>]*content=(["'])([\s\S]*?)\1/i.exec(html)?.[2] ||
    /<meta[^>]+content=(["'])([\s\S]*?)\1[^>]*name=["']description["']/i.exec(html)?.[2] ||
    /<meta[^>]+property=["']og:description["'][^>]*content=(["'])([\s\S]*?)\1/i.exec(html)?.[2] ||
    ""
  );

  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    title: decode(title),
    desc: decode(desc).trim(),
    body: decode(body).replace(/\s+/g, " ").trim().slice(0, 6000),
  };
}

