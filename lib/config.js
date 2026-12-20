// Sayt nomi. Shu yerda o'zgartirsangiz, hamma joyda almashadi.
export const SITE_NAME_A = "Sayt";
export const SITE_NAME_B = "Do'kon";
export const SITE_NAME = SITE_NAME_A + SITE_NAME_B;

// Telegram foydalanuvchi nomingiz. @ belgisisiz yozing.
// Buyurtma tugmasi mijozni shu akkauntga olib o'tadi.
export const TELEGRAM_USERNAME = "X_717XX";

// Har sotuvdan dasturchiga tegadigan ulush. 0.7 = 70 foiz dasturchiga,
// 30 foiz platformaga. Kelishuvga qarab shu yerda o'zgartirasiz.
export const DEVELOPER_SHARE = 0.7;

// Saytning internetdagi manzili. Netlify'da avtomatik to'ldiriladi;
// o'z domeningiz bo'lsa, Netlify sozlamalarida SITE_URL ni yozasiz.
export const SITE_URL = (
  process.env.SITE_URL ||
  process.env.URL ||
  "http://localhost:5000"
).replace(/\/$/, "");
