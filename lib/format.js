// 1400000 -> "1 400 000 so'm"
export function formatPrice(value) {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so'm";
}

// Telegram havolasi, oldindan to'ldirilgan xabar bilan.
// Mijoz faqat "Yuborish"ni bosadi, biz esa kodidan kim nimani so'raganini bilamiz.
export function telegramOrderLink(username, code, templateTitle, templateCode) {
  const name = templateCode ? `${templateCode} "${templateTitle}"` : `"${templateTitle}"`;
  const text = code
    ? `Salom! Buyurtma ${code} — ${name} shabloni`
    : `Salom! ${name} shabloni bo'yicha yozyapman`;
  return `https://t.me/${username}?text=${encodeURIComponent(text)}`;
}

// 41200000 -> "41.2 mln", 740000 -> "740 ming"
export function formatShort(value) {
  if (value >= 1000000) {
    const mln = value / 1000000;
    return `${mln >= 10 ? Math.round(mln) : mln.toFixed(1).replace(/\.0$/, "")} mln`;
  }
  if (value >= 1000) return `${Math.round(value / 1000)} ming`;
  return String(value);
}
