"use client";

import { useEffect, useRef, useState } from "react";

// Dasturchi havolani qo'yib "Tayyor"ni bosadi.
// Tizim saytni ochadi, skrinshotlarni oladi va kartochkani to'ldiradi.
//
// Avval /api/shot skrinshotlarni oladi, keyin /api/templates shablonni
// "tekshiruvda" holatida saqlaydi. Admin tasdiqlagach katalogga chiqadi.

const STEPS = [
  { k: "check", t: "Havola tekshirilmoqda", d: "Sayt ochilyaptimi, javob beryaptimi" },
  { k: "desktop", t: "Kompyuter ko'rinishi olinmoqda", d: "1440 × 900, to'liq sahifa" },
  { k: "inner", t: "Ichki qismlar olinmoqda", d: "Uchta kadr, pastga aylantirib" },
  { k: "mobile", t: "Telefon ko'rinishi olinmoqda", d: "390 × 844" },
  { k: "card", t: "Kartochka to'ldirilmoqda", d: "Muqova tanlanmoqda, rang olinmoqda" },
];

export default function SubmitForm({ categories }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [cat, setCat] = useState(categories[0]?.slug || "");
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(null);
  const [phase, setPhase] = useState("idle"); // idle | working | done
  const [step, setStep] = useState(-1);
  const [error, setError] = useState("");
  const [shots, setShots] = useState(null);
  const [features, setFeatures] = useState([]);
  const [ai, setAi] = useState("idle"); // idle | working | done | fail
  const [aiNote, setAiNote] = useState("");
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Havoladan nom, izoh va yo'nalishni AI to'ldiradi
  async function fillWithAi() {
    const link = url.trim();
    if (!/^https:\/\/.+\..+/.test(link)) {
      setAiNote("Avval to'liq havolani yozing — https:// bilan boshlansin.");
      setAi("fail");
      return;
    }

    setAi("working");
    setAiNote("");
    try {
      const res = await fetch("/api/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: link }),
      });
      const data = await res.json();

      if (!data.ok) {
        setAi("fail");
        setAiNote(
          data.reason === "site-down"
            ? "Sayt javob bermadi. Havolani tekshiring yoki qo'lda to'ldiring."
            : data.reason === "too-many"
              ? "Juda ko'p urinish bo'ldi. Bir ozdan keyin qaytadan urinib ko'ring."
            : data.reason === "no-key"
              ? "AI hali ulanmagan. Qo'lda to'ldiring."
              : data.reason === "timeout"
                ? "Javob kechikdi. Qaytadan urinib ko'ring."
                : "To'ldirib bo'lmadi. Qo'lda yozsangiz ham bo'ladi.",
        );
        return;
      }

      if (data.title) setTitle(data.title);
      if (data.note) setNote(data.note);
      if (data.category) setCat(data.category);
      setFeatures(Array.isArray(data.features) ? data.features : []);
      setAi("done");
      setAiNote("To'ldirildi — o'qib chiqing, kerak bo'lsa o'zgartiring.");
    } catch {
      setAi("fail");
      setAiNote("Server javob bermadi.");
    }
  }

  async function start(e) {
    e.preventDefault();
    if (!url.trim()) return setError("Netlify havolasini kiriting");
    if (!/^https?:\/\/.+\..+/.test(url.trim())) return setError("Havola to'liq emas, https:// bilan boshlang");
    if (!title.trim()) return setError("Shablon nomini kiriting");
    if (!price.trim()) return setError("Narxni kiriting");

    setError("");
    setPhase("working");
    setStep(0);
    setShots(null);
    timers.current.forEach(clearTimeout);

    // Bosqichlar ko'rinib tursin, so'rov esa orqa fonda ketadi.
    timers.current = STEPS.slice(0, -1).map((_, i) =>
      setTimeout(() => setStep(i + 1), (i + 1) * 900),
    );

    let got = null;
    try {
      const res = await fetch("/api/shot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (data.ok) got = data.shots;
    } catch {
      // Xizmat javob bermasa, namuna rejimida davom etamiz.
    }

    // Skrinshotlar olingach, shablonni saqlaymiz
    let result = null;
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          url: url.trim(),
          category: cat,
          price: Number(price.replace(/\D/g, "")),
          note: note.trim(),
          features,
          shots: got,
        }),
      });
      result = await res.json();
    } catch {
      result = { ok: false, reason: "network" };
    }

    timers.current.forEach(clearTimeout);
    setShots(got);
    setStep(STEPS.length);

    if (!result || !result.ok) {
      setPhase("idle");
      setStep(-1);
      setError(
        result?.reason === "bad-price"
          ? "Narx juda kichik — kamida 100 000 so'm yozing."
          : result?.reason === "bad-url"
            ? "Havola https:// bilan boshlanishi kerak."
            : result?.reason === "no-session"
              ? "Sessiya tugagan. Sahifani yangilab, qaytadan kiring."
              : "Saqlab bo'lmadi. Qaytadan urinib ko'ring.",
      );
      return;
    }

    setSaved(result);
    setPhase("done");
  }

  function reset() {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
    setStep(-1);
    setShots(null);
    setSaved(null);
    setUrl("");
    setTitle("");
    setPrice("");
    setNote("");
    setFeatures([]);
    setAi("idle");
    setAiNote("");
  }

  const field =
    "w-full rounded-lg border border-line bg-white px-4 py-3.5 text-[15px] outline-none transition-colors focus:border-muted";

  return (
    <div className="rounded-2xl border border-line bg-white p-7 sm:p-10">
      {phase === "idle" && (
        <form onSubmit={start}>
          <h2 className="mb-1.5 text-[22px] font-semibold">Yangi shablon joylash</h2>
          <p className="mb-7 text-[15px] text-muted">
            Skrinshot yuklamaysiz — havolani qo'ysangiz, tizim o'zi oladi.
          </p>

          <label className="mb-2 block text-[13px] font-medium text-muted" htmlFor="url">
            Netlify havolasi
          </label>
          <input
            id="url"
            className={`${field} mb-3`}
            placeholder="https://mening-saytim.netlify.app"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />

          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={fillWithAi}
              disabled={ai === "working" || phase === "working"}
              className="rounded-full border border-line px-5 py-2.5 text-[14px] font-medium transition-colors duration-200 hover:border-muted disabled:opacity-60"
            >
              {ai === "working" ? "Sayt o'qilyapti…" : "Havoladan to'ldirish"}
            </button>
            <span className="text-[13px] text-muted">
              Pastdagi maydonlarni sayt matniga qarab o'zi to'ldiradi
            </span>
          </div>

          {aiNote && (
            <p
              className={`mb-5 text-[14px] ${ai === "fail" ? "text-bad-ink" : "text-ok-ink"}`}
            >
              {aiNote}
            </p>
          )}

          <div className="mb-5 grid gap-5 sm:grid-cols-3">
            <div>
              <label className="mb-2 block text-[13px] font-medium text-muted" htmlFor="title">
                Shablon nomi
              </label>
              <input
                id="title"
                className={field}
                placeholder="Obyekt"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-2 block text-[13px] font-medium text-muted" htmlFor="cat">
                Yo'nalish
              </label>
              <select
                id="cat"
                className={field}
                value={cat}
                onChange={(e) => setCat(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-[13px] font-medium text-muted" htmlFor="price">
                Narx, so'm
              </label>
              <input
                id="price"
                className={field}
                placeholder="2400000"
                inputMode="numeric"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>

          <label className="mb-2 block text-[13px] font-medium text-muted" htmlFor="note">
            Qisqa izoh
          </label>
          <textarea
            id="note"
            rows={2}
            maxLength={300}
            className={`${field} mb-5 resize-none`}
            placeholder="Sayt nima qiladi, kimga mos — bir-ikki gap"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          {features.length > 0 && (
            <div className="mb-5">
              <div className="mb-2 text-[13px] font-medium text-muted">
                Topilgan xususiyatlar
              </div>
              <div className="flex flex-wrap gap-2">
                {features.map((f) => (
                  <span
                    key={f}
                    className="flex items-center gap-2 rounded-full bg-fill px-3 py-1.5 text-[14px]"
                  >
                    {f}
                    <button
                      type="button"
                      onClick={() => setFeatures(features.filter((x) => x !== f))}
                      className="text-muted transition-colors hover:text-ink"
                      aria-label={`${f} ni olib tashlash`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && <p className="mb-4 text-[14px] text-bad-ink">{error}</p>}

          <button
            type="submit"
            className="rounded-full bg-ink px-8 py-4 text-base font-medium text-[#FFFBF4] transition-transform hover:-translate-y-0.5"
          >
            Tayyor
          </button>
        </form>
      )}

      {phase !== "idle" && (
        <div>
          <h2 className="mb-1.5 text-[22px] font-semibold">
            {phase === "done" ? "Tayyor" : "Tayyorlanmoqda"}
          </h2>
          <p className="mb-8 text-[15px] text-muted">
            {phase === "done"
              ? shots
                ? "Skrinshotlar olindi. Shablon tekshiruvga yuborildi."
                : "Shablon tekshiruvga yuborildi. Skrinshotlarni keyin qo'shamiz."
              : url}
          </p>

          <ol className="mb-8 space-y-4">
            {STEPS.map((s, i) => {
              const state = step > i ? "done" : step === i ? "now" : "next";
              return (
                <li key={s.k} className="flex items-start gap-4">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[12px] ${
                      state === "done"
                        ? "border-ok-ink bg-ok-bg text-ok-ink"
                        : state === "now"
                          ? "border-ink bg-ink text-[#FFFBF4]"
                          : "border-line text-muted"
                    }`}
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <span>
                    <span
                      className={`block text-[15px] ${state === "next" ? "text-muted" : "font-medium"}`}
                    >
                      {s.t}
                    </span>
                    <span className="block text-[13px] text-muted">{s.d}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          {phase === "done" && (
            <div className="mb-7 overflow-clip rounded-xl border border-line">
              {shots ? (
                <img
                  src={shots.wide}
                  alt={`${title} skrinshoti`}
                  className="block aspect-[4/3] w-full object-cover object-top"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-fill px-6 text-center text-[13px] text-muted">
                  Skrinshot xizmati ulanmagan — kalit qo'yilgach, bu yerda haqiqiy rasm chiqadi
                </div>
              )}
              <div className="p-4">
                <div className="mb-1 text-xs text-muted">
                  {categories.find((c) => c.slug === cat)?.name}
                </div>
                <div className="mb-3 text-[17px] font-medium">{title}</div>
                <div className="text-[16px] font-semibold text-accent">
                  {price.replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so'm
                </div>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="mb-7 border-l-[3px] border-ok-ink bg-ok-bg/50 px-6 py-5">
              <div className="mb-1.5 text-[15px] font-medium">Tekshiruvga yuborildi</div>
              <p className="max-w-[560px] text-[15px] leading-[1.6] text-muted">
                Shablon saqlandi. Ko'rib chiqilgandan keyin katalogga chiqadi va
                sotuvga tushadi — holatini shu sahifadagi jadvaldan kuzatib turasiz.
                {saved?.devKeyMissing &&
                  " Hisobingizga shablon kaliti hali biriktirilmagan, shuni ham to'g'rilaymiz."}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={reset}
            className="rounded-full border border-line px-7 py-3.5 text-[15px] font-medium transition-colors hover:border-muted"
          >
            {phase === "done" ? "Yana bitta joylash" : "Bekor qilish"}
          </button>
        </div>
      )}
    </div>
  );
}
