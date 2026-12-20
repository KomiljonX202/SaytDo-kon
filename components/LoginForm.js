"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (data.ok) {
        router.push("/dasturchi");
        router.refresh();
        return;
      }
      setError(
        data.reason === "no-secret"
          ? "Serverda AUTH_SECRET qo'yilmagan. Sayt egasiga ayting."
          : "Login yoki parol to'g'ri kelmadi.",
      );
    } catch {
      setError("Server javob bermadi. Qaytadan urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <label htmlFor="login" className="mb-2 block text-[14px] text-muted">
          Login
        </label>
        <input
          id="login"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          autoComplete="username"
          className="w-full rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none transition-colors duration-200 focus:border-muted"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-2 block text-[14px] text-muted">
          Parol
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          className="w-full rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none transition-colors duration-200 focus:border-muted"
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        className="btn-shine relative mt-1 overflow-hidden rounded-xl bg-ink px-6 py-3.5 text-[16px] font-medium text-[#FFFBF4] disabled:opacity-60"
      >
        <span className="relative z-10">{busy ? "Tekshirilyapti…" : "Kirish"}</span>
      </button>

      {error && <p className="text-[15px] text-bad-ink">{error}</p>}
    </form>
  );
}
