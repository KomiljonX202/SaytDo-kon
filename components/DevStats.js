"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Counter from "@/components/Counter";
import { formatPrice, formatShort } from "@/lib/format";
import { formatPhone } from "@/lib/phone";

// Ko'rinishga kirganda true bo'ladigan kichik yordamchi.
function useInView(threshold = 0.25) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(el);
          setSeen(true);
        });
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, seen];
}

// Shablonlar bo'yicha sotuv — ustunlar o'sib chiqadi
function Bars({ rows, peak }) {
  const [ref, seen] = useInView(0.2);

  return (
    <div ref={ref} className="flex flex-col gap-4">
      {rows.map((row, i) => (
        <div key={row.slug} className="flex items-center gap-4">
          <div className="w-[92px] shrink-0 truncate text-[14px] text-muted sm:w-[150px]">
            {row.title}
          </div>
          <div className="relative h-8 grow overflow-hidden rounded-lg bg-fill">
            <div
              className="bar-fill absolute inset-y-0 left-0 rounded-lg"
              style={{
                width: seen ? `${Math.max(row.sales / peak, 0.015) * 100}%` : "0%",
                transitionDelay: `${i * 90}ms`,
              }}
            />
            <span
              className={`absolute inset-y-0 right-3 flex items-center text-[13px] font-medium transition-opacity duration-500 ${
                seen ? "opacity-100" : "opacity-0"
              }`}
              style={{ transitionDelay: `${i * 90 + 400}ms` }}
            >
              {row.sales} ta
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// Sotilgan / turibdi — bitta chiziqda
function SplitBar({ sold, idle }) {
  const [ref, seen] = useInView(0.3);
  const total = Math.max(1, sold + idle);

  return (
    <div ref={ref}>
      <div className="mb-3 flex h-3 overflow-hidden rounded-full bg-fill">
        <div
          className="h-full rounded-full bg-ink transition-[width] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: seen ? `${(sold / total) * 100}%` : "0%" }}
        />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-[14px]">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-ink" />
          {sold} ta sotilgan
        </span>
        <span className="flex items-center gap-2 text-muted">
          <span className="h-2 w-2 rounded-full bg-line" />
          {idle} ta hali turibdi
        </span>
      </div>
    </div>
  );
}

// Hisob qatori: kim kirgan, parolni o'zgartirish va chiqish
function AccountBar({ account }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);

  async function change(e) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/auth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next }),
      });
      const data = await res.json();
      if (data.ok) {
        setNote({ ok: true, text: "Parol o'zgartirildi." });
        setCurrent("");
        setNext("");
        setOpen(false);
      } else {
        setNote({
          ok: false,
          text:
            data.reason === "short"
              ? "Yangi parol kamida 8 ta belgidan iborat bo'lsin."
              : "Hozirgi parol to'g'ri kelmadi.",
        });
      }
    } catch {
      setNote({ ok: false, text: "Server javob bermadi." });
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    await fetch("/api/auth", { method: "DELETE" }).catch(() => {});
    window.location.href = "/kirish";
  }

  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white px-5 py-4">
        <div className="grow">
          <div className="text-[15px] font-medium">{account.name}</div>
          <div className="text-[13px] text-muted">{formatPhone(account.phone)}</div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-xl border border-line px-4 py-2.5 text-[14px] font-medium transition-colors duration-200 hover:bg-wash"
        >
          Parolni o'zgartirish
        </button>
        <button
          type="button"
          onClick={leave}
          className="rounded-xl bg-ink px-4 py-2.5 text-[14px] font-medium text-[#FFFBF4]"
        >
          Chiqish
        </button>
      </div>

      {open && (
        <form
          onSubmit={change}
          className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-wash px-5 py-4"
        >
          <div className="min-w-0 grow basis-[200px]">
            <label htmlFor="cur" className="mb-1.5 block text-[13px] text-muted">
              Hozirgi parol
            </label>
            <input
              id="cur"
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] outline-none focus:border-muted"
            />
          </div>
          <div className="min-w-0 grow basis-[200px]">
            <label htmlFor="new" className="mb-1.5 block text-[13px] text-muted">
              Yangi parol
            </label>
            <input
              id="new"
              type="password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] outline-none focus:border-muted"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-ink px-5 py-2.5 text-[14px] font-medium text-[#FFFBF4] disabled:opacity-60"
          >
            Saqlash
          </button>
        </form>
      )}

      {note && (
        <p className={`mt-3 text-[15px] ${note.ok ? "text-ok-ink" : "text-bad-ink"}`}>
          {note.text}
        </p>
      )}
    </div>
  );
}

