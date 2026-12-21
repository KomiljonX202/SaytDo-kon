// Tashxis sahifasi: ombor qanchalik tez ishlayotganini o'lchaydi.
// Hech qanday maxfiy ma'lumot bermaydi — faqat vaqt va holat.

import { storageKind, storagePersists } from "@/lib/store";
import { secret } from "@/lib/secrets";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function timed(label, fn) {
  const t0 = Date.now();
  try {
    const value = await fn();
    return { label, ms: Date.now() - t0, ok: true, value };
  } catch (e) {
    return { label, ms: Date.now() - t0, ok: false, error: String(e && e.message).slice(0, 120) };
  }
}

export async function GET() {
  const steps = [];
  const onNetlify = Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);

  if (onNetlify) {
    const { getStore } = await import("@netlify/blobs");
    const store = getStore({ name: "saytdokon", consistency: "strong" });

    steps.push(await timed("mavjud kalitni o'qish", async () => {
      const d = await store.get("hammasi", { type: "json" });
      return d ? "bor" : "bo'sh";
    }));
    steps.push(await timed("YO'Q kalitni o'qish", async () => {
      const d = await store.get("bunaqa-kalit-yoq-" + Date.now(), { type: "json" });
      return d ? "bor" : "bo'sh";
    }));
    steps.push(await timed("hisob kalitini o'qish", async () => {
      const d = await store.get("hisob", { type: "json" });
      return d ? "bor" : "bo'sh";
    }));
    steps.push(await timed("sinov yozish", async () => {
      await store.setJSON("sinov-health", { vaqt: Date.now() });
      return "yozildi";
    }));
    steps.push(await timed("sinovni qayta o'qish", async () => {
      const d = await store.get("sinov-health", { type: "json" });
      return d ? "o'qildi" : "YO'Q";
    }));

    // zaif izchillik bilan solishtiramiz
    const weak = getStore({ name: "saytdokon" });
    steps.push(await timed("zaif izchillikda o'qish", async () => {
      const d = await weak.get("hammasi", { type: "json" });
      return d ? "bor" : "bo'sh";
    }));
  }

  return Response.json({
    storageKind,
    storagePersists,
    onNetlify,
    kalitlar: {
      admin: Boolean(secret("ADMIN_KEY")),
      auth: Boolean(secret("AUTH_SECRET")),
      telegram: Boolean(secret("TELEGRAM_BOT_TOKEN")),
      gemini: Boolean(secret("GEMINI_API_KEY")),
    },
    steps,
  });
}
