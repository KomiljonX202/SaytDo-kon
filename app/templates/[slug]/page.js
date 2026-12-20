import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Shot from "@/components/Shot";
import OrderButton from "@/components/OrderButton";
import ViewPing from "@/components/ViewPing";
import { categoryName, getTemplates } from "@/lib/data";
import { findTemplate } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { TELEGRAM_USERNAME, SITE_NAME } from "@/lib/config";

// Yangi shablon tasdiqlangach darhol ochilsin
export const revalidate = 15;

// Mavjud shablonlarni oldindan tayyorlab qo'yamiz — mehmon kutmasin.
// Yangi tasdiqlangani birinchi ochilishda tayyorlanadi va keshga tushadi.
export function generateStaticParams() {
  return getTemplates().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const template = await findTemplate(slug);
  if (!template) return { title: `Topilmadi — ${SITE_NAME}` };
  return { title: `${template.title} — ${template.tagline} | ${SITE_NAME}` };
}

export default async function TemplatePage({ params }) {
  const { slug } = await params;
  const template = await findTemplate(slug);
  if (!template) notFound();

  return (
    <>
      <ViewPing slug={template.slug} />
      <Header />

      <div className="mx-auto max-w-[1180px] px-6 pt-32 pb-20 sm:px-12 sm:pt-40">
        <div className="mb-7 text-sm text-muted">
          <Link href="/templates" className="hover:text-slate">
            Katalog
          </Link>{" "}
          /{" "}
          <Link href={`/templates?kategoriya=${template.category}`} className="hover:text-slate">
            {categoryName(template.category)}
          </Link>{" "}
          / {template.title}
        </div>

        <div className="flex flex-wrap items-start gap-12">
          <div className="min-w-0 flex-[999_1_560px]">
            <div className="mb-3 overflow-clip rounded-xl border border-line">
              <Shot src={template.wide} label={`${template.title} shabloni`} ratio="16 / 10" />
            </div>

            <div className="mb-12 grid grid-cols-4 gap-3">
              {template.gallery.map((shot) => (
                <figure key={shot.label} className="overflow-clip rounded-lg border border-line">
                  <Shot src={shot.src} label={shot.label} ratio="16 / 10" />
                  <figcaption className="border-t border-line px-2 py-1.5 text-center text-[11px] text-muted">
                    {shot.label}
                  </figcaption>
                </figure>
              ))}
            </div>

            <h2 className="mb-3.5 text-[22px] font-semibold">Shablon haqida</h2>
            <p className="mb-10 max-w-[640px] text-base leading-[1.7] text-slate">
              {template.description}
            </p>

            {(template.features || []).length > 0 && (
              <>
                <h2 className="mb-4.5 text-[22px] font-semibold">Nimalar kiradi</h2>
                <div className="mb-12 grid max-w-[640px] gap-x-8 gap-y-3.5 sm:grid-cols-2">
                  {template.features.map((feature) => (
                    <div key={feature} className="flex gap-2.5 text-[15px] text-slate">
                      <span className="text-muted">—</span> {feature}
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="max-w-[640px] rounded-xl bg-wash px-7 py-6">
              <h3 className="mb-2 text-[17px] font-medium">Ma'lumotlaringizga moslab beramiz</h3>
              <p className="text-[15px] leading-[1.65] text-muted">
                Logotip, nomlar, narxlar, rasmlar va kontaktlaringizni yuborasiz — uch kunda
                to'ldirilgan holda topshiramiz. Bu xizmat narxi shablon narxiga qo'shiladi,
                Telegramda kelishamiz.
              </p>
            </div>
          </div>

          <aside className="min-w-0 flex-[1_1_320px] glass rounded-2xl p-7 lg:sticky lg:top-28">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span>{categoryName(template.category)}</span>
              {template.code && (
                <>
                  <span>·</span>
                  <span className="rounded bg-fill px-2 py-0.5 tracking-wide">{template.code}</span>
                </>
              )}
            </div>
            <h1 className="mb-5 text-[28px] font-semibold tracking-[-0.5px]">{template.title}</h1>
            <div className="mb-1 text-3xl font-semibold text-accent">{formatPrice(template.price)}</div>
            <div className="mb-6 text-sm text-muted">Moslashtirish alohida kelishiladi</div>

            <OrderButton
              username={TELEGRAM_USERNAME}
              template={template.title}
              templateCode={template.code}
              category={categoryName(template.category)}
              price={formatPrice(template.price)}
              slug={template.slug}
            />
            <a
              href={template.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-shine group relative mb-4 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-full border border-line py-4 text-base font-medium transition-colors hover:border-muted"
            >
              <span className="relative z-10">Demo saytni ochish</span>
              <span className="relative z-10 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true">↗</span>
            </a>

            <p className="mb-6 text-[13px] leading-[1.6] text-muted">
              Tugmani bosganingizda Telegram ochiladi va buyurtma kodi bilan tayyor xabar
              turadi. Faqat yuborishni bosasiz.
            </p>

            <div className="border-t border-line pt-5">
              <div className="mb-3 text-[13px] text-muted">Muallif</div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-fill text-[15px] font-medium text-slate">
                  {template.developer.initials}
                </div>
                <div>
                  <div className="text-[15px] font-medium">{template.developer.name}</div>
                  <div className="text-[13px] text-muted">
                    Katalogda {template.developer.count} ta shabloni bor
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Footer />
    </>
  );
}
