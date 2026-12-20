// Maxfiy kalitlarni o'qiydigan yagona joy.
//
// Ikki manba bor, shu tartibda qaraladi:
//
//   1. Muhit o'zgaruvchilari (.env.local yoki Vercel sozlamalari)
//   2. Loyiha ildizidagi secrets.local.json fayli
//
// Ikkinchisi noutbukda ishlash uchun — .env.local yaratish shart emas.
// Vercel'ga chiqarganda esa fayl yuklanmaydi (.gitignore da), shuning
// uchun u yerda kalitlarni Vercel sozlamalariga yozasiz.
//
// Fayl ko'rinishi:
//   {
//     "ADMIN_KEY": "...",
//     "AUTH_SECRET": "...",
//     "TELEGRAM_BOT_TOKEN": "",
//     "TELEGRAM_CHAT_ID": ""
//   }

import fs from "fs";
import path from "path";

let cached = null;
let readAt = 0;

// Faylni har safar o'qimaymiz, lekin uzoq ham saqlamaymiz: kalitni
// qo'shgandan keyin serverni qayta ishga tushirish shart bo'lmasin.
const TTL = 5000;

function fromFile() {
  if (cached && Date.now() - readAt < TTL) return cached;
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "secrets.local.json"), "utf8");
    const parsed = JSON.parse(raw);
    cached = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    // Fayl yo'q yoki buzuq — muhit o'zgaruvchilari bilan ishlayveramiz
    cached = {};
  }
  readAt = Date.now();
  return cached;
}

export function secret(name) {
  const fromEnv = process.env[name];
  if (fromEnv) return fromEnv;
  const value = fromFile()[name];
  return typeof value === "string" ? value : "";
}
