import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CatalogBrowser from "@/components/CatalogBrowser";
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
      <Suspense fallback={<div className="min-h-screen" />}>
        <CatalogBrowser templates={everything} />
      </Suspense>
      <Footer />
    </>
  );
}
