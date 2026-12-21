import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import Words from "@/components/Words";
import Parallax from "@/components/Parallax";
import Showcase from "@/components/Showcase";
import HScroll from "@/components/HScroll";
import Intro from "@/components/Intro";
import RollNumber from "@/components/RollNumber";
import Marquee from "@/components/Marquee";
import Faq from "@/components/Faq";
import Shot from "@/components/Shot";
import Btn from "@/components/Btn";
import Tilt from "@/components/Tilt";
import TemplateCard from "@/components/TemplateCard";
import { categories } from "@/lib/data";
import { allTemplates } from "@/lib/catalog";
import { getStats } from "@/lib/store";

const steps = [
  {
    title: "Dizaynni tanlaysiz",
    text: "Katalogdan yo'nalishingizni ochasiz, demo havolalarni telefoningizda ochib ko'rasiz va yoqqanini tanlaysiz. Hech narsa to'lamaysiz.",
  },
  {
    title: "Telegramda kelishamiz",
    text: "Buyurtma tugmasi sizni Telegramga olib o'tadi, xabar tayyor turadi. Ma'lumotlaringizni yuborasiz, narx va muddatni kelishamiz.",
  },
  {
    title: "Uch kunda topshiramiz",
    text: "Sayt sizning nomingiz, matningiz, rasmlaringiz va kontaktlaringiz bilan to'ldiriladi, domenga ulanadi va ishga tushadi.",
  },
];

const why = [
  {
    t: "Noldan yozilmaydi",
    d: "Shablon allaqachon tayyor va sinalgan. Shuning uchun ikki hafta emas, uch kun ketadi va narx ham past.",
  },
  {
    t: "Avval ko'rasiz, keyin to'laysiz",
    d: "Har bir shablonning tirik demo havolasi bor. Tugmalarini bosib, telefonda ochib ko'rasiz.",
  },
  {
    t: "Telefonda yaxshi ishlaydi",
    d: "Mijozlaringizning aksariyati saytga telefondan kiradi. Har bir shablon avval telefon uchun chizilgan.",
  },
  {
    t: "Domen va hosting ko'rsatiladi",
    d: "Sayt tayyor bo'lgach, uni o'z domeningizga ulaymiz. Keyin nima qilish kerakligini yozib beramiz.",
  },
  {
    t: "Matnni o'zingiz o'zgartirasiz",
    d: "Topshirgandan keyin oddiy matn o'zgartirishlarni o'zingiz qila olasiz. Buning uchun qayta murojaat qilish shart emas.",
  },
  {
    t: "Dasturchi ham yutadi",
    d: "Shablon muallifi har sotuvdan ulush oladi. Bir marta yozilgan sayt necha marta sotilsa, shuncha daromad.",
  },
];

const faq = [
  {
    q: "Narxga nimalar kiradi?",
    a: "Shablonning o'zi, uning sizning ma'lumotlaringiz bilan to'ldirilishi va domenga ulanishi. Domen va hosting to'lovi alohida — yiliga taxminan 150 000 so'm atrofida, buni o'zingiz to'laysiz.",
  },
  {
    q: "Shablonni o'zgartirsa bo'ladimi?",
    a: "Ha. Rang, shrift, bo'limlar tartibi — hammasi o'zgartiriladi. Katta o'zgarishlar alohida kelishiladi, chunki ular qo'shimcha vaqt oladi.",
  },
  {
    q: "Qancha vaqtda tayyor bo'ladi?",
    a: "Odatda uch ish kuni. Agar matn va rasmlaringiz tayyor bo'lsa, ikki kunda ham bo'ladi. Kechikish odatda materiallarni kutishdan chiqadi.",
  },
  {
    q: "To'lov qanday amalga oshiriladi?",
    a: "Hozircha Telegram orqali kelishamiz. Yarmini boshida, yarmini topshirishda to'laysiz. Keyinchalik saytga Payme va Click ulanadi.",
  },
  {
    q: "Dasturchi bo'lsam, qanday qo'shilaman?",
    a: "Saytingizni Netlify'ga joylab, havolasini bizga yuborasiz. Tizim skrinshotlarni o'zi oladi, biz tekshiramiz va katalogga qo'yamiz. Har sotuvdan ulush olasiz.",
  },
  {
    q: "Sayt menga tegishli bo'ladimi?",
    a: "Ha. Topshirilgandan keyin sayt butunlay sizniki. Istasangiz boshqa dasturchiga berib davom ettirasiz.",
  },
];

export const revalidate = 15;

