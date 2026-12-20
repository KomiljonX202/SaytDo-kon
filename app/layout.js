import "./globals.css";
import { SITE_NAME } from "@/lib/config";
import ScrollBar from "@/components/ScrollBar";
import SmoothScroll from "@/components/SmoothScroll";

export const metadata = {
  title: `${SITE_NAME} — biznesingiz uchun tayyor sayt`,
  description:
    "Tayyor, ishlab turgan sayt shablonlari: veb ilova, internet do'kon, portfolio, ta'lim va boshqa yo'nalishlar. Dizaynni tanlaysiz — uch kunda to'ldirilgan holda topshiramiz.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <body className="bg-[#FFFBF4] antialiased">
        <ScrollBar />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
