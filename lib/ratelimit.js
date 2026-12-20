// Parol va kalitni ketma-ket terib topishga yo'l qo'ymaydi.
//
// Bir manzildan ketma-ket xato urinish bo'lsa, biroz kutishga majbur
// qilamiz. Har bir muvaffaqiyatli kirish hisobni tozalaydi.
//
// Eslatma: Netlify'da har bir server nusxasi o'z hisobini yuritadi,
// shuning uchun bu to'siq mutlaq emas — lekin kalitni terib topishni
// amalda imkonsiz qiladi.

const tries = new Map();

const WINDOW = 15 * 60 * 1000; // 15 daqiqa
const MAX = 8; // shuncha xatodan keyin to'xtatamiz
const CLEAN = 5000; // xotira o'smasin

function now() {
  return Date.now();
}

function sweep() {
  if (tries.size < CLEAN) return;
  const t = now();
  for (const [k, v] of tries) {
    if (t - v.first > WINDOW) tries.delete(k);
  }
}

// So'rov kimdan kelganini aniqlaymiz
export function who(request) {
  const h = request.headers;
  const ip =
    h.get("x-nf-client-connection-ip") ||
    (h.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "nomalum";
  return ip;
}

// Urinishga ruxsat bormi? Bo'lmasa, necha soniya kutishni aytadi.
export function allowed(key) {
  const rec = tries.get(key);
  if (!rec) return { ok: true };
  if (now() - rec.first > WINDOW) {
    tries.delete(key);
    return { ok: true };
  }
  if (rec.count >= MAX) {
    return { ok: false, waitSec: Math.ceil((WINDOW - (now() - rec.first)) / 1000) };
  }
  return { ok: true };
}

export function failed(key) {
  sweep();
  const rec = tries.get(key);
  if (!rec || now() - rec.first > WINDOW) {
    tries.set(key, { first: now(), count: 1 });
    return;
  }
  rec.count += 1;
}

export function passed(key) {
  tries.delete(key);
}
