// Tashxis: har bir ombor amalini alohida o'lchaydi.
// Maxfiy ma'lumot bermaydi. Har bir amalga qat'iy 3 soniya chegara —
// funksiya o'zi qulab tushmasin.

import { secret } from "@/lib/secrets";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function cap(promise, ms) {
  return Promise.race([
    promise.then((v) => ({ ok: true, v })).catch((e) => ({ ok: false, e: String(e && e.message).slice(0, 90) })),
    new Promise((r) => setTimeout(() => r({ ok: false, e: "KUTISH TUGADI" }), ms)),
  ]);
}

async function step(label, fn) {
  const t0 = Date.now();
  const r = await cap(fn(), 3000);
  return { label, ms: Date.now() - t0, ...(r.ok ? { natija: String(r.v) } : { xato: r.e }) };
}

export async function GET(request) {
  // Ochiq turmasin — ichki ma'lumot beradi. Faqat admin kaliti bilan.
  const key = secret("ADMIN_KEY");
  if (!key || request.headers.get("x-admin-key") !== key) {
    return Response.json({ ok: false, reason: "wrong-key" }, { status: 401 });
  }

  const steps = [];
  try {
    const { getStore } = await import("@netlify/blobs");
    const strong = getStore({ name: "saytdokon", consistency: "strong" });
    const weak = getStore({ name: "saytdokon" });

    // KETMA-KET — ikkinchi o'qish sekinlashadimi, shuni ko'ramiz
    steps.push(await step("1-o'qish (hammasi, strong)", async () =>
      (await strong.get("hammasi", { type: "json" })) ? "bor" : "bo'sh"));
    steps.push(await step("2-o'qish (hammasi, strong)", async () =>
      (await strong.get("hammasi", { type: "json" })) ? "bor" : "bo'sh"));
    steps.push(await step("3-o'qish (hisob, strong)", async () =>
      (await strong.get("hisob", { type: "json" })) ? "bor" : "bo'sh"));
    steps.push(await step("4-o'qish (hammasi, ZAIF)", async () =>
      (await weak.get("hammasi", { type: "json" })) ? "bor" : "bo'sh"));
    steps.push(await step("5-yozish (sinov)", async () => {
      await weak.setJSON("sinov-health", { t: Date.now() });
      return "yozildi";
    }));
    steps.push(await step("6-o'qish (sinov, ZAIF)", async () =>
      (await weak.get("sinov-health", { type: "json" })) ? "o'qildi" : "yo'q"));
  } catch (e) {
    steps.push({ label: "umumiy xato", xato: String(e && e.message).slice(0, 150) });
  }
  return Response.json({ onNetlify: Boolean(process.env.NETLIFY), steps });
}
