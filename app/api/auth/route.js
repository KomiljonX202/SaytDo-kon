import { cookies } from "next/headers";
import { allowed, failed, passed, who } from "@/lib/ratelimit";
import {
  SESSION_COOKIE,
  authReady,
  checkPassword,
  cookieOptions,
  hashPassword,
  makeSession,
  readSession,
} from "@/lib/auth";
import {
  addDeveloper,
  getDeveloper,
  setDeveloperPassword,
  touchDeveloper,
} from "@/lib/store";
import { normalizePhone, isPhone, formatPhone, telegramPhoneLink } from "@/lib/phone";
import { sendTelegram, esc } from "@/lib/telegram";

// POST   — kirish, yoki action: "register" bilan ro'yxatdan o'tish
// DELETE — chiqish
// PATCH  — parolni o'zgartirish (kirgan odam o'zinikini)


// Hech qachon keshlanmasin — admin o'zgarishi darhol ko'rinsin
export const dynamic = "force-dynamic";
export const revalidate = 0;
const MIN_PASSWORD = 8;

async function startSession(phone) {
  const token = makeSession(phone);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, cookieOptions);
}

export async function POST(request) {
  if (!authReady()) {
    return Response.json({ ok: false, reason: "no-secret" }, { status: 503 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }

  const phone = normalizePhone(body.phone);
  const password = String(body.password || "");

  // ------------------------------------------------- ro'yxatdan o'tish
  if (body.action === "register") {
    const name = String(body.name || "").trim();
    const repeat = String(body.repeat || "");

    if (name.length < 2) {
      return Response.json({ ok: false, reason: "bad-name" }, { status: 400 });
    }
    if (!isPhone(body.phone)) {
      return Response.json({ ok: false, reason: "bad-phone" }, { status: 400 });
    }
    if (password.length < MIN_PASSWORD) {
      return Response.json({ ok: false, reason: "short" }, { status: 400 });
    }
    if (password !== repeat) {
      return Response.json({ ok: false, reason: "mismatch" }, { status: 400 });
    }

    const result = await addDeveloper({
      phone,
      name,
      devKey: "", // shablon kalitini admin biriktiradi
      passwordHash: hashPassword(password),
    });
    if (!result.ok) {
      return Response.json(result, { status: result.reason === "exists" ? 409 : 400 });
    }

    await touchDeveloper(phone);
    await startSession(phone);

    // Yangi dasturchi qo'shilganda botga xabar — unga shablon kalitini
    // biriktirish kerak
    await sendTelegram(
      [
        "👤 <b>Yangi dasturchi</b>",
        "",
        esc(name),
        `📞 ${esc(formatPhone(phone))}`,
        `💬 ${esc(telegramPhoneLink(phone))}`,
        "",
        "Panelda unga shablon kalitini biriktiring: /komiljon",
      ].join("\n"),
    );

    return Response.json({ ok: true, name });
  }

  // --------------------------------------------------------------- kirish
  if (!phone || !password) {
    return Response.json({ ok: false, reason: "missing" }, { status: 400 });
  }

  // Parolni ketma-ket terib topishga yo'l qo'ymaymiz
  const gate = "kirish:" + who(request);
  const check = allowed(gate);
  if (!check.ok) {
    return Response.json(
      { ok: false, reason: "too-many", waitSec: check.waitSec },
      { status: 429 },
    );
  }

  const dev = await getDeveloper(phone);
  // Raqam topilmasa ham, parol xato bo'lsa ham bir xil javob —
  // qaysi raqam ro'yxatda borligini tashqaridan bilib bo'lmasin
  if (!dev || !checkPassword(password, dev.password_hash)) {
    failed(gate);
    return Response.json({ ok: false, reason: "wrong" }, { status: 401 });
  }
  passed(gate);

  await touchDeveloper(phone);
  await startSession(dev.phone);
  return Response.json({ ok: true, name: dev.name });
}

export async function DELETE() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return Response.json({ ok: true });
}

export async function PATCH(request) {
  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  if (!session) {
    return Response.json({ ok: false, reason: "no-session" }, { status: 401 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }

  const current = String(body.current || "");
  const next = String(body.next || "");
  if (next.length < MIN_PASSWORD) {
    return Response.json({ ok: false, reason: "short" }, { status: 400 });
  }

  const dev = await getDeveloper(session.login);
  if (!dev || !checkPassword(current, dev.password_hash)) {
    return Response.json({ ok: false, reason: "wrong" }, { status: 401 });
  }

  const result = await setDeveloperPassword(dev.phone, hashPassword(next));
  if (!result.ok) {
    return Response.json({ ok: false, reason: "save" }, { status: 500 });
  }
  return Response.json({ ok: true });
}
