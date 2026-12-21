import { allTemplates } from "@/lib/catalog";
import { SITE_URL } from "@/lib/config";

// Qidiruv tizimlari saytni to'liq ko'rishi uchun ro'yxat.
// Yangi sayt tasdiqlangach, o'zi qo'shiladi.
// Ro'yxat qurilish paytida bir marta yasalib qolmasin — shablon
// o'chirilsa, Google o'lik sahifalarga bormasligi kerak.
export const revalidate = 600;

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
