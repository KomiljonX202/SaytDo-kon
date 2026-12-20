import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import { DEVELOPER_SHARE, SITE_NAME, TELEGRAM_USERNAME } from "@/lib/config";

export const metadata = {
  title: `Shartlar — ${SITE_NAME}`,
  description: "Sotib olish, qaytarish va dasturchilar uchun shartlar.",
};

const PLATFORM_PCT = Math.round((1 - DEVELOPER_SHARE) * 100);
const DEV_PCT = Math.round(DEVELOPER_SHARE * 100);

const blocks = [
  {
    t: "Nima sotiladi",
    p: [
      `${SITE_NAME} tayyor, ishlab turgan sayt shablonlarini sotadi. Har bir sayt katalogga chiqishidan oldin ochib ko'riladi — ishlamaydigan sayt qabul qilinmaydi.`,
      "Siz sotib olayotgan narsa — saytning to'liq fayllari. Ularni o'zgartirishingiz, o'z domeningizga joylashingiz va istaganingizcha ishlatishingiz mumkin.",
    ],
  },
  {
    t: "Qanday sotib olinadi",
    p: [
      "Yoqqan saytni tanlab, buyurtma tugmasini bosasiz. Sizga buyurtma kodi beriladi va Telegram ochiladi.",
      "To'lov Telegram orqali kelishiladi. Pul kelgandan keyin sayt fayllari ZIP ko'rinishida yuboriladi — odatda bir necha soat ichida.",
    ],
  },
  {
    t: "Qaytarish",
    p: [
      "Sayt yuborilgandan keyin pul qaytarilmaydi — chunki fayllar sizda qoladi. Shuning uchun sotib olishdan oldin saytni ochib ko'ring: har bir kartochkada ishlayotgan saytga havola bor.",
      "Agar yuborilgan fayllar katalogdagi saytdan jiddiy farq qilsa yoki ochilmasa, pul to'liq qaytariladi.",
    ],
  },
  {
    t: "Bir sayt necha marta sotiladi",
    p: [
      "Bitta shablon bir necha mijozga sotilishi mumkin. Ya'ni siz sotib olgan dizayn boshqa birovda ham bo'lishi mumkin.",
      "Agar saytni faqat o'zingizga olmoqchi bo'lsangiz, Telegramda ayting — dasturchi bilan alohida kelishamiz.",
    ],
  },
  {
    t: "Dasturchilar uchun",
    p: [
      `Har sotuvdan dasturchiga ${DEV_PCT} foiz, platformaga ${PLATFORM_PCT} foiz tegadi. Pul sotuv tasdiqlangandan keyin beriladi.`,
      "Siz joylagan sayt o'zingizniki bo'lishi kerak. Birovning ishini, sotib olingan shablonni yoki ruxsatsiz nusxani joylash mumkin emas — bunday hisob o'chiriladi.",
      "Saytingizni istagan payt katalogdan olib tashlashni so'rashingiz mumkin. Undan oldin sotib olganlarda sayt qolaveradi.",
    ],
  },
  {
    t: "Ma'lumotlaringiz",
    p: [
      "Dasturchidan faqat ism va telefon raqam olinadi. Raqam Telegram orqali bog'lanish uchun kerak, boshqa hech kimga berilmaydi.",
      "Parollar ochiq saqlanmaydi — ular xeshlanadi, ya'ni bazani ko'rgan odam ham parolni o'qiy olmaydi.",
      "Mijozdan ro'yxatdan o'tish so'ralmaydi. Sayt faqat qaysi shablon necha marta ochilganini sanaydi.",
    ],
  },
];

export default function Shartlar() {
  return (
    <>
      <Header />

      <div className="mx-auto max-w-[1180px] px-6 pt-32 pb-24 sm:px-12 sm:pt-40">
        <div className="max-w-[680px]">
          <h1 className="anim-rise mb-4 text-[38px] leading-[1.1] font-semibold tracking-[-1px] sm:text-[44px]">
            Shartlar
          </h1>
          <p
            className="anim-rise mb-14 text-[17px] leading-[1.6] text-muted"
            style={{ animationDelay: "90ms" }}
          >
            Uzundan-uzoq huquqiy matn emas — oddiy tilda, nima qanday ishlashi.
            Savol tug'ilsa{" "}
            <a
              href={`https://t.me/${TELEGRAM_USERNAME}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-sweep font-medium text-ink"
            >
              Telegramda yozing
            </a>
            .
          </p>

          {blocks.map((b, i) => (
            <Reveal key={b.t} delay={i * 60}>
              <section className="mb-12">
                <h2 className="mb-4 text-[22px] font-semibold tracking-[-0.4px]">{b.t}</h2>
                {b.p.map((line) => (
                  <p key={line} className="mb-3 text-[17px] leading-[1.7] text-slate">
                    {line}
                  </p>
                ))}
              </section>
            </Reveal>
          ))}
        </div>
      </div>

      <Footer />
    </>
  );
}
