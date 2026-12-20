// Katalogdagi shablonlar. Hammasi tirik, ishlayotgan saytlar —
// demo havolasini bosib, o'zingiz ochib ko'rishingiz mumkin.
//
// Keyingi bosqichda bu yerni Supabase so'rovlariga almashtiramiz.
// Sahifalar faqat quyidagi funksiyalarni chaqiradi, shuning uchun
// bazaga o'tganda birorta sahifaga tegilmaydi.

export const categories = [
  { slug: "ilova", name: "Veb ilova" },
  { slug: "dokon", name: "Internet do'kon" },
  { slug: "avtosalon", name: "Avtosalon" },
  { slug: "oquv-markazi", name: "Ta'lim platformasi" },
  { slug: "agentlik", name: "Agentlik va studiya" },
  { slug: "qurilish", name: "Qurilish va nazorat" },
  { slug: "xizmat", name: "Onlayn xizmat" },
  { slug: "portfolio", name: "Portfolio" },
  { slug: "dam-olish", name: "Dam olish va ko'ngilochar" },
];

// key — dasturchi hisobiga bog'lanadigan kalit. Panelda kim nimani
// ko'rishi shu bo'yicha hal qilinadi.
const KOMILJON = { key: "komiljon", name: "Komiljon", initials: "K", count: 7 };
const TOLIBJON = { key: "tolibjon", name: "Tolibjon Shuhratov", initials: "TS", count: 6 };

