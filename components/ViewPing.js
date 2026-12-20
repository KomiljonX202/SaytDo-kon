"use client";

import { useEffect } from "react";

// Shablon sahifasi ochilganda ko'rishni bir marta sanaydi.
// Bitta brauzer sessiyasida bitta shablon bir martagina hisoblanadi,
// shuning uchun sahifani yangilayverish raqamni shishirmaydi.
export default function ViewPing({ slug }) {
  useEffect(() => {
    if (!slug) return;

    const key = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // sessionStorage yopiq bo'lsa ham sanaymiz, shunchaki takrorlanishi mumkin
    }

    const timer = setTimeout(() => {
      fetch("/api/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
        keepalive: true,
      }).catch(() => {});
    }, 1200); // darhol yopib ketganlar sanalmasin

    return () => clearTimeout(timer);
  }, [slug]);

  return null;
}
