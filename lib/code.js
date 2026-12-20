// Buyurtma kodi. Har safar yangi va takrorlanmaydigan bo'lishi kerak,
// chunki ikki mijoz bir vaqtda tugmani bosishi mumkin.
//
// Ko'rinishi: A-7K3F9  — oldida harf, keyin 5 ta belgi.
// Chalkashadigan harflar olib tashlangan (O va 0, I va 1), chunki siz
// bu kodni Telegramda o'qib, panelda qidirasiz.

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newOrderCode() {
  let out = "";
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint8Array(5);
    crypto.getRandomValues(buf);
    for (const b of buf) out += ALPHABET[b % ALPHABET.length];
  } else {
    for (let i = 0; i < 5; i += 1) {
      out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
  }
  return `A-${out}`;
}

// Shablon sahifasi serverda chiziladi, shuning uchun u yerda tasodifiy kod
// yaratib bo'lmaydi — har yangilanishda o'zgarib ketadi va sahifa
// serverdagisi bilan mos kelmaydi. Kod tugma bosilganda yaratiladi.
export function isOrderCode(value) {
  return typeof value === "string" && /^A-[A-Z2-9]{5}$/.test(value);
}
