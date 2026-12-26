"use client";

import { useCallback, useEffect, useState } from "react";
import { formatPrice, formatShort } from "@/lib/format";
import { formatPhone, telegramPhoneLink } from "@/lib/phone";

const KEY_STORE = "admin-key";

const statusLabel = {
  new: { t: "Javob kutyapti", c: "bg-wait-bg text-wait-ink" },
  paid: { t: "Sotildi", c: "bg-ok-bg text-ok-ink" },
  lost: { t: "Sotilmadi", c: "bg-fill text-slate" },
};

function when(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const now = new Date();
  const mins = Math.round((now - d) / 60000);
  if (mins < 1) return "hozir";
  if (mins < 60) return `${mins} daqiqa oldin`;
  if (mins < 1440) return `${Math.round(mins / 60)} soat oldin`;
  return d.toLocaleDateString("uz-UZ", { day: "numeric", month: "short" });
}

export default function AdminBoard() {
  const [key, setKey] = useState("");
  const [typed, setTyped] = useState("");
  const [orders, setOrders] = useState(null);
  const [devs, setDevs] = useState([]);
  const [totals, setTotals] = useState(null);
  const [subs, setSubs] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [cats, setCats] = useState([]);
  const [tg, setTg] = useState(false);
  const [db, setDb] = useState(true);
  const [store, setStore] = useState("");
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [fresh, setFresh] = useState(null); // yangi ochilgan hisob paroli

  const load = useCallback(async (adminKey) => {
    setError("");
    try {
      const res = await fetch("/api/admin", { cache: "no-store", headers: { "x-admin-key": adminKey } });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setOrders(null);
        setError(
          data.reason === "no-key"
            ? "Serverda ADMIN_KEY qo'yilmagan. .env.local ga qo'shing va serverni qayta ishga tushiring."
            : data.reason === "too-many"
              ? `Juda ko'p xato urinish. ${Math.ceil((data.waitSec || 900) / 60)} daqiqadan keyin qayta urining.`
              : "Kalit to'g'ri kelmadi.",
        );
        return false;
      }
      setOrders(data.orders || []);
      setDevs(data.developers || []);
      setTotals(data.totals || null);
      setSubs(data.submissions || []);
      setCatalog(data.catalog || []);
      setCats(data.categories || []);
      setTg(Boolean(data.telegramReady));
      setDb(Boolean(data.storagePersists));
      setStore(String(data.storageKind || ""));
      return true;
    } catch {
      setError("Server javob bermadi.");
      return false;
    }
  }, []);

  useEffect(() => {
    let saved = "";
    try {
      saved = sessionStorage.getItem(KEY_STORE) || "";
    } catch {
      saved = "";
    }
    if (!saved) return;
    setKey(saved);
    load(saved);
  }, [load]);

  async function unlock(e) {
    e.preventDefault();
    const ok = await load(typed);
    if (!ok) return;
    setKey(typed);
    try {
      sessionStorage.setItem(KEY_STORE, typed);
    } catch {
      // saqlanmasa ham ishlayveradi, faqat har safar qayta kiritiladi
    }
  }

  // Dasturchi hisoblari bilan ishlash
  async function act(payload, tag) {
    setBusy(tag);
    setError("");
    try {
      const res = await fetch("/api/admin", {
        cache: "no-store",
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(
          data.reason === "exists"
            ? "Bunday login allaqachon bor."
            : data.reason === "bad-login"
              ? "Login 3-32 ta kichik harf, raqam, - yoki _ dan iborat bo'lsin."
              : data.reason === "no-name"
                ? "Ismni yozing."
                : "Bajarib bo'lmadi.",
        );
        return null;
      }
      setOrders(data.orders || []);
      setDevs(data.developers || []);
      setTotals(data.totals || null);
      setSubs(data.submissions || []);
      setCatalog(data.catalog || []);
      setCats(data.categories || []);
      setTg(Boolean(data.telegramReady));
      setDb(Boolean(data.storagePersists));
      setStore(String(data.storageKind || ""));
      return data;
    } catch {
      setError("Server javob bermadi.");
      return null;
    } finally {
      setBusy("");
    }
  }

  async function mark(code, status) {
    setBusy(code);
    try {
      const res = await fetch("/api/admin", {
        cache: "no-store",
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ code, status }),
      });
      const data = await res.json();
      if (data.ok) {
        setOrders(data.orders || []);
        setDevs(data.developers || []);
        setTotals(data.totals || null);
        setSubs(data.submissions || []);
        setCatalog(data.catalog || []);
        setCats(data.categories || []);
        setTg(Boolean(data.telegramReady));
        setDb(Boolean(data.storagePersists));
        setStore(String(data.storageKind || ""));
      } else setError("O'zgartirib bo'lmadi.");
    } catch {
      setError("Server javob bermadi.");
    } finally {
      setBusy("");
    }
  }

  // ---------------------------------------------------------------- qulf
  if (!key || orders === null) {
    return (
      <div className="max-w-[460px]">
        <h1 className="mb-3 text-[32px] font-semibold tracking-[-1px]">Panel</h1>
        <p className="mb-7 text-[16px] leading-[1.6] text-muted">
          Davom etish uchun kalitni kiriting. Kalit <code className="rounded bg-fill px-1.5 py-0.5">.env.local</code>{" "}
          faylidagi <code className="rounded bg-fill px-1.5 py-0.5">ADMIN_KEY</code> qiymati.
        </p>
        <form onSubmit={unlock} className="flex flex-wrap gap-3">
          <input
            type="password"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Kalit"
            className="min-w-0 grow rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none focus:border-muted"
          />
          <button
            type="submit"
            className="btn-shine relative overflow-hidden rounded-xl bg-ink px-6 py-3 text-[15px] font-medium text-[#FFFBF4]"
          >
            <span className="relative z-10">Kirish</span>
          </button>
        </form>
        {error && <p className="mt-4 text-[15px] text-bad-ink">{error}</p>}
      </div>
    );
  }

  // ------------------------------------------------------------- ko'rinish
  const paid = orders.filter((o) => o.status === "paid");
  const waiting = orders.filter((o) => o.status === "new");
  const income = paid.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end gap-4">
        <h1 className="grow text-[34px] font-semibold tracking-[-1px]">📊 Umumiy holat</h1>
        <button
          type="button"
          onClick={async () => {
            setSent("");
            setSent("");
            const res = await fetch("/api/admin", {
        cache: "no-store",
              method: "POST",
              headers: { "Content-Type": "application/json", "x-admin-key": key },
              body: JSON.stringify({ action: "report" }),
            });
            const data = await res.json();
            if (data.ok) {
              setSent(
                data.detail
                  ? `✅ Yuborildi, lekin bittasiga yetmadi — ${data.detail}`
                  : "✅ Hisobot Telegramga yuborildi.",
              );
            } else {
              setSent(
                data.reason === "no-token"
                  ? "Token yoki chat id qo'yilmagan. secrets.local.json ni tekshiring."
                  : `Yuborilmadi. Telegram javobi: ${data.detail || data.reason || "noma'lum"}`,
              );
            }
          }}
          disabled={busy === "report"}
          className="rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] font-medium transition-colors duration-200 hover:bg-wash disabled:opacity-60"
        >
          {busy === "report" ? "Yuborilyapti…" : "📤 Hisobot"}
        </button>
        <button
          type="button"
          onClick={async () => {
            setSent("Skrinshotlar tekshirilyapti…");
            const res = await fetch("/api/admin", {
              cache: "no-store",
              method: "POST",
              headers: { "Content-Type": "application/json", "x-admin-key": key },
              body: JSON.stringify({ action: "shots-check" }),
            });
            const d = await res.json();
            if (!d.ok) {
              setSent("Tekshirib bo'lmadi.");
              return;
            }
            const muammo = (d.muammoli || []).map((r) => r.title).join(", ");
            setSent(
              d.takrorlangan && d.takrorlangan.length
                ? `⚠️ ${d.xulosa}. Bir nechta shablonda bir xil rasm — kod tuzatilgandan keyin qayta tekshiring.`
                : muammo
                  ? `${d.yaxshi}/${d.jami} joyida. Rasmi olinmaganlar: ${muammo}`
                  : `✅ ${d.yaxshi}/${d.jami} — hamma skrinshot joyida va har biri o'ziniki.`,
            );
          }}
          className="rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] font-medium transition-colors duration-200 hover:bg-wash"
        >
          🖼 Skrinshotlarni tekshir
        </button>
        <button
          type="button"
          onClick={() => load(key)}
          className="rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] font-medium transition-colors duration-200 hover:bg-wash"
        >
          🔄 Yangilash
        </button>
      </div>

      {totals && (
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["👤 Dasturchilar", String(totals.developers), "ro'yxatdan o'tgan"],
            ["🔥 Shu hafta faol", String(totals.active), "oxirgi 7 kunda kirgan"],
            ["🗂 Katalogdagi sayt", String(totals.templates), "jami sayt"],
            ["👁 Ko'rishlar", String(totals.views), "sayt necha marta ochilgan"],
          ].map(([l, v, h]) => (
            <div key={l} className="rounded-xl border border-line bg-white p-5">
              <div className="mb-2 text-[13px] text-muted">{l}</div>
              <div className="mb-1 text-[26px] font-semibold tabular-nums">{v}</div>
              <div className="text-[12px] text-muted">{h}</div>
            </div>
          ))}
        </div>
      )}

      {totals && totals.waiting > 0 && (
        <div className="mb-4 border-l-[3px] border-wait-ink bg-wait-bg/40 px-6 py-4">
          <span className="text-[15px]">
            {totals.waiting} ta yangi shablon tekshiruvingizni kutyapti.
          </span>
        </div>
      )}

      {totals && totals.unlinked > 0 && (
        <div className="mb-6 border-l-[3px] border-wait-ink bg-wait-bg/40 px-6 py-4">
          <span className="text-[15px]">
            {totals.unlinked} ta dasturchiga shablon kaliti biriktirilmagan — pastdagi
            jadvaldan biriktiring.
          </span>
        </div>
      )}

      <Submissions subs={subs} busy={busy} act={act} />

      <h2 className="mt-16 mb-5 text-[26px] font-semibold tracking-[-0.6px]">Buyurtmalar</h2>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["📩 Jami buyurtma", String(orders.length)],
          ["⏳ Javob kutyapti", String(waiting.length)],
          ["✅ Sotilgan", String(paid.length)],
          ["💰 Tushum", income ? `${formatShort(income)} so'm` : "0"],
        ].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-line bg-white p-5">
            <div className="mb-2 text-[13px] text-muted">{l}</div>
            <div className="text-[26px] font-semibold tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      {sent && <p className="mb-4 text-[15px] text-ok-ink">{sent}</p>}

      {!db && (
        <div className="mb-4 border-l-[3px] border-bad-ink bg-bad-bg/50 px-6 py-4">
          <div className="mb-1 text-[15px] font-medium">⚠️ Baza ulanmagan</div>
          <p className="max-w-[660px] text-[15px] leading-[1.6] text-muted">
            Hamma narsa shu kompyuterdagi <code className="rounded bg-white px-1.5 py-0.5">.data/store.json</code>{" "}
            fayliga yozilyapti. Bu noutbukda ishlash uchun normal. Sayt
            internetga chiqqach, Netlify o'z saqlash xizmatini o'zi yoqadi va
            bu ogohlantirish yo'qoladi.
          </p>
        </div>
      )}

      {db && store && (
        <p className="mb-4 text-[14px] text-muted">
          💾 Ma'lumot{" "}
          {store === "supabase" ? "Supabase bazasida" : "Netlify saqlash xizmatida"}{" "}
          turibdi — saqlanib qoladi.
        </p>
      )}

      {!tg && (
        <div className="mb-6 border-l-[3px] border-wait-ink bg-wait-bg/40 px-6 py-4">
          <span className="text-[15px]">
            🤖 Telegram bot ulanmagan — buyurtma va sotuv xabarlari kelmaydi.{" "}
            <code className="rounded bg-white px-1.5 py-0.5">TELEGRAM_BOT_TOKEN</code> va{" "}
            <code className="rounded bg-white px-1.5 py-0.5">TELEGRAM_CHAT_ID</code> ni
            qo'ying.
          </span>
        </div>
      )}

      {error && <p className="mb-5 text-[15px] text-bad-ink">{error}</p>}

      <Orders orders={orders} busy={busy} mark={mark} act={act} />

      <p className="mt-6 max-w-[660px] text-[15px] leading-[1.6] text-muted">
        &laquo;Sotildi&raquo; bosilganda o'sha saytning sotuvi bittaga oshadi va
        dasturchi panelidagi raqamlar yangilanadi. Mijoz javob bermay qo'ysa
        &laquo;Sotilmadi&raquo; deb belgilang — hisobga kirmaydi. Xato bosilsa
        &laquo;Kutishga qaytarish&raquo; orqaga oladi.
      </p>

      <Catalog items={catalog} cats={cats} busy={busy} act={act} />

      <Developers
        devs={devs}
        busy={busy}
        fresh={fresh}
        setFresh={setFresh}
        act={act}
      />
    </div>
  );
}