export default async function Home() {
  const [templates, stats] = await Promise.all([allTemplates(), getStats()]);

  // Haqiqiy sonlar — qo'lda yozilgani yo'q
  const soldTotal = Object.values(stats).reduce((sum, v) => sum + (v.sales || 0), 0);
  const viewTotal = Object.values(stats).reduce((sum, v) => sum + (v.views || 0), 0);

  // Faqat haqiqiy raqamlar chiqadi. Hali sotuv yoki ko'rish bo'lmasa,
  // o'sha katak umuman ko'rsatilmaydi — "0" deb turgandan yaxshiroq.
  const figures = [
    { n: templates.length, l: "tayyor sayt" },
    soldTotal > 0 ? { n: soldTotal, l: "sotilgan sayt" } : null,
    viewTotal > 0 ? { n: viewTotal, l: "marta ko'rilgan" } : null,
    { n: categories.length, l: "yo'nalish" },
    { n: 3, l: "kunda topshiriladi" },
  ].filter(Boolean);

  // Katta ko'rgazmada 3 ta sayt (har biri butun ekranni egallaydi),
  // yon tomonga suriladigan lentada 10 ta — animatsiya sezilib tursin.
  const featured = templates.filter((t) => t.wide).slice(0, 3);
  const sliding = templates.slice(0, 10);

  // Yo'nalishlar bo'yicha sonlar va namuna rasm
  const counts = {};
  const samples = {};
  templates.forEach((t) => {
    counts[t.category] = (counts[t.category] || 0) + 1;
    if (!samples[t.category]) samples[t.category] = t;
  });
  const hero = templates[0];

  // Faqat ichida shabloni bor yo'nalishlarni ko'rsatamiz.
  // Admin saytlarni o'chirganda bo'sh kulrang qutilar qolib ketmasin —
  // ro'yxat har safar o'zini o'zi to'ldiradi.
  const liveCategories = categories
    .filter((c) => (counts[c.slug] || 0) > 0)
    .sort((a, b) => (counts[b.slug] || 0) - (counts[a.slug] || 0))
    .slice(0, 4);

  return (
    <>
      <Intro />
      <Header />

      {/* 1 — HERO: to'q fon, katta skrinshot, so'zma-so'z sarlavha */}
      <section className="relative overflow-clip bg-ink text-[#FFFBF4]">
        <div className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(900px_520px_at_75%_25%,rgba(86,84,73,0.6),transparent_70%)]" />
        <div className="relative mx-auto flex max-w-[1180px] flex-wrap items-center gap-14 px-6 pt-32 pb-24 sm:px-12 sm:pt-36 sm:pb-28">
          <div className="min-w-0 flex-[1_1_420px]">
            <div className="anim-rise mb-7 inline-block rounded-full border border-white/25 px-4 py-1.5 text-[12px] tracking-[2px] text-mist uppercase">
              Tayyor saytlar bozori
            </div>
            <Words
              text="Biznesingiz uchun tayyor sayt."
              delay={140}
              step={90}
              className="mb-6 text-[34px] leading-[1.06] font-semibold tracking-[-1px] sm:text-[62px] sm:tracking-[-2px]"
            />
            <p
              className="anim-rise mb-9 max-w-[470px] text-[19px] leading-[1.6] text-mist"
              style={{ animationDelay: "560ms" }}
            >
              Dizaynni katalogdan tanlaysiz, ma'lumotlaringizni yuborasiz — uch kunda ishlaydigan
              sayt topshiramiz.
            </p>
            <div className="anim-rise flex flex-wrap gap-3" style={{ animationDelay: "650ms" }}>
              <Btn href="/templates" variant="light" arrow>
                Shablonlarni ko'rish
              </Btn>
              <Btn href="#qanday" variant="ghostLight">
                Qanday ishlaydi?
              </Btn>
            </div>
          </div>

          <Parallax speed={0.06} className="anim-rise relative min-w-0 flex-[999_1_520px]">
            <div className="overflow-clip rounded-xl border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
              <div className="flex items-center gap-2 bg-[#1B1C16] px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="ml-3 text-xs text-mist">lazzat-restoran.uz</span>
              </div>
              <Shot src={hero.wide} label={`${hero.title} shabloni`} ratio="16 / 11" />
            </div>

            <div className="anim-drift absolute -left-4 bottom-12 w-[196px] glass rounded-2xl px-4 py-4 text-ink shadow-[0_14px_34px_rgba(0,0,0,0.35)] sm:-left-7">
              <div className="mb-1 text-xs text-muted">Topshirildi</div>
              <div className="text-xl font-semibold">3 kunda</div>
            </div>
            <div
              className="anim-drift absolute -right-3 top-14 w-[182px] glass-dark rounded-2xl px-4 py-4 shadow-[0_14px_34px_rgba(0,0,0,0.4)] sm:-right-6"
              style={{ animationDelay: "1.6s" }}
            >
              <div className="mb-1 text-xs text-mist">
                {soldTotal > 0 ? "Sotilgan saytlar" : "Katalogda"}
              </div>
              <div className="text-xl font-semibold">
                {soldTotal > 0 ? soldTotal : templates.length} ta sayt
              </div>
            </div>
          </Parallax>
        </div>

        <div className="relative border-t border-white/10 py-5 text-center text-[12px] tracking-[3px] text-mist uppercase">
          pastga aylantiring ↓
        </div>
      </section>

      {/* 2 — LENTA */}
      <section className="border-b border-line bg-wash py-7">
        <Marquee items={categories.map((c) => c.name)} />
      </section>

      {/* 3 — RAQAMLAR */}
      <section className="figures mx-auto max-w-[1180px] px-6 py-20 sm:px-12">
        <div
          className="grid grid-cols-2 gap-10"
          style={{
            gridTemplateColumns: `repeat(${Math.min(figures.length, 2)}, minmax(0, 1fr))`,
          }}
        >
          {figures.map((item, i) => (
            <Reveal key={item.l} delay={i * 90} from="up">
              <div className="text-[34px] leading-none font-semibold tracking-[-1px] sm:text-[46px] sm:tracking-[-1.5px]">
                <RollNumber to={item.n} />
              </div>
              <div className="mt-2 text-sm text-muted">{item.l}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 4 — YOPISHQOQ SHOWCASE */}
      <Showcase items={featured} />

      {/* 5 — YO'NALISHLAR (bitta ham shablon qolmasa, butunlay chiqmaydi) */}
      {liveCategories.length > 0 && (
      <section className="mx-auto max-w-[1180px] px-6 py-24 sm:px-12">
        <Reveal>
          <h2 className="mb-3 text-[28px] font-semibold tracking-[-0.8px] sm:text-[36px] sm:tracking-[-1px]">Yo'nalishlar</h2>
          <p className="mb-10 max-w-[520px] text-[17px] text-muted">
            Har bir yo'nalish uchun alohida chizilgan shablonlar. Biznesingiz qaysi qatorda bo'lsa,
            o'shani oching.
          </p>
        </Reveal>
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {liveCategories.map((category, i) => {
            const sample = samples[category.slug] || null;
            return (
              <Reveal key={category.slug} delay={i * 110} from={i % 2 === 0 ? "left" : "right"}>
                <Link
                  href={`/templates?kategoriya=${category.slug}`}
                  className="group block overflow-clip rounded-xl border border-line bg-white transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_14px_38px_rgba(17,18,13,0.13)]"
                >
                  <div className="overflow-clip border-b border-line">
                    <Shot
                      src={sample?.card}
                      label={category.name}
                      className="transition-transform duration-[600ms] ease-out group-hover:scale-[1.06]"
                    />
                  </div>
                  <div className="p-4">
                    <div className="text-base font-medium">{category.name}</div>
                    <div className="mt-1 text-[13px] text-muted">
                      {counts[category.slug] || 0} ta shablon
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>
      )}

      {/* 6 — GORIZONTAL SKROLL */}
      <HScroll items={sliding} />

      <div className="mx-auto max-w-[1180px] px-6 pb-8 text-center sm:px-12">
        <Reveal>
          <p className="mb-5 text-[17px] text-muted">
            Katalogda jami {templates.length} ta tayyor sayt bor
          </p>
          <Btn href="/templates" arrow>
            Hammasini ko'rish
          </Btn>
        </Reveal>
      </div>

      {/* 7 — NEGA BIZ */}
      <section className="mx-auto max-w-[1180px] px-6 py-24 sm:px-12">
        <Reveal>
          <h2 className="mb-3 text-[28px] font-semibold tracking-[-0.8px] sm:text-[36px] sm:tracking-[-1px]">Nega tayyor shablon</h2>
          <p className="mb-12 max-w-[560px] text-[17px] text-muted">
            Noldan yozilgan sayt ikki haftadan bir oygacha vaqt oladi va bir necha barobar qimmat
            tushadi. Tayyor shablon esa birinchi kundayoq ko'rinib turadi.
          </p>
        </Reveal>
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {why.map((item, i) => (
            <Reveal key={item.t} delay={(i % 3) * 100} from="up">
              <div className="mb-4 h-px w-12 bg-muted" />
              <h3 className="mb-2.5 text-[19px] font-medium">{item.t}</h3>
              <p className="text-[15px] leading-[1.7] text-muted">{item.d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 8 — QANDAY ISHLAYDI, yopishib qalanadigan */}
      <section id="qanday" className="bg-ink py-24 text-[#FFFBF4]">
        <div className="mx-auto max-w-[1180px] px-6 sm:px-12">
          <Reveal>
            <h2 className="mb-14 text-[28px] font-semibold tracking-[-0.8px] sm:text-[36px] sm:tracking-[-1px]">Qanday ishlaydi</h2>
          </Reveal>
          <div className="relative">
            {steps.map((step, i) => (
              <div
                key={step.title}
                className="sticky mb-5 overflow-clip rounded-2xl border border-white/15 p-8 sm:p-12"
                style={{
                  top: `${90 + i * 26}px`,
                  background: ["#1B1C16", "#3B3C31", "#565449"][i],
                }}
              >
                <div className="mb-5 text-[12px] tracking-[3px] text-mist uppercase">
                  Qadam {i + 1} / {steps.length}
                </div>
                <h3 className="mb-3 text-[30px] font-semibold tracking-[-0.8px] sm:text-[38px]">
                  {step.title}
                </h3>
                <p className="max-w-[560px] text-[16px] leading-[1.7] text-[#E4DFD2]">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9 — NARX */}
      <section className="mx-auto max-w-[1180px] px-6 py-24 sm:px-12">
        <Reveal>
          <h2 className="mb-3 text-[28px] font-semibold tracking-[-0.8px] sm:text-[36px] sm:tracking-[-1px]">Narxlar</h2>
          <p className="mb-12 max-w-[520px] text-[17px] text-muted">
            Har bir shablonning o'z narxi bor. Quyidagilar — nimaga qancha ketishining taxminiy
            chegaralari.
          </p>
        </Reveal>
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { t: "Oddiy vizitka", p: "1 – 1.4 mln", d: "3-4 sahifa, kontakt formasi, xaritada manzil" },
            { t: "Xizmat yoki menyu", p: "1.4 – 1.9 mln", d: "Katalog, narxlar, bron yoki navbatga yozilish" },
            { t: "Internet do'kon", p: "2 mln dan", d: "Mahsulotlar, savat, buyurtma va to'lov" },
          ].map((item, i) => (
            <Reveal key={item.t} delay={i * 110} from="up">
              <div className="h-full rounded-2xl border border-line bg-white p-8">
                <div className="mb-6 text-[15px] text-muted">{item.t}</div>
                <div className="mb-1 text-[32px] font-semibold tracking-[-1px]">{item.p}</div>
                <div className="mb-6 text-sm text-muted">so'm</div>
                <p className="text-[15px] leading-[1.65] text-muted">{item.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 10 — SAVOL-JAVOB */}
      <section className="bg-wash py-24">
        <div className="mx-auto max-w-[1180px] px-6 sm:px-12">
          <Reveal>
            <h2 className="mb-10 text-[28px] font-semibold tracking-[-0.8px] sm:text-[36px] sm:tracking-[-1px]">Ko'p so'raladigan savollar</h2>
          </Reveal>
          <Reveal delay={80}>
            <Faq items={faq} />
          </Reveal>
        </div>
      </section>

      {/* 11 — DASTURCHILAR */}
      <section id="dasturchilar" className="mx-auto max-w-[1180px] px-6 py-24 sm:px-12">
        <Reveal from="zoom">
          <div className="overflow-clip rounded-2xl border border-line bg-ink p-10 text-[#FFFBF4] sm:p-16">
            <div className="flex flex-wrap items-center gap-10">
              <div className="min-w-0 flex-[999_1_460px]">
                <h2 className="mb-4 text-[34px] leading-[1.15] font-semibold tracking-[-1px]">
                  Dasturchimisiz? Saytlaringizni shu yerda soting.
                </h2>
                <p className="max-w-[520px] text-[16px] leading-[1.7] text-mist">
                  Bir marta yozgan saytingizni bir necha marta sotasiz. Netlify havolasini
                  yuborasiz — tizim skrinshotlarni o'zi oladi, kartochkani to'ldiradi va
                  tekshiruvga yuboradi.
                </p>
              </div>
              <Btn href="/royxat" variant="light" arrow>
                Dasturchi bo'lib qo'shilish
              </Btn>
            </div>
          </div>
        </Reveal>
      </section>

      <Footer />
    </>
  );
}
