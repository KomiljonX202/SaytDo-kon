"use client";

import { useState } from "react";
import Btn from "./Btn";
import { telegramOrderLink } from "@/lib/format";

// Bosilganda:
// 1) server takrorlanmaydigan buyurtma kodi yaratadi va sizga Telegramda yozadi
// 2) mijozning Telegrami ochiladi, xabar o'sha kod bilan to'ldirilgan holda
//
// Shuning uchun siz mijozdan oldin xabardor bo'lasiz.
export default function OrderButton({ username, template,
  templateCode, category, price, slug }) {
  const [busy, setBusy] = useState(false);

  async function go() {
    if (busy) return;
    setBusy(true);

    // Oynani darhol ochamiz, aks holda brauzer bloklaydi.
    const win = window.open("", "_blank");

    let code = null;
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template, templateCode, category, price, slug }),
      });
      const data = await res.json();
      code = data.code || null;
    } catch {
      // Server javob bermasa ham mijozni to'xtatmaymiz.
    }

    const link = telegramOrderLink(username, code, template, templateCode);
    if (win) win.location.href = link;
    else window.location.href = link;

    setBusy(false);
  }

  return (
    <Btn variant="solid" arrow onClick={go} className="mb-2.5 w-full" aria-busy={busy}>
      {busy ? "Ochilmoqda…" : "Telegramda buyurtma berish"}
    </Btn>
  );
}
