import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/auth";
import { addMessage, getDeveloper, listMessages, markRead } from "@/lib/store";
import { secret } from "@/lib/secrets";

// Dasturchi bilan sayt egasi o'rtasidagi yozishma.
//
// Dasturchi o'z sessiyasi bilan kiradi va faqat o'z suhbatini ko'radi.
// Sayt egasi ADMIN_KEY bilan kiradi va istagan suhbatni ochadi.


// Hech qachon keshlanmasin — admin o'zgarishi darhol ko'rinsin
export const dynamic = "force-dynamic";
export const revalidate = 0;
async function who(request) {
  // Avval admin kalitini qaraymiz
  const adminKey = secret("ADMIN_KEY");
  const given = request.headers.get("x-admin-key");
  if (adminKey && given === adminKey) {
    return { side: "admin" };
  }

  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;

  const dev = await getDeveloper(session.login);
  if (!dev) return null;
  return { side: "dev", phone: dev.phone, name: dev.name };
}

export async function GET(request) {
  const me = await who(request);
  if (!me) return Response.json({ ok: false, reason: "no-access" }, { status: 401 });

  const url = new URL(request.url);
  // Admin qaysi suhbatni ochayotganini aytadi; dasturchi esa doim o'zinikini
  const phone = me.side === "admin" ? String(url.searchParams.get("phone") || "") : me.phone;
  if (!phone) return Response.json({ ok: false, reason: "no-phone" }, { status: 400 });

  const items = await listMessages(phone);

  // Ochgan odam uchun o'qilgan deb belgilaymiz
  if (url.searchParams.get("read") === "1") {
    await markRead(phone, me.side);
  }

  return Response.json({ ok: true, items, side: me.side });
}

export async function POST(request) {
  const me = await who(request);
  if (!me) return Response.json({ ok: false, reason: "no-access" }, { status: 401 });

  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }

  const text = String(body.text || "").trim();
  if (!text) return Response.json({ ok: false, reason: "empty" }, { status: 400 });

  const phone = me.side === "admin" ? String(body.phone || "").trim() : me.phone;
  if (!phone) return Response.json({ ok: false, reason: "no-phone" }, { status: 400 });

  const result = await addMessage({ phone, from: me.side, text });
  if (!result.ok) return Response.json(result, { status: 400 });

  return Response.json({ ok: true, items: await listMessages(phone) });
}
