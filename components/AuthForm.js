"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { isPhone } from "@/lib/phone";

const messages = {
  "no-secret": "Serverda AUTH_SECRET qo'yilmagan. Sayt egasiga ayting.",
  "bad-name": "Ismingizni to'liq yozing.",
  "bad-phone": "Telefon raqam to'liq emas. Masalan: 90 123 45 67",
  short: "Parol kamida 8 ta belgidan iborat bo'lsin.",
  mismatch: "Ikkala parol bir xil emas.",
  exists: "Bu raqam allaqachon ro'yxatdan o'tgan. Kiring yoki boshqa raqam yozing.",
  wrong: "Telefon raqam yoki parol to'g'ri kelmadi.",
};

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[14px] text-muted">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none transition-colors duration-200 focus:border-muted";

export default function AuthForm({ mode }) {
  const router = useRouter();
  const register = mode === "register";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();

    // Serverga bormasdan oldin oddiy tekshiruvlar
    if (register) {
      if (name.trim().length < 2) return setError(messages["bad-name"]);
      if (!isPhone(phone)) return setError(messages["bad-phone"]);
      if (password.length < 8) return setError(messages.short);
      if (password !== repeat) return setError(messages.mismatch);
    }

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          register
            ? { action: "register", name, phone, password, repeat }
            : { phone, password },
        ),
      });
      const data = await res.json();
      if (data.ok) {
        router.push("/dasturchi");
        router.refresh();
        return;
      }
      setError(messages[data.reason] || "Bajarib bo'lmadi. Qaytadan urinib ko'ring.");
    } catch {
      setError("Server javob bermadi. Qaytadan urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {register && (
        <Field id="name" label="Ism familiya" hint="Haqiqiy ismingiz — mijozlar shuni ko'radi">
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder="Komiljon Rahimov"
            className={inputClass}
          />
        </Field>
      )}

      <Field
        id="phone"
        label="Telefon raqam"
        hint={register ? "Telegramda shu raqam orqali bog'lanamiz" : undefined}
      >
        <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 transition-colors duration-200 focus-within:border-muted">
          <span className="shrink-0 text-[16px] text-muted">+998</span>
          <input
            id="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            inputMode="tel"
            placeholder="90 123 45 67"
            className="w-full min-w-0 bg-transparent py-3 text-[16px] outline-none"
          />
        </div>
      </Field>

      <Field id="password" label="Parol" hint={register ? "Kamida 8 ta belgi" : undefined}>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={register ? "new-password" : "current-password"}
          className={inputClass}
        />
      </Field>

      {register && (
        <Field id="repeat" label="Parolni qayta yozing">
          <input
            id="repeat"
            type="password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            autoComplete="new-password"
            className={inputClass}
          />
        </Field>
      )}

      <button
        type="submit"
        disabled={busy}
        className="btn-shine relative mt-1 overflow-hidden rounded-xl bg-ink px-6 py-3.5 text-[16px] font-medium text-[#FFFBF4] disabled:opacity-60"
      >
        <span className="relative z-10">
          {busy ? "Tekshirilyapti…" : register ? "Ro'yxatdan o'tish" : "Kirish"}
        </span>
      </button>

      {error && <p className="text-[15px] text-bad-ink">{error}</p>}
    </form>
  );
}
