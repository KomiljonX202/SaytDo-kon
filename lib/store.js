// Haqiqiy hisob: ko'rishlar, buyurtmalar va sotuvlar shu yerda saqlanadi.
// Hech qayerda qo'lda yozilgan raqam yo'q — hammasi nolda boshlanadi.
//
// Uch rejim bor, shu tartibda tanlanadi:
//
//   1. Supabase kalitlari bor  -> bazaga yoziladi
//   2. Netlify'da ishlayapti   -> Netlify Blobs ga yoziladi (kalit kerak
//                                 emas, Netlify o'zi beradi)
//   3. Qolgan hollarda         -> .data/store.json fayliga yoziladi
//
// Uchinchisi noutbukda ishlash uchun. Netlify'da fayl saqlanmaydi,
// shuning uchun u yerda ikkinchi rejim o'zi yoqiladi.
//
// .env.local ga qo'shiladigan kalitlar:
//   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
//   SUPABASE_SERVICE_KEY=eyJ...     (Settings -> API -> service_role)
//
// service_role kaliti faqat serverda ishlatiladi, brauzerga hech qachon
// tushmaydi. Shuning uchun uning nomida NEXT_PUBLIC_ yo'q.

import { promises as fs } from "fs";
import path from "path";
import { secret } from "@/lib/secrets";
import { getTemplates as codeTemplates } from "@/lib/data";

const URL = secret("NEXT_PUBLIC_SUPABASE_URL");
const SERVICE_KEY = secret("SUPABASE_SERVICE_KEY");

export const usingDatabase = Boolean(URL && SERVICE_KEY);

// Netlify o'z saqlash xizmatini beradi — hech narsa sozlash shart emas
const onNetlify = Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);

// Ma'lumot saqlanadigan joy bormi? Panel shunga qarab ogohlantiradi.
export const storageKind = usingDatabase
  ? "supabase"
  : onNetlify
    ? "netlify"
    : "file";
export const storagePersists = usingDatabase || onNetlify;

// --------------------------------------------------------- Netlify Blobs

let blobs = null;

// Sayt qurilayotgan paytda ombor bo'lmasligi mumkin — bu xato emas
const building = () => process.env.NEXT_PHASE === "phase-production-build";

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Omborga so'rov yuborish.
//
// Nega o'zimizniki? Ba'zan bitta so'rov osilib qoladi. Kutubxona 5 soniyadan
// keyin qayta uradi, bizning kutishimiz ham 5 soniya edi — ya'ni qayta
// urinishga yetmasdan "ma'lumot yo'q" deb hisoblardik: katalog eskisiga
// qaytardi, kirgan dasturchi esa kirish sahifasiga tushardi.
//
// Oddiy javob 30-50 ms da keladi. 0,7 soniyada kelmasa, ikkinchisini,
// keyin uchinchisini yuboramiz va BIRINCHI kelgan javobni olamiz.
// signal berilgani uchun Next.js bir xil so'rovlarni birlashtirmaydi.
async function blobFetch(url, options = {}) {
  const raw = globalThis.fetch._nextOriginalFetch || globalThis.fetch;
  const method = String(options.method || "GET").toUpperCase();
  if (method !== "GET") {
    return raw(url, { ...options, signal: AbortSignal.timeout(8000) });
  }

  const stop = new AbortController();
  const one = async (wait) => {
    if (wait) await pause(wait);
    if (stop.signal.aborted) throw new Error("kerak emas");
    const res = await raw(url, { ...options, cache: "no-store", signal: stop.signal });
    if (res.status === 429 || res.status >= 500) throw new Error("ombor " + res.status);
    const body = await res.arrayBuffer(); // tana ham to'liq kelsin
    const headers = new Headers(res.headers);
    headers.delete("content-encoding");
    headers.delete("content-length");
    return new Response(body.byteLength ? body : null, { status: res.status, headers });
  };
  const timer = setTimeout(() => stop.abort(), 7000);
  try {
    return await Promise.any([one(0), one(700), one(1800), one(3500)]);
  } finally {
    clearTimeout(timer);
    stop.abort();
  }
}

// Saqlash xizmati javob bermay qolsa, sahifa muzlab qolmasin
function withTimeout(promise, ms, fallback) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

async function blobStore() {
  if (blobs) return blobs;
  const { getStore } = await import("@netlify/blobs");
  blobs = getStore({ name: "saytdokon", consistency: "strong", fetch: blobFetch });
  return blobs;
}

const EMPTY_STORE = {
  stats: {},
  orders: [],
  developers: [],
  submissions: [],
  overrides: {},
  messages: [],
};

