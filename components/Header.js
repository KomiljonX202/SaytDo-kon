"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SITE_NAME_A, SITE_NAME_B } from "@/lib/config";

const links = [
  { href: "/templates", t: "Katalog" },
  { href: "/dasturchi", t: "Dasturchilar uchun" },
  { href: "/#qanday", t: "Qanday ishlaydi" },
];

export default function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-5">
      <header
        className={`glass pointer-events-auto mx-auto flex max-w-[1180px] items-center gap-4 rounded-2xl px-4 py-3 transition-[box-shadow,background-color] duration-400 sm:gap-6 sm:px-6 ${
          solid ? "glass-solid shadow-[0_10px_34px_rgba(17,18,13,0.1)]" : ""
        }`}
      >
        <Link href="/" className="text-[18px] font-semibold tracking-[-0.2px] whitespace-nowrap">
          {SITE_NAME_A}
          <span className="text-muted">{SITE_NAME_B}</span>
        </Link>

        <nav className="hidden grow gap-7 text-[15px] md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="link-sweep text-muted hover:text-ink">
              {l.t}
            </Link>
          ))}
        </nav>

        <span className="grow md:hidden" />

        <Link
          href="/dasturchi"
          className="btn-shine group relative hidden overflow-hidden rounded-full bg-ink px-5 py-2.5 text-[15px] font-medium text-[#FFFBF4] sm:inline-flex"
        >
          <span className="relative z-10">Website joylash</span>
        </Link>

        <button
          type="button"
          aria-label="Menyu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line md:hidden"
        >
          <span className="relative block h-3 w-4">
            <span
              className={`absolute inset-x-0 h-[1.5px] bg-ink transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`}
            />
            <span
              className={`absolute inset-x-0 h-[1.5px] bg-ink transition-all duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`}
            />
          </span>
        </button>
      </header>

      <div
        className={`glass pointer-events-auto mx-auto mt-2 max-w-[1180px] overflow-hidden rounded-2xl transition-all duration-400 md:hidden ${
          open ? "max-h-72 opacity-100" : "max-h-0 border-0 opacity-0"
        }`}
      >
        <nav className="flex flex-col p-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="rounded-xl px-4 py-3 text-[16px] hover:bg-ink/5"
            >
              {l.t}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
