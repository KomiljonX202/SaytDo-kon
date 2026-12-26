"use client";

import { useEffect } from "react";

// Yumshoq skroll: g'ildirak aylantirilganda sahifa birdan sakramaydi,
// biroz surilib, asta to'xtaydi. Qimmat saytlardagi his shundan keladi.
//
// Muhim: sahifaning haqiqiy skroll holati o'zgaradi (window.scrollTo),
// shuning uchun yopishqoq bloklar, ko'rgazma va gorizontal lenta
// odatdagidek ishlayveradi.
//
// Telefon va planshetga tegmaymiz — u yerda tizimning o'z inersiyasi bor
// va u yaxshiroq.
export default function SmoothScroll() {
  // Shu sahifadagi bo'limga olib boradigan havolalar (#qanday).
  // Manzilda o'sha # allaqachon turgan bo'lsa, Next.js qayta bosilganda
  // sahifani surmaydi. Shuning uchun o'zimiz suramiz — telefonda ham.
  useEffect(() => {
    function onClick(e) {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.("a[href*='#']");
      if (!a || a.target === "_blank") return;
      const to = new URL(a.href, window.location.href);
      if (to.origin !== window.location.origin || to.pathname !== window.location.pathname) return;
      const el = document.getElementById(decodeURIComponent(to.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      if (to.hash !== window.location.hash) window.history.pushState(null, "", to.hash);
      el.scrollIntoView();
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const slow = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canHover || slow) return;

    let target = window.scrollY;
    let running = false;
    let frame = 0;
    // O'zimiz yozgan oxirgi holat. Agar sahifa boshqa yo'l bilan
    // (havola, klaviatura, kod) sursa, farq bo'ladi va biz chekinamiz.
    let written = window.scrollY;

    const limit = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    // Sichqoncha ko'rsatgichi ostida o'zining skrolli bor element bormi?
    // Bo'lsa, aralashmaymiz — masalan admin paneldagi keng jadval.
    function insideScrollable(node) {
      let el = node;
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.scrollHeight > el.clientHeight + 2) {
          const how = getComputedStyle(el).overflowY;
          if (how === "auto" || how === "scroll") return true;
        }
        el = el.parentElement;
      }
      return false;
    }

    // Diqqat: CSS da "scroll-behavior: smooth" turibdi, u havolalar
    // uchun kerak. Lekin u bizning har kadrdagi harakatimizni ham
    // yumshatib, sekinlashtirib yuboradi — shuning uchun bu yerda
    // "instant" deb aniq aytamiz.
    function jump(y) {
      written = y;
      window.scrollTo({ top: y, behavior: "instant" });
    }

    function step() {
      const now = window.scrollY;
      const gap = target - now;

      // Yetib keldik
      if (Math.abs(gap) < 0.5) {
        jump(target);
        running = false;
        return;
      }

      // Har kadrda masofaning bir qismini bosib o'tamiz — oxiriga borib
      // sekinlashadi
      jump(now + gap * 0.14);
      frame = requestAnimationFrame(step);
    }

    function onWheel(e) {
      // Brauzerning o'z ishiga tegmaydigan hollar
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (insideScrollable(e.target)) return;

      e.preventDefault();

      // Ba'zi sichqonchalar "sahifa" birligida xabar beradi
      const delta = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY;

      // Harakat ketayotgan bo'lsa ustiga qo'shamiz, aks holda hozirgi
      // holatdan boshlaymiz
      const from = running ? target : window.scrollY;
      target = Math.min(limit(), Math.max(0, from + delta));

      if (!running) {
        running = true;
        frame = requestAnimationFrame(step);
      }
    }

    // Klaviatura, havola va boshqa yo'l bilan sakralsa, nishonni
    // haqiqiy holatga tenglab qo'yamiz
    function onScroll() {
      if (!running) {
        target = window.scrollY;
        written = window.scrollY;
        return;
      }
      // Sahifani boshqa narsa surdi — o'z harakatimizni to'xtatamiz,
      // aks holda uni orqaga tortib turardik
      if (Math.abs(window.scrollY - written) > 2) {
        cancelAnimationFrame(frame);
        running = false;
        target = window.scrollY;
        written = window.scrollY;
      }
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