// Ko'rishlar hisobi ALOHIDA kalitda turadi.
//
// Nega? Har bir mehmon sayt sahifasini ochganda ko'rish hisobi yoziladi.
// Avval hammasi bitta faylda edi: mehmon faylni to'liq o'qib, to'liq
// qaytadan yozardi. Shu orada admin biror saytni o'chirsa, mehmonning
// eski nusxasi uni qaytarib qo'yardi. Endi mehmon faqat hisobga tegadi,
// admin o'zgarishlariga umuman yaqinlashmaydi.
const MAIN = "hammasi";
const STATS = "hisob";

const EMPTY_MAIN = {
  orders: [],
  developers: [],
  submissions: [],
  overrides: {},
  messages: [],
};

function shapeMain(d) {
  d = d && typeof d === "object" ? d : {};
  return {
    orders: d.orders || [],
    developers: d.developers || [],
    submissions: fixSlugs(d.submissions || []),
    overrides: d.overrides || {},
    messages: d.messages || [],
  };
}

const sameTitle = (a, b) =>
  String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

// Nom band bo'lsa, yoniga raqam qo'yamiz: Portfolio → Portfolio 2 → Portfolio 3
export async function freeTitle(title) {
  const all = [...codeTemplates(), ...(await listStoredTemplates())].map((t) => t.title);
  const band = (x) => all.some((y) => sameTitle(x, y));
  if (!band(title)) return title;
  let i = 2;
  while (band(`${title} ${i}`)) i += 1;
  return `${title} ${i}`;
}

// Kodda yozilgan saytning manzilini dasturchi egallab olmasin (masalan
// ikkita "portfolio") — aks holda narx va o'chirish ikkalasiga tegadi.
function fixSlugs(list) {
  const band = new Set(codeTemplates().map((t) => t.slug));
  if (!list.some((t) => band.has(t.slug))) return list;
  const taken = new Set([...band, ...list.map((t) => t.slug)]);
  return list.map((t) => {
    if (!band.has(t.slug)) return t;
    let i = 2;
    while (taken.has(`${t.slug}-${i}`)) i += 1;
    const slug = `${t.slug}-${i}`;
    taken.add(slug);
    // Nomi ham bir xil bo'lsa, raqam qo'shamiz: "Portfolio 2"
    const same = codeTemplates().some((c) => sameTitle(c.title, t.title));
    return { ...t, slug, title: same ? `${t.title} ${i}` : t.title };
  });
}

// DIQQAT: getWithMetadata() Next.js ichida javob bermay osilib qoladi —
// jonli saytda ham shunday bo'ldi. Shuning uchun oddiy get/set
// ishlatamiz. Etag bilan tekshirish o'rniga ma'lumotni bo'laklarga
// ajratdik: mehmon faqat hisobga, admin faqat o'z bo'limiga tegadi,
// shuning uchun ular bir-birini bosib ketmaydi.
async function blobRead(key, ms = 8000) {
  try {
    const store = await blobStore();
    const data = await withTimeout(store.get(key, { type: "json" }), ms, undefined);
    if (data === undefined) {
      console.error("[blob] READ TIMEOUT", key);
      return { data: null, timedOut: true };
    }
    return { data: data || null };
  } catch (e) {
    console.error("[blob] READ XATO", key, e && e.message);
    return { data: null, timedOut: true };
  }
}

// Bo'lmasligi mumkin bo'lgan kalitni o'qish.
//
// O'lchab ko'rildi: Netlify'da MAVJUD kalit doim 31-43 ms da keladi,
// YO'Q kalit esa umuman javob bermaydi — na 1,5 soniyada, na 4 da.
// Demak javob kelmasligining o'zi "kalit yo'q" degani. Shuning uchun
// qisqa kutishdan keyin shunday deb hisoblaymiz va kalitni yaratamiz.
// Bir marta yaratilgach, keyingi o'qishlar 31 ms ga tushadi va bu yo'l
// boshqa ishlatilmaydi.
// true — bor, false — yo'q, null — bilib bo'lmadi
async function blobExists(key) {
  try {
    const store = await blobStore();
    const r = await withTimeout(store.list({ prefix: key }), 3000, null);
    return r ? r.blobs.some((b) => b.key === key) : null;
  } catch {
    return null;
  }
}

async function blobReadMaybe(key) {
  const r = await blobRead(key, 4000);
  return { data: r.timedOut ? null : r.data, missing: r.timedOut || !r.data };
}

