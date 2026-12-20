// Dasturchilar uchun kirish tizimi.
//
// Parol hech qachon ochiq saqlanmaydi — scrypt bilan xeshlanadi.
// Sessiya cookie'si imzolanadi, shuning uchun uni o'zgartirib boshqa
// odamning paneliga kirib bo'lmaydi.
//
// .env.local ga qo'shiladigan kalit:
//   AUTH_SECRET=uzun-va-tasodifiy-so'z
//
// Qo'yilmasa, ADMIN_KEY ishlatiladi. Ikkalasi ham bo'lmasa, kirish
// umuman ishlamaydi — ya'ni parolsiz hech kim panelga tusha olmaydi.

import crypto from "crypto";
import { secret as readSecret } from "@/lib/secrets";

const DAY = 60 * 60 * 24;
export const SESSION_COOKIE = "sd_session";
const SESSION_DAYS = 14;

function secret() {
  return readSecret("AUTH_SECRET") || readSecret("ADMIN_KEY") || "";
}

export function authReady() {
  return Boolean(secret());
}

// ---------------------------------------------------------------- parol

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function checkPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const [, salt, hash] = parts;
  let expected;
  try {
    expected = Buffer.from(hash, "hex");
  } catch {
    return false;
  }
  const actual = crypto.scryptSync(password, salt, expected.length);
  // Vaqt bo'yicha teng solishtirish — parolni taxmin qilishni qiyinlashtiradi
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// Admin yangi hisob ochganda beriladigan vaqtinchalik parol
export function tempPassword() {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(10);
  let out = "";
  for (let i = 0; i < 10; i += 1) out += abc[bytes[i] % abc.length];
  return `${out.slice(0, 5)}-${out.slice(5)}`;
}

// -------------------------------------------------------------- sessiya

function sign(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("base64url");
}

export function makeSession(login) {
  if (!authReady()) return null;
  const payload = Buffer.from(
    JSON.stringify({ login, exp: Math.floor(Date.now() / 1000) + SESSION_DAYS * DAY }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSession(token) {
  if (!token || !authReady()) return null;

  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;

  const payload = token.slice(0, dot);
  const given = token.slice(dot + 1);
  const expected = sign(payload);

  // Imzoni teng solishtirish
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  let data;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!data.login || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
  return { login: data.login };
}

export const cookieOptions = {
  httpOnly: true, // brauzerdagi JavaScript o'qiy olmaydi
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_DAYS * DAY,
  secure: process.env.NODE_ENV === "production",
};