const statusBadge = {
  ok: { t: "Katalogda", c: "bg-ok-bg text-ok-ink" },
  wait: { t: "Tekshiruvda", c: "bg-wait-bg text-wait-ink" },
  bad: { t: "Rad etilgan", c: "bg-bad-bg text-bad-ink" },
};

export default function DevStats({ data, account }) {
  const s = data;

  return (
    <div>
      <AccountBar account={account} />

      {/* Katta raqamlar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Joylangan shablon", to: s.total, suffix: "", hint: "katalogda turibdi" },
          { label: "Jami sotuv", to: s.sales, suffix: "", hint: "barcha vaqt uchun" },
          {
            label: "Ko'rishlar",
            to: s.views,
            suffix: "",
            hint: `${s.conversion.toFixed(1)}% xarid bilan tugagan`,
          },
          {
            label: "Qo'lga tegadi",
            to: null,
            money: s.payout,
            hint: `${formatPrice(s.revenue)} savdodan`,
          },
        ].map((card, i) => (
          <div
            key={card.label}
            className="anim-rise rounded-2xl border border-line bg-white p-6"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <div className="mb-5 text-[13px] text-muted">{card.label}</div>
            <div className="mb-1.5 text-[34px] leading-none font-semibold tracking-[-1px]">
              {card.money != null ? (
                <>
                  {formatShort(card.money)}{" "}
                  <span className="text-[18px] font-normal text-muted">so'm</span>
                </>
              ) : (
                <Counter to={card.to} suffix={card.suffix} />
              )}
            </div>
            <div className="text-[13px] text-muted">{card.hint}</div>
          </div>
        ))}
      </div>

      {/* Diagramma + hisob-kitob */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="rounded-2xl border border-line bg-white p-7">
          <h3 className="mb-6 text-[17px] font-semibold">Qaysi shablon qancha sotildi</h3>
          {s.sales > 0 ? (
            <Bars rows={s.rows} peak={s.peak} />
          ) : (
            <p className="max-w-[420px] text-[15px] leading-[1.7] text-muted">
              Hali birorta sotuv yo'q. Birinchi buyurtma to'langach, shu yerda
              shablonlar bo'yicha ustunlar chiqadi.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-line bg-white p-7">
            <h3 className="mb-5 text-[17px] font-semibold">Holat</h3>
            <SplitBar sold={s.sold} idle={s.idle} />
          </div>

          <div className="grow rounded-2xl border border-line bg-ink p-7 text-[#FFFBF4]">
            <h3 className="mb-5 text-[17px] font-semibold">Hisob-kitob</h3>
            <dl className="flex flex-col gap-3 text-[15px]">
              <div className="flex justify-between gap-4">
                <dt className="text-mist">Jami savdo</dt>
                <dd className="tabular-nums">{formatPrice(s.revenue)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-mist">Platforma ulushi ({s.platformPct}%)</dt>
                <dd className="tabular-nums text-mist">
                  {s.revenue > 0 ? "−" : ""}
                  {formatPrice(s.revenue - s.payout)}
                </dd>
              </div>
              <div className="mt-2 flex justify-between gap-4 border-t border-white/15 pt-4 text-[18px] font-semibold">
                <dt>Sizga</dt>
                <dd className="tabular-nums">{formatPrice(s.payout)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Eng yaxshi natija */}
      {s.best && s.best.sales > 0 && (
        <div className="mt-6 overflow-clip rounded-2xl border border-line bg-wash">
          <div className="flex flex-wrap items-center gap-8 p-7">
            <div className="min-w-0 grow basis-[280px]">
              <div className="mb-2 text-[13px] text-muted">Eng ko'p sotilgani</div>
              <h3 className="mb-2 text-[26px] font-semibold tracking-[-0.6px]">
                {s.best.title}
              </h3>
              <p className="mb-4 max-w-[420px] text-[15px] leading-[1.6] text-muted">
                {s.best.sales} marta sotilgan, {formatPrice(s.best.price * s.best.sales)}{" "}
                savdo qilgan. Bir marta yozilgan sayt shuncha marta pul keltirgan.
              </p>
              <Link
                href={`/templates/${s.best.slug}`}
                className="link-sweep text-[15px] font-medium"
              >
                Kartochkasini ochish
              </Link>
            </div>
            <div className="w-full shrink-0 overflow-clip rounded-xl border border-line sm:w-[300px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.best.card}
                alt={s.best.title}
                className="block h-auto w-full"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      )}

      {/* Jadval */}
      <h2 className="mt-16 mb-5 text-[22px] font-semibold">Mening shablonlarim</h2>
      {s.rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-8">
          <div className="mb-2 text-[17px] font-medium">Ro'yxat hali bo'sh</div>
          <p className="max-w-[560px] text-[15px] leading-[1.6] text-muted">
            Birinchi saytingizni joylashingiz bilan u shu yerda chiqadi — ko'rish va
            sotuv raqamlari bilan birga.
          </p>
        </div>
      ) : (
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr className="border-b border-muted/30">
              {["Shablon", "Yo'nalish", "Narx", "Ko'rish", "Sotuv", "Daromad", "Holat"].map(
                (h) => (
                  <th
                    key={h}
                    className="p-4 text-left text-[13px] font-medium whitespace-nowrap text-muted"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {s.rows.map((row) => (
              <tr key={row.slug} className="border-b border-line transition-colors duration-200 last:border-0 hover:bg-wash">
                <th scope="row" className="p-4 text-left text-[15px] font-medium">
                  {row.pending ? (
                    row.title
                  ) : (
                    <Link href={`/templates/${row.slug}`} className="link-sweep">
                      {row.title}
                    </Link>
                  )}
                </th>
                <td className="p-4 text-[15px] whitespace-nowrap text-muted">{row.categoryName}</td>
                <td className="p-4 text-[15px] whitespace-nowrap tabular-nums">
                  {formatPrice(row.price)}
                </td>
                <td className="p-4 text-[15px] tabular-nums text-muted">
                  {row.pending ? "—" : row.views}
                </td>
                <td className="p-4 text-[15px] tabular-nums">{row.pending ? "—" : row.sales}</td>
                <td className="p-4 text-[15px] whitespace-nowrap tabular-nums">
                  {row.sales ? formatShort(row.sales * row.price) + " so'm" : "—"}
                </td>
                <td className="p-4">
                  <span
                    className={`inline-block rounded-full px-2.5 py-1 text-[13px] whitespace-nowrap ${
                      statusBadge[row.status].c
                    }`}
                  >
                    {statusBadge[row.status].t}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {/* Hali sotilmaganlari */}
      {s.idleItems.length > 0 && s.sales > 0 && (
        <div className="mt-5 border-l-[3px] border-wait-ink bg-wait-bg/40 px-6 py-5">
          <div className="mb-1.5 text-[15px] font-medium">
            {s.idleItems.map((t) => t.title).join(", ")} — hali sotilmagan
          </div>
          <p className="max-w-[640px] text-[15px] leading-[1.6] text-muted">
            Ko'rishlar bor, lekin xarid yo'q. Odatda narx yoki kartochkadagi matn sabab
            bo'ladi. Skrinshotlarni yangilab, tavsifni qisqartirib ko'ring.
          </p>
        </div>
      )}

      {s.sales === 0 && (
        <div className="mt-5 border-l-[3px] border-line bg-wash px-6 py-5">
          <div className="mb-1.5 text-[15px] font-medium">Hisob noldan boshlandi</div>
          <p className="max-w-[640px] text-[15px] leading-[1.6] text-muted">
            Ko'rishlar sayt ochilgan paytdan sanaladi. Sotuv esa buyurtma
            to'langandan keyin qo'lda tasdiqlanadi — shundan keyin bu yerdagi
            raqamlar o'sa boshlaydi.
          </p>
        </div>
      )}
    </div>
  );
}