async function blobWrite(key, value) {
  try {
    const store = await blobStore();
    const r = await withTimeout(store.setJSON(key, value).then(() => true), 9000, null);
    if (r === null) {
      console.error("[blob] WRITE TIMEOUT", key);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[blob] WRITE XATO", key, e && e.message);
    return false;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Noutbukda bir nechta so'rov bir vaqtda faylga yozmasin
let fileChain = Promise.resolve();
function withFileLock(fn) {
  const next = fileChain.then(fn, fn);
  fileChain = next.then(() => {}, () => {});
  return next;
}

// Bitta kalitni o'qib, o'zgartirib, qaytarib yozish
async function blobUpdate(key, shape, fn) {
  const { data, timedOut } = await blobRead(key);
  if (timedOut) return { ok: false, value: undefined };
  const current = shape(data);
  const value = fn(current);
  const wrote = await blobWrite(key, current);
  return { ok: wrote, value };
}


async function readBlobStore() {
  const [main, stats] = await Promise.all([blobRead(MAIN), blobReadMaybe(STATS)]);
  // O'qib bo'lmadi. "Bo'sh" deb ko'rsatsak, o'chirilgan saytlar qaytib
  // chiqadi va dasturchilar yo'qolgandek ko'rinadi. Xato bersak, Next.js
  // oldingi TO'G'RI sahifani ko'rsatib turaveradi.
  if (main.timedOut && !building() && (await blobExists(MAIN)) !== false) {
    throw new Error("ombor-band");
  }
  const m = shapeMain(main.data);
  // Eski yagona fayldan ko'chish: hisob hali alohida yozilmagan bo'lsa,
  // eskisidan olamiz
  const st =
    stats.data && typeof stats.data === "object"
      ? stats.data
      : (main.data && main.data.stats) || {};
  return { ...m, stats: st };
}

async function writeBlobStore(data) {
  // Bitta yozish, oldidan o'qishsiz. Chaqiruvchi ma'lumotni endigina
  // o'qigan, va yozishdan oldin yana o'qish Netlify'da osilib qolib,
  // yozuvni butunlay yo'qqa chiqarardi.
  //
  // Hisobga TEGMAYMIZ — u alohida kalitda, faqat bumpStat() yozadi.
  const { stats, ...rest } = data;
  return blobWrite(MAIN, shapeMain(rest));
}

// Yangi yozuv haqiqatan omborda qoldimi?
//
// Ikki kishi bir vaqtda yozsa, keyingisi oldingisini bosib ketishi mumkin.
// Shuning uchun biroz kutib qaytadan qaraymiz, yo'qolgan bo'lsa yana qo'shamiz.
async function ensureRow(list, field, row, atStart = true) {
  if (!onNetlify) return;
  for (let i = 0; i < 3; i += 1) {
    await pause(250 + Math.random() * 350);
    try {
      const data = await readMainOnly();
      if (data[list].some((x) => x[field] === row[field])) return;
      if (atStart) data[list].unshift(row);
      else data[list].push(row);
      await writeFileStore(data);
    } catch {
      return; // birinchi yozuv o'tgan, ombor band — boshqa urinmaymiz
    }
  }
}

// Faqat asosiy bo'lim — hisobni o'qimaymiz.
// O'zgartirish amallari hisobni ko'rmasligi kerak, shuning uchun ularga
// bitta o'qish yetadi. Shu bilan har bir amaldagi blob chaqiruvi yarmiga tushdi.
async function readMainOnly() {
  if (onNetlify) {
    let r = await blobRead(MAIN);
    if (r.timedOut) {
      // DIQQAT: bu yerdan qaytgan ma'lumot keyin ustidan YOZILADI. O'qilmagan
      // omborni "bo'sh" desak, dasturchilar va buyurtmalar o'chib ketadi.
      // Shuning uchun ombor haqiqatan bo'sh ekanini bilmasak, to'xtaymiz.
      const bor = await blobExists(MAIN);
      if (bor !== false) {
        r = await blobRead(MAIN, 4000);
        if (r.timedOut) throw new Error("ombor-band");
      }
    }
    return { ...shapeMain(r.data), stats: {} };
  }
  return readFileStore();
}

// ------------------------------------------------------------------ fayl

const FILE = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "store.json");
const EMPTY = { stats: {}, orders: [], developers: [], submissions: [], overrides: {}, messages: [] };

async function readFileStore() {
  // Netlify'da fayl emas, Blobs ishlatiladi
  if (onNetlify) return readBlobStore();

  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      stats: parsed.stats || {},
      orders: parsed.orders || [],
      developers: parsed.developers || [],
      submissions: parsed.submissions || [],
      overrides: parsed.overrides || {},
      messages: parsed.messages || [],
    };
  } catch {
    return { ...EMPTY_STORE };
  }
}

