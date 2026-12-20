// Telefon raqam bilan ishlash.
//
// Odam raqamni har xil yozadi: +998 90 123 45 67, 998901234567,
// 90 123 45 67, (90) 123-45-67. Hammasini bitta ko'rinishga keltiramiz,
// shunda bitta odam ikki marta ro'yxatdan o'ta olmaydi.

// Saqlanadigan ko'rinish: 998901234567 (faqat raqamlar)
export function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");

  // 998 bilan boshlansa — to'liq raqam
  if (digits.length === 12 && digits.startsWith("998")) return digits;

  // 9 ta raqam yozilgan bo'lsa — O'zbekiston kodi qo'shamiz
  if (digits.length === 9) return `998${digits}`;

  // 8 bilan boshlanadigan eski ko'rinish: 8 90 123 45 67
  if (digits.length === 10 && digits.startsWith("8")) return `998${digits.slice(1)}`;

  return "";
}

export function isPhone(value) {
  return normalizePhone(value).length === 12;
}

// Ko'rsatish uchun: +998 90 123 45 67
export function formatPhone(value) {
  const d = normalizePhone(value);
  if (!d) return String(value || "");
  return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
}

// Telegramda shu raqam bo'yicha yozish uchun havola
export function telegramPhoneLink(value) {
  const d = normalizePhone(value);
  return d ? `https://t.me/+${d}` : "";
}