// ------------------------------------------------------------- katalog

function Catalog({ items, cats, busy, act }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", price: "", category: "", note: "" });
  const [query, setQuery] = useState("");

  function open(t) {
    setEditing(t.slug);
    setForm({
      title: t.title,
      price: String(t.price || ""),
      category: t.category,
      note: t.note || "",
    });
  }

  async function save(slug) {
    const data = await act(
      {
        action: "template-edit",
        slug,
        title: form.title,
        price: Number(String(form.price).replace(/\D/g, "")),
        category: form.category,
        note: form.note,
      },
      slug,
    );
    if (data) setEditing(null);
  }

  const q = query.trim().toLowerCase();
  const match = (t) =>
    !q ||
    [t.code, t.title, t.developer, t.slug]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));

  const shown = items.filter((t) => !t.deleted && match(t));
  const trashed = items.filter((t) => t.deleted);

  const field =
    "w-full rounded-lg border border-line bg-white px-3 py-2 text-[15px] outline-none focus:border-muted";

  return (
    <section className="mt-16">
      <h2 className="mb-2 text-[26px] font-semibold tracking-[-0.6px]">🗂 Katalogdagi saytlar</h2>
      <p className="mb-5 max-w-[660px] text-[15px] leading-[1.6] text-muted">
        Hamma sayt shu yerda. Mijoz Telegramda to'lagach,
        &laquo;✅ Sotildi&raquo; bosasiz — sotuv hisobga kiradi va dasturchi
        panelida ko'rinadi. Xato bosilsa ↩︎ orqaga oladi. Nomini, narxini va
        izohini ham shu yerdan o'zgartirasiz.
      </p>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="ID, nom yoki dasturchi bo'yicha qidirish"
        className="mb-5 w-full max-w-[420px] rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] outline-none focus:border-muted"
      />

      <div className="overflow-clip rounded-xl border border-line bg-white">
        {shown.map((t) => (
          <div
            key={t.slug}
            className={`border-b border-line p-5 last:border-0 ${t.hidden ? "opacity-60" : ""}`}
          >
            {editing === t.slug ? (
              <div className="flex flex-col gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] text-muted">Nomi</label>
                    <input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className={field}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] text-muted">Narx, so'm</label>
                    <input
                      value={form.price}
                      inputMode="numeric"
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className={field}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] text-muted">Yo'nalish</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className={field}
                  >
                    {cats.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] text-muted">Izoh</label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    className={`${field} resize-none`}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy === t.slug}
                    onClick={() => save(t.slug)}
                    className="rounded-lg bg-ink px-4 py-2.5 text-[14px] font-medium text-[#FFFBF4] disabled:opacity-50"
                  >
                    Saqlash
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium"
                  >
                    Bekor
                  </button>
                  <button
                    type="button"
                    disabled={busy === t.slug}
                    onClick={() => {
                      if (!window.confirm("Bu saytdagi o'zgarishlar bekor qilinsinmi?")) return;
                      act({ action: "template-reset", slug: t.slug }, t.slug);
                      setEditing(null);
                    }}
                    className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium text-muted disabled:opacity-50"
                  >
                    Asl holiga qaytarish
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="h-[52px] w-[70px] shrink-0 overflow-clip rounded-lg border border-line bg-fill">
                  {t.card && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.card} alt="" className="h-full w-full object-cover object-top" />
                  )}
                </div>

                <div className="min-w-0 grow basis-[220px]">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    {t.code && (
                      <span className="rounded bg-fill px-2 py-0.5 text-[13px] tracking-wide">
                        {t.code}
                      </span>
                    )}
                    <span className="text-[17px] font-medium">{t.title}</span>
                    {t.hidden && (
                      <span className="rounded-full bg-fill px-2.5 py-1 text-[13px] text-slate">
                        Yashirilgan
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted">
                    <span>{t.developer || "—"}</span>
                    <span className="font-medium text-ink">{formatPrice(t.price)}</span>
                    <span>👁 {t.views}</span>
                    <span className={t.sales > 0 ? "font-medium text-ok-ink" : ""}>
                      💰 {t.sales} sotuv
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy === t.slug}
                    onClick={() => act({ action: "sale", slug: t.slug, step: 1 }, t.slug)}
                    className="rounded-lg bg-ink px-3.5 py-2 text-[14px] font-medium whitespace-nowrap text-[#FFFBF4] disabled:opacity-50"
                  >
                    ✅ Sotildi
                  </button>
                  {t.sales > 0 && (
                    <button
                      type="button"
                      disabled={busy === t.slug}
                      onClick={() => act({ action: "sale", slug: t.slug, step: -1 }, t.slug)}
                      className="rounded-lg border border-line px-3 py-2 text-[14px] font-medium disabled:opacity-50"
                      title="Xato bosilgan bo'lsa, bittaga kamaytiradi"
                    >
                      ↩︎
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => open(t)}
                    className="rounded-lg border border-line px-3.5 py-2 text-[14px] font-medium"
                  >
                    ✏️ O'zgartirish
                  </button>
                  <button
                    type="button"
                    disabled={busy === t.slug}
                    onClick={() =>
                      act({ action: "template-edit", slug: t.slug, hidden: !t.hidden }, t.slug)
                    }
                    className="rounded-lg border border-line px-3.5 py-2 text-[14px] font-medium disabled:opacity-50"
                  >
                    {t.hidden ? "👁 Qaytarish" : "🙈 Yashirish"}
                  </button>
                  <button
                    type="button"
                    disabled={busy === t.slug}
                    onClick={() => {
                      const msg = t.fromStore
                        ? `${t.title} butunlay o'chirilsinmi?`
                        : `${t.title} o'chirilsinmi? U pastdagi "o'chirilganlar" ro'yxatiga tushadi, kerak bo'lsa qaytarasiz.`;
                      if (!window.confirm(msg)) return;
                      act({ action: "template-remove", slug: t.slug }, t.slug);
                    }}
                    className="rounded-lg border border-line px-3.5 py-2 text-[14px] font-medium text-bad-ink disabled:opacity-50"
                  >
                    🗑 O'chirish
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {trashed.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 text-[17px] font-medium text-muted">
            🗑 O'chirilganlar ({trashed.length})
          </h3>
          <div className="overflow-clip rounded-xl border border-line bg-white">
            {trashed.map((t) => (
              <div
                key={t.slug}
                className="flex flex-wrap items-center gap-4 border-b border-line p-4 last:border-0"
              >
                <span className="grow text-[15px] text-muted">
                  {t.code} {t.title}
                </span>
                <button
                  type="button"
                  disabled={busy === t.slug}
                  onClick={() => act({ action: "template-restore", slug: t.slug }, t.slug)}
                  className="rounded-lg border border-line px-3.5 py-2 text-[14px] font-medium disabled:opacity-50"
                >
                  ↩︎ Qaytarish
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 max-w-[660px] text-[14px] leading-[1.6] text-muted">
        Dasturchilar yuborgan sayt butunlay o'chadi. Kodda yozilgani esa
        o'chirilganlar ro'yxatiga tushadi — istagan payt qaytarasiz.
      </p>
    </section>
  );
}

// ------------------------------------------------------------- buyurtmalar

const FILTERS = [
  { k: "all", t: "Hammasi" },
  { k: "new", t: "Javob kutyapti" },
  { k: "paid", t: "Sotildi" },
  { k: "lost", t: "Sotilmadi" },
];

function Orders({ orders, busy, mark, act }) {
  async function drop(o) {
    const extra =
      o.status === "paid"
        ? "\n\nBu buyurtma \"Sotildi\" deb turibdi. Sotuv soni kamaymaydi. Sinov bo'lsa, avval \"Sotilmadi\" ni bosing."
        : "";
    if (!window.confirm(`${o.code} — ${o.template} o'chirilsinmi? Bu orqaga qaytmaydi.${extra}`)) return;
    await act({ action: "order-remove", codes: [o.code] }, o.code);
  }

  async function dropLost() {
    const codes = orders.filter((o) => o.status === "lost").map((o) => o.code);
    if (!window.confirm(`"Sotilmadi" bo'lgan ${codes.length} ta buyurtma o'chirilsinmi? Bu orqaga qaytmaydi.`)) return;
    await act({ action: "order-remove", codes }, "lost-all");
  }

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = orders.filter((o) => {
    if (filter !== "all" && o.status !== filter) return false;
    if (!q) return true;
    return [o.code, o.template_code, o.template, o.dev_name, o.dev_phone, o.slug]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const counts = {
    all: orders.length,
    new: orders.filter((o) => o.status === "new").length,
    paid: orders.filter((o) => o.status === "paid").length,
    lost: orders.filter((o) => o.status === "lost").length,
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-full border border-line bg-white p-1">
          {FILTERS.map((f) => (
            <button
              key={f.k}
              type="button"
              onClick={() => setFilter(f.k)}
              className={`rounded-full px-4 py-2 text-[14px] font-medium transition-colors duration-200 ${
                filter === f.k ? "bg-ink text-[#FFFBF4]" : "text-muted hover:text-ink"
              }`}
            >
              {f.t} {counts[f.k] > 0 && <span className="opacity-60">{counts[f.k]}</span>}
            </button>
          ))}
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Kod, sayt ID, nom yoki telefon"
          className="min-w-0 grow basis-[240px] rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] outline-none focus:border-muted"
        />

        {counts.lost > 0 && (
          <button
            type="button"
            disabled={busy === "lost-all"}
            onClick={dropLost}
            className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium disabled:opacity-50"
          >
            🧹 Sotilmaganlarni tozalash
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-8">
          <div className="mb-2 text-[17px] font-medium">
            {orders.length === 0 ? "Hali buyurtma yo'q" : "Bunday buyurtma topilmadi"}
          </div>
          <p className="max-w-[560px] text-[15px] leading-[1.6] text-muted">
            {orders.length === 0
              ? "Mijoz sayt sahifasida buyurtma tugmasini bosishi bilan bu yerda kodi bilan paydo bo'ladi — Telegramga xabar ham o'sha payt keladi."
              : "Qidiruvni o'zgartirib ko'ring."}
          </p>
        </div>
      ) : (
        <div className="overflow-clip rounded-xl border border-line bg-white">
          {shown.map((o) => (
            <div key={o.code} className="border-b border-line p-6 last:border-0">
              <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
                <div className="min-w-0 grow basis-[300px]">
                  <div className="mb-2 flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-ink px-2.5 py-1 text-[14px] font-medium text-[#FFFBF4]">
                      {o.code}
                    </span>
                    {o.template_code && (
                      <span className="rounded bg-fill px-2 py-1 text-[13px] tracking-wide">
                        {o.template_code}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-1 text-[13px] whitespace-nowrap ${
                        (statusLabel[o.status] || statusLabel.new).c
                      }`}
                    >
                      {(statusLabel[o.status] || statusLabel.new).t}
                    </span>
                    <span className="text-[13px] text-muted">{when(o.created_at)}</span>
                  </div>

                  <div className="mb-1 text-[19px] font-semibold">{o.template}</div>
                  <div className="text-[15px] text-muted">
                    {o.price ? formatPrice(Number(o.price)) : "narx ko'rsatilmagan"}
                    {o.category ? ` · ${o.category}` : ""}
                  </div>

                  {o.slug && (
                    <a
                      href={`/templates/${o.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-sweep mt-2 inline-block text-[14px]"
                    >
                      Sayt sahifasi
                    </a>
                  )}
                </div>

                <div className="min-w-0 basis-[260px] rounded-xl bg-wash p-4">
                  <div className="mb-2 text-[13px] text-muted">Kimning sayti</div>
                  {o.dev_name ? (
                    <>
                      <div className="mb-1 text-[16px] font-medium">{o.dev_name}</div>
                      {o.dev_phone ? (
                        <a
                          href={telegramPhoneLink(o.dev_phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-sweep text-[15px]"
                        >
                          {formatPhone(o.dev_phone)}
                        </a>
                      ) : (
                        <div className="text-[14px] text-muted">Telefoni yozilmagan</div>
                      )}
                    </>
                  ) : (
                    <div className="text-[14px] text-muted">
                      Dasturchi aniqlanmagan — sayt kodda yozilgan bo'lishi mumkin
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {o.status !== "paid" && (
                  <button
                    type="button"
                    disabled={busy === o.code}
                    onClick={() => mark(o.code, "paid")}
                    className="rounded-lg bg-ink px-4 py-2.5 text-[14px] font-medium text-[#FFFBF4] disabled:opacity-50"
                  >
                    ✅ Sotildi
                  </button>
                )}
                {o.status !== "lost" && (
                  <button
                    type="button"
                    disabled={busy === o.code}
                    onClick={() => mark(o.code, "lost")}
                    className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium disabled:opacity-50"
                  >
                    ✖️ Sotilmadi
                  </button>
                )}
                {o.status !== "new" && (
                  <button
                    type="button"
                    disabled={busy === o.code}
                    onClick={() => mark(o.code, "new")}
                    className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium disabled:opacity-50"
                  >
                    ↩︎ Kutishga qaytarish
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy === o.code}
                  onClick={() => drop(o)}
                  className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium text-[#9B2C2C] disabled:opacity-50"
                >
                  🗑 O'chirish
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------------- yangi shablonlar

function Submissions({ subs, busy, act }) {
  const waiting = subs.filter((t) => t.status === "wait");
  const rest = subs.filter((t) => t.status !== "wait");

  function Row({ t }) {
    return (
      <div className="flex flex-wrap items-start gap-6 border-b border-line p-6 last:border-0">
        <div className="w-full shrink-0 overflow-clip rounded-xl border border-line sm:w-[220px]">
          {t.shots?.card || t.shots?.wide ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={t.shots.card || t.shots.wide}
              alt={t.title}
              className="block aspect-[4/3] w-full object-cover object-top"
            />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center bg-fill px-4 text-center text-[13px] text-muted">
              Skrinshot olinmagan
            </div>
          )}
        </div>

        <div className="min-w-0 grow basis-[260px]">
          <div className="mb-1 flex flex-wrap items-center gap-3">
            <span className="text-[19px] font-semibold">{t.title}</span>
            <span
              className={`rounded-full px-2.5 py-1 text-[13px] whitespace-nowrap ${
                t.status === "wait"
                  ? "bg-wait-bg text-wait-ink"
                  : t.status === "ok"
                    ? "bg-ok-bg text-ok-ink"
                    : "bg-bad-bg text-bad-ink"
              }`}
            >
              {t.status === "wait" ? "Tekshiruvda" : t.status === "ok" ? "Katalogda" : "Rad etilgan"}
            </span>
          </div>

          <div className="mb-3 text-[14px] text-muted">
            {t.developer_name} · {formatPrice(Number(t.price) || 0)} · {when(t.created_at)}
          </div>

          {t.note && (
            <p className="mb-3 max-w-[520px] text-[15px] leading-[1.6] text-slate">{t.note}</p>
          )}

          <a
            href={t.url}
            target="_blank"
            rel="noopener noreferrer"
            className="link-sweep text-[15px] font-medium"
          >
            Saytni ochib ko'rish
          </a>

          <div className="mt-5 flex flex-wrap gap-2">
            {t.status !== "ok" && (
              <button
                type="button"
                disabled={busy === t.slug}
                onClick={() => act({ action: "template-status", slug: t.slug, status: "ok" }, t.slug)}
                className="rounded-lg bg-ink px-4 py-2.5 text-[14px] font-medium text-[#FFFBF4] disabled:opacity-50"
              >
                ✅ Katalogga chiqarish
              </button>
            )}
            {t.status !== "bad" && (
              <button
                type="button"
                disabled={busy === t.slug}
                onClick={() => act({ action: "template-status", slug: t.slug, status: "bad" }, t.slug)}
                className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium disabled:opacity-50"
              >
                ✖️ Rad etish
              </button>
            )}
            <button
              type="button"
              disabled={busy === t.slug}
              onClick={() => {
                if (!window.confirm(`${t.title} o'chirilsinmi? Bu orqaga qaytmaydi.`)) return;
                act({ action: "template-remove", slug: t.slug }, t.slug);
              }}
              className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-medium text-bad-ink disabled:opacity-50"
            >
              O'chirish
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="mt-16">
      <h2 className="mb-2 text-[26px] font-semibold tracking-[-0.6px]">🆕 Yangi saytlar</h2>
      <p className="mb-6 max-w-[660px] text-[15px] leading-[1.6] text-muted">
        Dasturchilar yuborgan saytlar. Saytni ochib ko'ring, ishlayotganiga ishonch
        hosil qiling, keyin katalogga chiqaring.
      </p>

      {subs.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-8">
          <div className="mb-2 text-[17px] font-medium">Hali shablon yuborilmagan</div>
          <p className="max-w-[560px] text-[15px] leading-[1.6] text-muted">
            Dasturchi o'z panelidan Netlify havolasini yuborganda, sayt shu yerda
            skrinshoti bilan paydo bo'ladi.
          </p>
        </div>
      ) : (
        <>
          {waiting.length > 0 && (
            <div className="mb-6 overflow-clip rounded-xl border border-line bg-white">
              {waiting.map((t) => (
                <Row key={t.slug} t={t} />
              ))}
            </div>
          )}
          {rest.length > 0 && (
            <>
              <h3 className="mt-8 mb-3 text-[17px] font-medium text-muted">
                Ko'rib chiqilganlar
              </h3>
              <div className="overflow-clip rounded-xl border border-line bg-white">
                {rest.map((t) => (
                  <Row key={t.slug} t={t} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

// ------------------------------------------------------- dasturchi hisoblari

function Developers({ devs, busy, fresh, setFresh, act }) {
  const [editing, setEditing] = useState(null);
  const [keyValue, setKeyValue] = useState("");

  async function saveKey(phone) {
    const data = await act({ action: "set-key", phone, devKey: keyValue }, phone);
    if (data) {
      setEditing(null);
      setKeyValue("");
    }
  }

  async function reset(phone) {
    const data = await act({ action: "reset-password", phone }, phone);
    if (data) setFresh({ phone: data.phone, password: data.password });
  }

  async function drop(phone, name) {
    if (!window.confirm(`${name} hisobini o'chirasizmi? Bu orqaga qaytmaydi.`)) return;
    await act({ action: "remove-developer", phone }, phone);
  }

  return (
    <section className="mt-16">
      <h2 className="mb-2 text-[26px] font-semibold tracking-[-0.6px]">👤 Dasturchilar</h2>
      <p className="mb-6 max-w-[660px] text-[15px] leading-[1.6] text-muted">
        Bu yerda saytdan ro'yxatdan o'tgan hamma odam ko'rinadi. Yangi odam
        qo'shilganda, unga shablon kalitini biriktirasiz — shundan keyin u o'z
        panelida saytlarini va raqamlarini ko'ra boshlaydi.
      </p>

      {fresh && (
        <div className="mb-6 border-l-[3px] border-ok-ink bg-ok-bg/50 px-6 py-5">
          <div className="mb-2 text-[15px] font-medium">
            {formatPhone(fresh.phone)} uchun yangi parol
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <code className="rounded-lg bg-white px-4 py-2 text-[17px] tracking-wide">
              {fresh.password}
            </code>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(fresh.password)}
              className="rounded-lg border border-line bg-white px-3.5 py-2 text-[14px] font-medium"
            >
              Nusxalash
            </button>
            <button
              type="button"
              onClick={() => setFresh(null)}
              className="text-[14px] text-muted underline"
            >
              Yopish
            </button>
          </div>
          <p className="text-[14px] leading-[1.6] text-muted">
            Bu parol boshqa ko'rsatilmaydi. Telegramdan yuboring — dasturchi kirgach
            o'zgartirib qo'yadi.
          </p>
        </div>
      )}

      {devs.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-8">
          <div className="mb-2 text-[17px] font-medium">Hali hech kim ro'yxatdan o'tmagan</div>
          <p className="max-w-[560px] text-[15px] leading-[1.6] text-muted">
            Dasturchilar <code className="rounded bg-fill px-1.5 py-0.5">/royxat</code>{" "}
            sahifasidan o'zlari qo'shiladi. Birinchi odam qo'shilishi bilan shu
            yerda chiqadi.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr className="border-b border-muted/30">
                {["Ism", "Telefon", "Shablon kaliti", "Saytlari", "Oxirgi kirish", ""].map(
                  (h, i) => (
                    <th
                      key={i}
                      className="p-4 text-left text-[13px] font-medium whitespace-nowrap text-muted"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {devs.map((d) => (
                <tr key={d.phone} className="border-b border-line last:border-0">
                  <th scope="row" className="p-4 text-left text-[15px] font-medium">
                    {d.name}
                  </th>
                  <td className="p-4 text-[15px] whitespace-nowrap">
                    <a
                      href={telegramPhoneLink(d.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-sweep"
                    >
                      {formatPhone(d.phone)}
                    </a>
                  </td>
                  <td className="p-4">
                    {editing === d.phone ? (
                      <div className="flex items-center gap-2">
                        <input
                          value={keyValue}
                          onChange={(e) => setKeyValue(e.target.value)}
                          placeholder="komiljon"
                          className="w-[130px] rounded-lg border border-line px-3 py-1.5 text-[14px] outline-none focus:border-muted"
                        />
                        <button
                          type="button"
                          onClick={() => saveKey(d.phone)}
                          className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-medium text-[#FFFBF4]"
                        >
                          Saqlash
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="text-[13px] text-muted underline"
                        >
                          Bekor
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(d.phone);
                          setKeyValue(d.dev_key || "");
                        }}
                        className="text-[15px]"
                      >
                        {d.dev_key ? (
                          <code className="rounded bg-fill px-2 py-1">{d.dev_key}</code>
                        ) : (
                          <span className="rounded-full bg-wait-bg px-2.5 py-1 text-[13px] text-wait-ink">
                            biriktirilmagan
                          </span>
                        )}
                      </button>
                    )}
                  </td>
                  <td className="p-4 text-[15px] tabular-nums">{d.templates}</td>
                  <td className="p-4 text-[14px] whitespace-nowrap text-muted">
                    {when(d.last_login)}
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy === d.phone}
                        onClick={() => reset(d.phone)}
                        className="rounded-lg border border-line px-3.5 py-2 text-[14px] font-medium whitespace-nowrap disabled:opacity-50"
                      >
                        Yangi parol
                      </button>
                      <button
                        type="button"
                        disabled={busy === d.phone}
                        onClick={() => drop(d.phone, d.name)}
                        className="rounded-lg border border-line px-3.5 py-2 text-[14px] font-medium whitespace-nowrap text-bad-ink disabled:opacity-50"
                      >
                        O'chirish
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-5 max-w-[660px] text-[14px] leading-[1.6] text-muted">
        Shablon kaliti — <code className="rounded bg-fill px-1.5 py-0.5">lib/data.js</code>{" "}
        dagi <code className="rounded bg-fill px-1.5 py-0.5">key</code> qiymati. Hozir
        ikkitasi bor: <code className="rounded bg-fill px-1.5 py-0.5">komiljon</code> va{" "}
        <code className="rounded bg-fill px-1.5 py-0.5">tolibjon</code>. Kalit ustiga
        bosib o'zgartirasiz.
      </p>
    </section>
  );
}