async function writeFileStore(data, writeStats = false) {
  if (onNetlify) return writeBlobStore(data);

  try {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    let keep = data.stats || {};
    if (!writeStats) {
      // diskdagi hisobni saqlab qolamiz — admin uni bosib ketmasin
      try {
        const raw = await fs.readFile(FILE, "utf8");
        keep = JSON.parse(raw).stats || {};
      } catch {
        keep = data.stats || {};
      }
    }
    await fs.writeFile(FILE, JSON.stringify({ ...data, stats: keep }, null, 2), "utf8");
    return true;
  } catch {
    // Faqat o'qiladigan muhit — yozilmaydi, sayt ishlayveradi
    return false;
  }
}

async function ask(pathname, options = {}) {
  const res = await fetch(`${URL}/rest/v1/${pathname}`, {
    ...options,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ------------------------------------------------------------------ hisob

// { slug: { views, sales } } — ko'rilmagan shablon ro'yxatda bo'lmaydi

// ---------------------------------------------------- hisob (alohida)

const statsShape = (d) => (d && typeof d === "object" ? d : {});

async function readStats() {
  if (onNetlify) {
    const r = await blobReadMaybe(STATS);
    if (r.data && typeof r.data === "object") return r.data;
    const old = await blobRead(MAIN);
    return (old.data && old.data.stats) || {};
  }
  const data = await readFileStore();
  return data.stats || {};
}

// Faqat hisobga tegadi — admin o'zgarishlariga umuman yaqinlashmaydi
async function bumpStat(slug, field, step) {
  if (onNetlify) {
    let r = await blobRead(STATS, 4000);
    if (r.timedOut) {
      // Javob kelmadi. Kalit yo'qmi yoki ombor sekinmi — ro'yxatdan bilamiz.
      // Bilib bo'lmasa YOZMAYMIZ: bitta ko'rish yo'qolgani hamma
      // raqam o'chib ketganidan yaxshi.
      const bor = await blobExists(STATS);
      if (bor === null) return false;
      if (bor) {
        r = await blobRead(STATS, 4000);
        if (r.timedOut) return false;
      }
    }
    let cur;
    if (r.data && typeof r.data === "object") {
      cur = { ...r.data };
    } else {
      // Kalit hali yo'q — eski yagona fayldagi hisobdan ko'chiramiz
      const old = await blobRead(MAIN);
      if (old.timedOut) return false;
      cur = (old.data && old.data.stats) || {};
    }
    const row = cur[slug] || { views: 0, sales: 0 };
    cur[slug] = { ...row, [field]: Math.max(0, (row[field] || 0) + step) };
    return blobWrite(STATS, cur);
  }
  return withFileLock(async () => {
    const data = await readFileStore();
    const row = data.stats[slug] || { views: 0, sales: 0 };
    data.stats[slug] = { ...row, [field]: Math.max(0, (row[field] || 0) + step) };
    return writeFileStore(data, true);
  });
}

export async function getStats() {
  if (usingDatabase) {
    try {
      const rows = await ask("stats?select=slug,views,sales");
      const out = {};
      rows.forEach((r) => {
        out[r.slug] = { views: r.views || 0, sales: r.sales || 0 };
      });
      return out;
    } catch {
      return {};
    }
  }
  return readStats();
}

export async function statsFor(slug) {
  const all = await getStats();
  return all[slug] || { views: 0, sales: 0 };
}

export async function bumpView(slug) {
  if (usingDatabase) {
    try {
      await ask("rpc/bump_view", {
        method: "POST",
        body: JSON.stringify({ p_slug: slug }),
      });
      return true;
    } catch {
      return false;
    }
  }
  return bumpStat(slug, "views", 1);
}

export async function bumpSale(slug, step = 1) {
  if (usingDatabase) {
    try {
      await ask("rpc/bump_sale", {
        method: "POST",
        body: JSON.stringify({ p_slug: slug, p_step: step }),
      });
      return true;
    } catch {
      return false;
    }
  }
  return bumpStat(slug, "sales", step);
}

// ------------------------------------------------------------- buyurtmalar

// status: "new" (yangi) -> "paid" (to'landi) yoki "lost" (bekor)
export async function addOrder(order) {
  const row = {
    code: order.code,
    slug: order.slug || null,
    template: order.template,
    template_code: order.templateCode || "",
    category: order.category || null,
    price: order.price || null,
    dev_key: order.devKey || "",
    dev_name: order.devName || "",
    dev_phone: order.devPhone || "",
    status: "new",
    created_at: new Date().toISOString(),
  };

  if (usingDatabase) {
    try {
      await ask("orders", { method: "POST", body: JSON.stringify(row) });
      return true;
    } catch {
      return false;
    }
  }
  try {
    const data = await readMainOnly();
    data.orders.unshift(row);
    const saved = await writeFileStore(data);
    if (saved) await ensureRow("orders", "code", row);
    return saved;
  } catch {
    // Ombor javob bermadi — Telegram xabari baribir ketsin
    return false;
  }
}

export async function listOrders() {
  if (usingDatabase) {
    try {
      return await ask("orders?select=*&order=created_at.desc&limit=200");
    } catch {
      return [];
    }
  }
  const data = await readFileStore();
  return data.orders;
}

// Buyurtma to'landi deb belgilanganda shablonning sotuvi bittaga oshadi.
// Buyurtmalarni butunlay o'chirish (bitta yoki bir nechta kod).
// Sotuv sanog'iga TEGMAYDI: ro'yxatni tozalash haqiqiy sotuvni o'chirmasin.
export async function removeOrders(codes) {
  const list = (codes || []).map((c) => String(c)).filter(Boolean);
  if (!list.length) return { ok: false, reason: "missing" };

  if (usingDatabase) {
    try {
      for (const c of list) {
        await ask(`orders?code=eq.${encodeURIComponent(c)}`, { method: "DELETE" });
      }
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }

  const data = await readMainOnly();
  const before = data.orders.length;
  data.orders = data.orders.filter((o) => !list.includes(o.code));
  if (data.orders.length === before) return { ok: false, reason: "not-found" };
  return { ok: await writeFileStore(data) };
}

export async function setOrderStatus(code, status) {
  const allowed = ["new", "paid", "lost"];
  if (!allowed.includes(status)) return { ok: false, reason: "bad-status" };

  if (usingDatabase) {
    try {
      const found = await ask(`orders?code=eq.${encodeURIComponent(code)}&select=*`);
      const order = found && found[0];
      if (!order) return { ok: false, reason: "not-found" };
      if (order.status === status) return { ok: true, changed: false };

      await ask(`orders?code=eq.${encodeURIComponent(code)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (order.slug) {
        if (status === "paid" && order.status !== "paid") await bumpSale(order.slug, 1);
        // "to'landi" xato bosilgan bo'lsa, sotuv ham orqaga olinadi
        if (order.status === "paid" && status !== "paid") await bumpSale(order.slug, -1);
      }
      return { ok: true, changed: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }

  const data = await readMainOnly();
  const order = data.orders.find((o) => o.code === code);
  if (!order) return { ok: false, reason: "not-found" };
  if (order.status === status) return { ok: true, changed: false };

  const wasPaid = order.status === "paid";
  order.status = status;

  const saved = await writeFileStore(data);

  // Sotuvni ALOHIDA yozamiz. writeFileStore hisobga tegmaydi (ko'rishlar
  // o'chib ketmasligi uchun), shuning uchun data.stats ni o'zgartirish
  // bu yerda yo'qolib ketardi.
  if (saved && order.slug && (status === "paid") !== wasPaid) {
    await bumpStat(order.slug, "sales", status === "paid" ? 1 : -1);
  }
  return { ok: saved, changed: true };
}

// ------------------------------------------------------- dasturchi hisoblari

// Hisob: { phone, name, dev_key, password_hash, created_at, last_login }
//
// phone — 998901234567 ko'rinishida, kirish uchun shu ishlatiladi.
// Parol hech qachon ochiq saqlanmaydi — lib/auth.js uni xeshlaydi.
// dev_key — qaysi shablonlar shu odamniki ekanini belgilaydi. Yangi
// ro'yxatdan o'tganda bo'sh bo'ladi, admin biriktiradi.

function publicDev(row) {
  if (!row) return null;
  const { password_hash, ...rest } = row;
  return rest;
}

export async function listDevelopers() {
  if (usingDatabase) {
    try {
      return await ask(
        "developers?select=phone,name,dev_key,created_at,last_login&order=created_at.asc",
      );
    } catch {
      return [];
    }
  }
  const data = await readFileStore();
  return data.developers.map(publicDev);
}

export async function getDeveloper(phone) {
  const clean = String(phone || "").trim();
  if (!clean) return null;

  if (usingDatabase) {
    try {
      const rows = await ask(`developers?phone=eq.${encodeURIComponent(clean)}&select=*`);
      return (rows && rows[0]) || null;
    } catch {
      return null;
    }
  }
  const data = await readFileStore();
  return data.developers.find((d) => d.phone === clean) || null;
}

export async function addDeveloper({ phone, name, devKey, passwordHash }) {
  const clean = String(phone || "").trim();
  if (!clean || !passwordHash) return { ok: false, reason: "missing" };

  const exists = await getDeveloper(clean);
  if (exists) return { ok: false, reason: "exists" };

  const row = {
    phone: clean,
    name: name || clean,
    dev_key: devKey || "",
    password_hash: passwordHash,
    created_at: new Date().toISOString(),
    last_login: new Date().toISOString(),
  };

  if (usingDatabase) {
    try {
      await ask("developers", { method: "POST", body: JSON.stringify(row) });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  data.developers.push(row);
  const saved = await writeFileStore(data);
  if (saved) await ensureRow("developers", "phone", row, false);
  return { ok: saved, reason: saved ? null : "write" };
}

// Kirgan paytni yozib qo'yamiz — admin kim faol ekanini ko'radi
export async function touchDeveloper(phone) {
  const clean = String(phone || "").trim();
  const now = new Date().toISOString();

  if (usingDatabase) {
    try {
      await ask(`developers?phone=eq.${encodeURIComponent(clean)}`, {
        method: "PATCH",
        body: JSON.stringify({ last_login: now }),
      });
    } catch {
      // yozilmasa ham kirishga xalaqit bermaydi
    }
    return;
  }
  // Har kirishda omborni qayta yozish boshqa odamning yozuvini bosib
  // ketishi mumkin — soatiga bir marta yetadi. Yozilmasa ham kirishga xalaqit bermaydi.
  try {
    const data = await readMainOnly();
    const found = data.developers.find((d) => d.phone === clean);
    if (!found || Date.now() - Date.parse(found.last_login || 0) < 3600000) return;
    found.last_login = now;
    await writeFileStore(data);
  } catch {
    // ombor band
  }
}

export async function setDeveloperPassword(phone, passwordHash) {
  const clean = String(phone || "").trim();

  if (usingDatabase) {
    try {
      await ask(`developers?phone=eq.${encodeURIComponent(clean)}`, {
        method: "PATCH",
        body: JSON.stringify({ password_hash: passwordHash }),
      });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  const found = data.developers.find((d) => d.phone === clean);
  if (!found) return { ok: false, reason: "not-found" };
  found.password_hash = passwordHash;
  const saved = await writeFileStore(data);
  return { ok: saved };
}

// Admin dasturchiga shablon kalitini biriktiradi
export async function setDeveloperKey(phone, devKey) {
  const clean = String(phone || "").trim();
  const key = String(devKey || "").trim().toLowerCase();

  if (usingDatabase) {
    try {
      await ask(`developers?phone=eq.${encodeURIComponent(clean)}`, {
        method: "PATCH",
        body: JSON.stringify({ dev_key: key }),
      });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  const found = data.developers.find((d) => d.phone === clean);
  if (!found) return { ok: false, reason: "not-found" };
  found.dev_key = key;
  const saved = await writeFileStore(data);
  return { ok: saved };
}

export async function removeDeveloper(phone) {
  const clean = String(phone || "").trim();

  if (usingDatabase) {
    try {
      await ask(`developers?phone=eq.${encodeURIComponent(clean)}`, { method: "DELETE" });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  const before = data.developers.length;
  data.developers = data.developers.filter((d) => d.phone !== clean);
  if (data.developers.length === before) return { ok: false, reason: "not-found" };
  const saved = await writeFileStore(data);
  return { ok: saved };
}

// ------------------------------------------------------- joylangan shablonlar
//
// lib/data.js dagi shablonlar kodda yozilgan va o'zgarmaydi. Dasturchilar
// yuborganlari esa shu yerda saqlanadi. Ikkalasi lib/catalog.js da
// birlashtiriladi.
//
// Shablon: {
//   slug, title, note, category, price, url, dev_key, developer_name,
//   shots: { card, wide, s1, s2, mobile } yoki null,
//   status: "wait" | "ok" | "bad",
//   created_at
// }

export async function listStoredTemplates() {
  if (usingDatabase) {
    try {
      return await ask("submissions?select=*&order=created_at.desc");
    } catch {
      return [];
    }
  }
  const data = await readFileStore();
  return data.submissions || [];
}

// Zaxiradan shablon qaytarish.
//
// addTemplate() dan farqi: bu yerda holat, sana va kod saqlanib qoladi.
// Saytni boshqa hisobga ko'chirganda yoki zaxiradan tiklaganda kerak —
// dasturchi qaytadan yozib chiqmasin.
export async function importTemplate(entry) {
  const row = {
    slug: entry.slug,
    code: entry.code || "",
    title: entry.title,
    note: entry.note || "",
    category: entry.category,
    price: Number(entry.price) || 0,
    url: entry.url,
    dev_key: entry.dev_key || entry.devKey || "",
    developer_name: entry.developer_name || entry.developerName || "",
    features: Array.isArray(entry.features) ? entry.features : [],
    // Skrinshot manzillari saqlanmaydi — ular havoladan hisoblanadi
    shots: null,
    status: entry.status === "ok" || entry.status === "bad" ? entry.status : "wait",
    created_at: entry.created_at || new Date().toISOString(),
  };
  if (!row.slug || !row.title || !row.url) return { ok: false, reason: "bad-row" };

  const data = await readMainOnly();
  data.submissions = data.submissions || [];
  // Bor bo'lsa ustiga yozamiz, yo'q bo'lsa qo'shamiz
  const i = data.submissions.findIndex((t) => t.slug === row.slug);
  if (i >= 0) data.submissions[i] = row;
  else data.submissions.unshift(row);
  const saved = await writeFileStore(data);
  return { ok: saved, slug: row.slug, yangilandi: i >= 0 };
}

export async function addTemplate(entry) {
  const row = {
    slug: entry.slug,
    code: entry.code || "",
    title: entry.title,
    note: entry.note || "",
    category: entry.category,
    price: entry.price,
    url: entry.url,
    dev_key: entry.devKey || "",
    developer_name: entry.developerName || "",
    features: Array.isArray(entry.features) ? entry.features : [],
    shots: entry.shots || null,
    status: "wait",
    created_at: new Date().toISOString(),
  };

  const existing = await listStoredTemplates();
  if ([...existing, ...codeTemplates()].some((t) => t.slug === row.slug)) {
    return { ok: false, reason: "exists" };
  }

  if (usingDatabase) {
    try {
      await ask("submissions", { method: "POST", body: JSON.stringify(row) });
      return { ok: true, slug: row.slug };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  data.submissions = data.submissions || [];
  data.submissions.unshift(row);
  const saved = await writeFileStore(data);
  if (saved) await ensureRow("submissions", "slug", row);
  return { ok: saved, slug: row.slug };
}

export async function setTemplateStatus(slug, status) {
  if (!["wait", "ok", "bad"].includes(status)) {
    return { ok: false, reason: "bad-status" };
  }

  if (usingDatabase) {
    try {
      await ask(`submissions?slug=eq.${encodeURIComponent(slug)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  const found = (data.submissions || []).find((t) => t.slug === slug);
  if (!found) return { ok: false, reason: "not-found" };
  found.status = status;
  const saved = await writeFileStore(data);
  return { ok: saved };
}

export async function removeTemplate(slug) {
  if (usingDatabase) {
    try {
      await ask(`submissions?slug=eq.${encodeURIComponent(slug)}`, { method: "DELETE" });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  const before = (data.submissions || []).length;
  data.submissions = (data.submissions || []).filter((t) => t.slug !== slug);
  if (data.submissions.length === before) return { ok: false, reason: "not-found" };
  const saved = await writeFileStore(data);
  return { ok: saved };
}

// Admin dasturchiga yangi kalit berganda, uning avval yuborgan
// shablonlari ham yangi kalitga o'tadi — aks holda ular uzilib qoladi.
export async function reassignTemplates(fromKey, toKey) {
  if (!fromKey || !toKey || fromKey === toKey) return { ok: true, moved: 0 };

  if (usingDatabase) {
    try {
      await ask(`submissions?dev_key=eq.${encodeURIComponent(fromKey)}`, {
        method: "PATCH",
        body: JSON.stringify({ dev_key: toKey }),
      });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  let moved = 0;
  (data.submissions || []).forEach((t) => {
    if (t.dev_key === fromKey) {
      t.dev_key = toKey;
      moved += 1;
    }
  });
  if (!moved) return { ok: true, moved: 0 };
  const saved = await writeFileStore(data);
  return { ok: saved, moved };
}

// --------------------------------------------------- shablonni tahrirlash
//
// lib/data.js dagi 13 ta sayt kodda yozilgan, ularni panel orqali
// o'zgartirib bo'lmaydi. Shuning uchun o'zgarishlarni alohida saqlaymiz:
// katalog har safar shu ustiga qo'yilgan qiymatlarni qo'llaydi.
//
// override: { title?, price?, category?, note?, hidden? }

export async function getOverrides() {
  if (usingDatabase) {
    try {
      const rows = await ask("overrides?select=slug,patch");
      const out = {};
      rows.forEach((r) => {
        out[r.slug] = r.patch || {};
      });
      return out;
    } catch {
      return {};
    }
  }
  const data = await readFileStore();
  return data.overrides || {};
}

export async function setOverride(slug, patch) {
  const clean = String(slug || "").trim();
  if (!clean) return { ok: false, reason: "missing" };

  if (usingDatabase) {
    try {
      const current = await ask(`overrides?slug=eq.${encodeURIComponent(clean)}&select=patch`);
      const merged = { ...((current && current[0]?.patch) || {}), ...patch };
      await ask("overrides", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ slug: clean, patch: merged }),
      });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  data.overrides = data.overrides || {};
  data.overrides[clean] = { ...(data.overrides[clean] || {}), ...patch };
  const saved = await writeFileStore(data);
  return { ok: saved };
}

export async function clearOverride(slug) {
  const clean = String(slug || "").trim();

  if (usingDatabase) {
    try {
      await ask(`overrides?slug=eq.${encodeURIComponent(clean)}`, { method: "DELETE" });
      return { ok: true };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  if (data.overrides) delete data.overrides[clean];
  const saved = await writeFileStore(data);
  return { ok: saved };
}

// Yangi shablonga keyingi bo'sh ID ni beramiz (SD-14, SD-15, ...)
export async function nextTemplateCode(usedCodes = []) {
  const stored = await listStoredTemplates();
  const all = [...usedCodes, ...stored.map((t) => t.code)];
  let top = 0;
  all.forEach((c) => {
    const m = /^SD-(\d+)$/.exec(String(c || ""));
    if (m) top = Math.max(top, Number(m[1]));
  });
  return `SD-${String(top + 1).padStart(2, "0")}`;
}

// ----------------------------------------------------------------- chat
//
// Dasturchi bilan sayt egasi o'rtasidagi yozishmalar.
// Har bir dasturchi uchun bitta suhbat bo'ladi, kalit — uning telefoni.
//
// Xabar: { id, phone, from: "dev" | "admin", text, created_at,
//          read_by_admin, read_by_dev }

function newMessageId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export async function listMessages(phone) {
  const clean = String(phone || "").trim();
  if (!clean) return [];

  if (usingDatabase) {
    try {
      return await ask(
        `messages?phone=eq.${encodeURIComponent(clean)}&select=*&order=created_at.asc&limit=300`,
      );
    } catch {
      return [];
    }
  }
  const data = await readFileStore();
  return (data.messages || []).filter((m) => m.phone === clean);
}

export async function allMessages() {
  if (usingDatabase) {
    try {
      return await ask("messages?select=*&order=created_at.asc&limit=1000");
    } catch {
      return [];
    }
  }
  const data = await readFileStore();
  return data.messages || [];
}

export async function addMessage({ phone, from, text }) {
  const clean = String(phone || "").trim();
  const body = String(text || "").trim().slice(0, 2000);
  if (!clean || !body || !["dev", "admin"].includes(from)) {
    return { ok: false, reason: "missing" };
  }

  const row = {
    id: newMessageId(),
    phone: clean,
    from,
    text: body,
    created_at: new Date().toISOString(),
    // Yuboruvchi o'z xabarini o'qigan hisoblanadi
    read_by_admin: from === "admin",
    read_by_dev: from === "dev",
  };

  if (usingDatabase) {
    try {
      await ask("messages", { method: "POST", body: JSON.stringify(row) });
      return { ok: true, message: row };
    } catch {
      return { ok: false, reason: "db" };
    }
  }
  const data = await readMainOnly();
  data.messages = data.messages || [];
  data.messages.push(row);
  const saved = await writeFileStore(data);
  return { ok: saved, message: row };
}

// Suhbatni o'qilgan deb belgilash
export async function markRead(phone, side) {
  const clean = String(phone || "").trim();
  const field = side === "admin" ? "read_by_admin" : "read_by_dev";

  if (usingDatabase) {
    try {
      await ask(`messages?phone=eq.${encodeURIComponent(clean)}&${field}=is.false`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: true }),
      });
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }
  const data = await readMainOnly();
  let touched = false;
  (data.messages || []).forEach((m) => {
    if (m.phone === clean && !m[field]) {
      m[field] = true;
      touched = true;
    }
  });
  if (!touched) return { ok: true };
  const saved = await writeFileStore(data);
  return { ok: saved };
}
