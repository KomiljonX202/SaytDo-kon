import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CatalogBrowser, { CatalogShell } from "@/components/CatalogBrowser";
import { allTemplates } from "@/lib/catalog";

import { SITE_NAME } from "@/lib/config";

export const metadata = {
  title: `Katalog — ${SITE_NAME}`,
};

// Sahifa CDN da tayyor turadi, bir daqiqada bir marta yangilanadi.
// Shablon tasdiqlanganda admin paneli uni darhol yangilaydi.
export const revalidate = 60;

export default async function Catalog() {
  const everything = await allTemplates();

  return (
    <>
      <Header />
      {/* Kutish holatida to'liq ro'yxat chiziladi — shu HTML saqlanadi,
          shuning uchun Google hamma shablonni ko'radi. Brauzer ochilgach
          manzildagi yo'nalish bo'yicha saralanadi. */}
      <Suspense fallback={<CatalogShell templates={everything} />}>
        <CatalogBrowser templates={everything} />
      </Suspense>
      <Footer />
    </>
  );
}