const templates = [
  // ---------------------------------------------------------------- Komiljon
  {
    slug: "obyekt",
    dir: "/shots/obyekt",
    code: "SD-01",
    title: "Obyekt",
    tagline: "Qurilishda kunlik nazorat",
    category: "qurilish",
    price: 2800000,
    demoUrl: "https://obyekt-ai.netlify.app/",
    developer: KOMILJON,
    description:
      "Qurilish obyektlarida kunlik nazoratni yuritish uchun tizim. Ish hajmi, materiallar va ishchilar hisobi bir joyda turadi.",
    features: [
      "Kunlik hisobot",
      "Material hisobi",
      "Ishchilar jadvali",
      "Foto hisobot",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Hisobot", "Pastki qism", "Telefonda"],
    listedAt: "2026-03-14",
  },
  {
    slug: "viberr",
    dir: "/shots/viberr",
    code: "SD-02",
    title: "Viberr Team",
    tagline: "Raqamli studiya sayti",
    category: "agentlik",
    price: 2400000,
    demoUrl: "https://viberr-team.netlify.app/",
    developer: KOMILJON,
    description:
      "Dizayn va dasturlash studiyasi uchun premium uslubdagi sayt. Yulduzli fon, jamoa bo'limi va pastda suzib yuradigan menyu.",
    features: [
      "Ishlar portfoliosi",
      "Jamoa bo'limi",
      "Uch tilda: UZ, RU, EN",
      "Qorong'i va yorug' rejim",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Jamoa", "Pastki qism", "Telefonda"],
    listedAt: "2026-05-02",
  },
  {
    slug: "komilov",
    dir: "/shots/komilov",
    code: "SD-03",
    title: "Komilov",
    tagline: "Erkaklar kiyim to'plami",
    category: "dokon",
    price: 2200000,
    demoUrl: "https://komilov-komiljon.netlify.app/",
    developer: KOMILJON,
    description:
      "Elita erkaklar kiyimi uchun internet do'kon. Interaktiv lookbook, o'lchamlar, savat va buyurtma berish.",
    features: [
      "Interaktiv lookbook",
      "O'lchamlar tanlash",
      "Savat va buyurtma",
      "Filiallar sahifasi",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Lookbook", "Pastki qism", "Telefonda"],
    listedAt: "2026-01-21",
  },
  {
    slug: "horlogerie",
    dir: "/shots/horlogerie",
    code: "SD-04",
    title: "Maison Horlogerie",
    tagline: "Premium soat saloni",
    category: "dokon",
    price: 3200000,
    demoUrl: "https://time-komiljon.netlify.app/",
    developer: KOMILJON,
    description:
      "Qimmatbaho soatlar uchun qorong'i, kinematografik sayt. Har bir model alohida ekranda ochiladi, fon rangi modelga qarab o'zgaradi.",
    features: [
      "Kolleksiya showcase",
      "Model sahifasi",
      "Tarix bo'limi",
      "Galereya",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Kolleksiya", "Pastki qism", "Telefonda"],
    listedAt: "2026-06-09",
  },
  {
    slug: "inomarka",
    dir: "/shots/inomarka",
    code: "SD-05",
    title: "Inomarka Hayda",
    tagline: "Zamonaviy avtomobillar",
    category: "avtosalon",
    price: 2600000,
    demoUrl: "https://inomarka-hayda-komiljon.netlify.app/",
    developer: KOMILJON,
    description:
      "Avtosalon uchun sayt. Avtomobillar katalogi, qidiruv, har bir mashinaning tafsilotlari va xarid uchun ariza.",
    features: [
      "Avtomobillar katalogi",
      "Qidiruv va filtrlar",
      "Sevimlilar ro'yxati",
      "E'lon berish",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Katalog", "Pastki qism", "Telefonda"],
    listedAt: "2026-07-18",
  },
  {
    slug: "my-park",
    dir: "/shots/my-park",
    code: "SD-06",
    title: "My Park",
    tagline: "Bolalar istirohat bog'i",
    category: "dam-olish",
    price: 2000000,
    demoUrl: "https://my-park.netlify.app/",
    developer: KOMILJON,
    description:
      "Bolalar o'yin maydonchasi uchun yorqin sayt. Attraksionlar yopishqoq galereyada birin-ketin ko'rsatiladi.",
    features: [
      "Attraksionlar galereyasi",
      "Narxlar va qoidalar",
      "Tug'ilgan kun buyurtmasi",
      "Savol-javob",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Attraksionlar", "Pastki qism", "Telefonda"],
    listedAt: "2025-11-30",
  },
  {
    slug: "portfolio",
    dir: "/shots/portfolio",
    code: "SD-07",
    title: "Portfolio",
    tagline: "Dasturchi portfoliosi",
    category: "portfolio",
    price: 1200000,
    demoUrl: "https://portfilio-komiljon.netlify.app/",
    developer: KOMILJON,
    description:
      "Dasturchi yoki mutaxassis uchun shaxsiy sayt. Terminal uslubidagi hero, ko'nikmalar jadvali, ishlar va aloqa.",
    features: [
      "Terminal uslubidagi hero",
      "Ko'nikmalar foizi bilan",
      "Ishlar bo'limi",
      "Rezyume yuklash",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Ko'nikmalar", "Pastki qism", "Telefonda"],
    listedAt: "2025-10-12",
  },

  // ---------------------------------------------------------------- Tolibjon
  {
    slug: "devmaster",
    dir: "/shots/devmaster",
    code: "SD-08",
    title: "DevMaster",
    tagline: "Onlayn IT ta'lim platformasi",
    category: "oquv-markazi",
    price: 3400000,
    demoUrl: "https://dev-masteruz.netlify.app/",
    developer: TOLIBJON,
    description:
      "O'zbek tilida dasturlash o'rgatuvchi platforma. Video darslar, amaliy masalalar, jonli reyting va yo'nalishlar xaritasi.",
    features: [
      "Video darslar va konspekt",
      "Amaliy masalalar",
      "Yo'nalishlar xaritasi",
      "Jonli reyting",
      "Qorong'i va yorug' rejim",
      "Telefonga moslashgan",
    ],
    shots: ["Bosh sahifa", "Yo'nalishlar", "Pastki qism", "Telefonda"],
    listedAt: "2026-04-05",
  },
  {
    slug: "prolink",
    dir: "/shots/prolink",
    code: "SD-09",
    title: "Prolink",
    tagline: "Bepul sayt joylash xizmati",
    category: "xizmat",
    price: 2900000,
    demoUrl: "https://prolink-orpin.vercel.app/",
    developer: TOLIBJON,
    description:
      "ZIP faylni yuklaysiz — bir necha soniyada haqiqiy havola olasiz. Google bilan bir marta kirish, ro'yxatdan o'tish yo'q.",
    features: [
      "Google bilan kirish",
      "ZIP yuklash",
      "Tayyor havola",
      "Serif uslubidagi dizayn",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Yuklash", "Pastki qism", "Telefonda"],
    listedAt: "2026-02-17",
  },
  {
    slug: "voxiq",
    dir: "/shots/voxiq",
    code: "SD-10",
    title: "Voxiq",
    tagline: "Xavfsiz video uchrashuv",
    category: "ilova",
    price: 3100000,
    demoUrl: "https://tolibjonshurhatov.github.io/Voxiq---demo/",
    developer: TOLIBJON,
    description:
      "Brauzerdan brauzerga video suhbat. Bitta havola yetarli, dastur o'rnatilmaydi. Xost nazorati, ekran ulashish va chat.",
    features: [
      "Bitta havola bilan ulanish",
      "Xost nazorati",
      "Ekran ulashish",
      "Chat va reaksiyalar",
      "Telefon va planshet",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Imkoniyatlar", "Pastki qism", "Telefonda"],
    listedAt: "2026-08-23",
  },
  {
    slug: "theme",
    dir: "/shots/theme",
    code: "SD-11",
    title: "Theme",
    tagline: "Fon rasmlari to'plami",
    category: "ilova",
    price: 1800000,
    demoUrl: "https://tolibjonshurhatov.github.io/Theme.app/",
    developer: TOLIBJON,
    description:
      "Kompyuter uchun fon rasmlari galereyasi. Kategoriyalar bo'yicha saralanadi, bir bosishda yuklab olinadi. Mac va Windows uchun.",
    features: [
      "Katta galereya",
      "Kategoriya filtri",
      "Bir bosishda yuklash",
      "Mac va Windows",
      "Qorong'i dizayn",
      "Domenga ulash",
    ],
    shots: ["Bosh sahifa", "Galereya", "Pastki qism", "Telefonda"],
    listedAt: "2025-12-08",
  },
  {
    slug: "flow",
    dir: "/shots/flow",
    code: "SD-12",
    title: "Flow",
    tagline: "Kunni tartiblash ilovasi",
    category: "ilova",
    price: 1600000,
    demoUrl: "https://tolibjonshurhatov.github.io/Flow.uz/",
    developer: TOLIBJON,
    description:
      "Kunlik vazifalarni tartiblash uchun sodda ilova. Ismingizni kiritasiz, u sizga moslashtirilgan kun tartibini tuzib beradi.",
    features: [
      "Shaxsiylashtirilgan kun",
      "Vazifalar eslatmasi",
      "Sodda interfeys",
      "Qorong'i dizayn",
      "Telefonga moslashgan",
      "Domenga ulash",
    ],
    shots: ["Bosh ekran", "Vazifalar", "Pastki qism", "Telefonda"],
    listedAt: "2026-05-26",
  },
  {
    slug: "quran",
    dir: "/shots/quran",
    code: "SD-13",
    title: "Quran",
    tagline: "Tilovat va namoz vaqtlari",
    category: "ilova",
    price: 2300000,
    demoUrl: "https://tolibjonshurhatov.github.io/QURAN---L/",
    developer: TOLIBJON,
    description:
      "114 sura, qorilar tanlovi va namoz vaqtlari bir ilovada. Keyingi namozgacha qolgan vaqt sanab turadi, azon eslatmasi bor.",
    features: [
      "114 sura ro'yxati",
      "Qorilar tanlovi",
      "Namoz vaqtlari",
      "Azon eslatmasi",
      "Qidiruv",
      "Telefonga moslashgan",
    ],
    shots: ["Bosh ekran", "Suralar", "Pastki qism", "Telefonda"],
    listedAt: "2026-09-11",
  },
];

function withShots(template) {
  const files = ["wide", "s1", "s2", "mobile"];
  return {
    ...template,
    card: `${template.dir}/card.webp`,
    wide: `${template.dir}/wide.webp`,
    gallery: template.shots.map((label, i) => ({
      label,
      src: `${template.dir}/${files[i]}.webp`,
    })),
  };
}

export function getTemplates(categorySlug) {
  const all = templates.map((t) => withShots(t));
  if (!categorySlug) return all;
  return all.filter((t) => t.category === categorySlug);
}

export function getTemplate(slug) {
  const found = templates.find((t) => t.slug === slug);
  return found ? withShots(found) : null;
}

export function getCategory(slug) {
  return categories.find((c) => c.slug === slug) || null;
}

export function categoryName(slug) {
  const found = getCategory(slug);
  return found ? found.name : slug;
}

export function countByCategory(slug) {
  return templates.filter((t) => t.category === slug).length;
}

// Dasturchilar ro'yxati. Dasturchi paneli shu yerdan o'qiydi.
export const developers = [KOMILJON, TOLIBJON];

export function getByDeveloper(name) {
  return getTemplates().filter((t) => t.developer.name === name);
}

export function getByDeveloperKey(key) {
  return getTemplates().filter((t) => t.developer.key === key);
}

export function developerByKey(key) {
  return developers.find((d) => d.key === key) || null;
}
