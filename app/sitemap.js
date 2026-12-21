import { allTemplates } from "@/lib/catalog";
import { SITE_URL } from "@/lib/config";

// Qidiruv tizimlari saytni to'liq ko'rishi uchun ro'yxat.
// Yangi sayt tasdiqlangach, o'zi qo'shiladi.
// Har safar jonli hisoblanadi.
//
// Nega keshlamaymiz: ro'yxat qurilish paytida yasalsa, o'sha paytda
// ombordagi "o'chirilgan" belgilari hali o'qilmaydi va ro'yxatga
// o'chirilgan shablonlar ham tushib qoladi. Sitemap'ni faqat qidiruv
// robotlari so'raydi, shuning uchun har safar hisoblash arzon.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function sitemap() {
  const templates = await allTemplates();

  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/templates`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/shartlar`, changeFrequency: "monthly", priority: 0.3 },
    ...templates.map((t) => ({
      url: `${SITE_URL}/templates/${t.slug}`,
      changeFrequency: "weekly",
      priority: 0.7,
    })),
  ];
}
