import { bumpView } from "@/lib/store";
import { findTemplate } from "@/lib/catalog";

// Shablon sahifasi ochilganda bir marta chaqiriladi.
// Bitta mehmon bitta shablonni qayta-qayta ochsa, brauzer tomonida
// to'xtatiladi (components/ViewPing.js) — ko'rish soni shishib ketmaydi.


// Hech qachon keshlanmasin — admin o'zgarishi darhol ko'rinsin
export const dynamic = "force-dynamic";
export const revalidate = 0;
export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const slug = typeof body.slug === "string" ? body.slug : "";
  // Faqat katalogdagi shablonlar sanaladi — tashqaridan son to'ldirib
  // bo'lmasin uchun
  if (!slug || !(await findTemplate(slug))) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const saved = await bumpView(slug);
  return Response.json({ ok: true, saved });
}
