import Footer from "@/components/Footer";
import AdminBoard from "@/components/AdminBoard";
import { getTemplates } from "@/lib/data";
import { SITE_NAME, SITE_NAME_A, SITE_NAME_B } from "@/lib/config";

// Yashirin panel. Hech bir sahifada bu yerga havola yo'q —
// faqat manzilni bilgan odam kiradi. Manzilni o'zgartirish uchun
// shu papkaning nomini almashtirasiz: app/komiljon -> app/<yangi-nom>
//
// Ustiga ADMIN_KEY qulfi qo'yilgan: manzilni bilgan odam ham kalitsiz
// hech narsani o'zgartira olmaydi.
export const metadata = {
  title: `Panel — ${SITE_NAME}`,
  robots: { index: false, follow: false },
};

export default function Panel() {
  const total = getTemplates().length;

  return (
    <>
      <header className="border-b border-line bg-ink text-[#FFFBF4]">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-4 px-6 py-5 sm:px-12">
          <span className="text-[19px] font-semibold">
            {SITE_NAME_A}
            <span className="text-mist">{SITE_NAME_B}</span>
          </span>
          <span className="rounded-full border border-white/25 px-3 py-1 text-[12px] tracking-[2px] uppercase">
            Panel
          </span>
          <span className="ml-auto text-[14px] text-mist">Yashirin manzil</span>
        </div>
      </header>

      <div className="mx-auto max-w-[1180px] px-6 py-12 sm:px-12">
        <AdminBoard />

        <p className="mt-12 max-w-[640px] text-sm leading-[1.6] text-muted">
          Katalogda {total} ta shablon. Bu sahifa qidiruv tizimlaridan yopilgan va hech bir
          sahifada unga havola yo'q. Manzilni o'zgartirish uchun{" "}
          <code className="rounded bg-fill px-1.5 py-0.5">app/komiljon</code> papkasining nomini
          almashtiring.
        </p>
      </div>

      <Footer />
    </>
  );
}
