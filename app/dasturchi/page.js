import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SubmitForm from "@/components/SubmitForm";
import DevStats from "@/components/DevStats";
import Reveal from "@/components/Reveal";
import { categories, categoryName } from "@/lib/data";
import { statsFromList } from "@/lib/stats";
import { getStats, getDeveloper } from "@/lib/store";
import { allTemplates, templatesOfDeveloper } from "@/lib/catalog";
import { SESSION_COOKIE, readSession } from "@/lib/auth";
import { DEVELOPER_SHARE, SITE_NAME } from "@/lib/config";

export const metadata = {
  title: `Dasturchi paneli — ${SITE_NAME}`,
  robots: { index: false, follow: false },
};

// Har safar yangi o'qiladi — kirgan odamga qarab boshqacha ko'rinadi
export const dynamic = "force-dynamic";

// Faqat shu dasturchining shablonlari hisoblanadi
function payload(mine, pending, stats) {
  const s = statsFromList(mine, stats);
  return {
    total: s.total,
    sales: s.sales,
    views: s.views,
    revenue: s.revenue,
    payout: s.payout,
    sold: s.sold,
    idle: s.idle,
    conversion: s.conversion,
    peak: s.peak,
    platformPct: Math.round((1 - DEVELOPER_SHARE) * 100),
    best: s.best
      ? {
          slug: s.best.slug,
          title: s.best.title,
          price: s.best.price,
          sales: s.best.sales,
          card: s.best.card,
        }
      : null,
    idleItems: s.idleItems.map((t) => ({ slug: t.slug, title: t.title })),
    rows: [
      // Tekshiruvdagi va rad etilganlar tepada tursin
      ...pending.map((t) => ({
        slug: t.slug,
        title: t.title,
        categoryName: categoryName(t.category),
        price: Number(t.price) || 0,
        views: 0,
        sales: 0,
        status: t.status,
        pending: true,
      })),
      ...s.rows.map((t) => ({
        slug: t.slug,
        title: t.title,
        categoryName: categoryName(t.category),
        price: t.price,
        views: t.views,
        sales: t.sales,
        status: "ok",
      })),
    ],
  };
}

export default async function Dasturchi() {
  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/kirish");

  const account = await getDeveloper(session.login);
  // Hisob o'chirilgan bo'lsa, eski cookie bilan kirib bo'lmaydi
  if (!account) redirect("/kirish");

  const stats = await getStats();
  const devKey = account.dev_key || `u${account.phone}`;

  // Katalogdagi (tasdiqlangan) shablonlari
  const mine = (await allTemplates()).filter((t) => t.developer.key === devKey);
  // Hali tekshiruvda turgan yoki rad etilganlari
  const pending = (await templatesOfDeveloper(devKey)).filter((t) => t.status !== "ok");

  const data = payload(mine, pending, stats);

  return (
    <>
      <Header />

      <div className="mx-auto max-w-[1180px] px-6 pt-32 pb-16 sm:px-12 sm:pt-40">
        <div className="mb-10 flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-[620px]">
            <h1 className="anim-rise mb-3 text-[38px] leading-[1.1] font-semibold tracking-[-1px] sm:text-[44px]">
              Salom, {account.name}
            </h1>
            <p
              className="anim-rise text-[17px] leading-[1.6] text-muted"
              style={{ animationDelay: "90ms" }}
            >
              Saytlaringiz qancha ko'rilgan, qanchasi sotilgan va qancha pul yig'ilgan —
              hammasi shu yerda.
            </p>
          </div>
        </div>

        {data.total === 0 && pending.length === 0 && (
          <div className="mb-8 border-l-[3px] border-wait-ink bg-wait-bg/40 px-6 py-5">
            <div className="mb-1.5 text-[15px] font-medium">
              Hali birorta shabloningiz yo'q
            </div>
            <p className="max-w-[640px] text-[15px] leading-[1.6] text-muted">
              Pastdagi shakldan Netlify havolasini yuboring. Tekshirib, katalogga
              qo'shamiz — shundan keyin shu yerda ko'rish va sotuv raqamlari
              chiqa boshlaydi.
            </p>
          </div>
        )}

        <DevStats
          data={data}
          account={{ phone: account.phone, name: account.name }}
        />

        <div className="mt-16">
          <Reveal>
            <SubmitForm categories={categories} />
          </Reveal>
        </div>
      </div>

      <Footer />
    </>
  );
}
