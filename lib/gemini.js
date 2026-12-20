// Gemini bilan ishlash.
//
// Kalit secrets.local.json dagi GEMINI_API_KEY da (yoki Vercel sozlamalarida).
// Nomida NEXT_PUBLIC_ yo'q — demak kalit faqat serverda qoladi, brauzerga
// hech qachon tushmaydi.

import { secret } from "@/lib/secrets";

// Manzilni sozlash mumkin — sinov yoki proksi uchun. Odatda bo'sh qoladi.
function base() {
  return secret("GEMINI_BASE") || "https://generativelanguage.googleapis.com/v1beta";
}

export function geminiReady() {
  return Boolean(secret("GEMINI_API_KEY"));
}

// Model nomlari vaqt o'tib o'zgaradi, shuning uchun qo'lda yozib
// qo'ymaymiz — Google'dan ro'yxatni so'rab, mos kelganini o'zimiz
// tanlaymiz. Topilgani keyingi chaqiruvlar uchun eslab qolinadi.
let chosenModel = null;
let chosenAt = 0;
const MODEL_TTL = 6 * 60 * 60 * 1000; // olti soat

function score(name) {
  const n = name.toLowerCase();
  let s = 0;
  if (n.includes("flash")) s += 100; // arzon va tez
  if (n.includes("lite")) s += 20;
  if (n.includes("latest")) s += 15;
  if (n.includes("pro")) s -= 30; // qimmat
  if (n.includes("vision") || n.includes("embedding") || n.includes("tts")) s -= 200;

  // Yangiroq versiya afzal: "gemini-3-flash" > "gemini-2.5-flash"
  const v = /gemini-(\d+(?:\.\d+)?)/.exec(n);
  if (v) s += Number(v[1]) * 10;
  return s;
}

async function pickModel(key, signal) {
  if (chosenModel && Date.now() - chosenAt < MODEL_TTL) return chosenModel;

  const res = await fetch(`${base()}/models?key=${encodeURIComponent(key)}`, {
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`models ${res.status}`);

  const data = await res.json();
  const usable = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m) => String(m.name || "").replace(/^models\//, ""))
    .filter(Boolean);

  if (usable.length === 0) throw new Error("mos model topilmadi");

  usable.sort((a, b) => score(b) - score(a));
  chosenModel = usable[0];
  chosenAt = Date.now();
  return chosenModel;
}

// JSON qaytaradigan so'rov. Xato bo'lsa null qaytaradi — chaqiruvchi
// tomon o'zi hal qiladi.
export async function askJson(prompt, { timeout = 25000 } = {}) {
  const key = secret("GEMINI_API_KEY");
  if (!key) return { ok: false, reason: "no-key" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const model = await pickModel(key, controller.signal);

    const res = await fetch(
      `${base()}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        cache: "no-store",
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 800,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    if (!res.ok) {
      // Model nomi eskirgan bo'lishi mumkin — keyingi safar qaytadan tanlansin
      if (res.status === 404) chosenModel = null;
      return { ok: false, reason: `api-${res.status}` };
    }

    const data = await res.json();
    const text = (data.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || "")
      .join("")
      .trim();

    if (!text) return { ok: false, reason: "empty" };

    // Ba'zan javob ```json ... ``` ichida keladi
    const clean = text
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    try {
      return { ok: true, data: JSON.parse(clean), model };
    } catch {
      return { ok: false, reason: "bad-json" };
    }
  } catch (err) {
    return { ok: false, reason: err.name === "AbortError" ? "timeout" : "network" };
  } finally {
    clearTimeout(timer);
  }
}
