import Link from "next/link";
import { SITE_NAME, TELEGRAM_USERNAME } from "@/lib/config";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-7 gap-y-3 px-6 py-9 text-sm text-muted sm:px-12">
        <span className="grow">
          {SITE_NAME} — tayyor saytlar bozori · {year}
        </span>

        <Link href="/templates" className="link-sweep transition-colors hover:text-ink">
          Katalog
        </Link>

        <Link href="/royxat" className="link-sweep transition-colors hover:text-ink">
          Dasturchilar uchun
        </Link>

        <a
          href={`https://t.me/${TELEGRAM_USERNAME}`}
          target="_blank"
          rel="noopener noreferrer"
          className="link-sweep transition-colors hover:text-ink"
        >
          Telegram
        </a>

        <Link href="/shartlar" className="link-sweep transition-colors hover:text-ink">
          Shartlar
        </Link>
      </div>
    </footer>
  );
}
