// Skrinshotni serverdan o'tkazib beruvchi — manzil YO'L ichida.
//
// Nega yo'lda, so'rov parametrida emas?
// Netlify CDN si Next.js javoblariga "keshni faqat __nextDataReq va _rsc
// bo'yicha ajrat" qoidasini qo'yadi. Agar saytni ?u= orqali uzatsak, CDN
// hamma saytni bir xil deb biladi va birinchi olingan skrinshotni
// hammasiga qaytaradi — aynan shu xato bo'lgan edi.
// Yo'ldagi bo'lak esa har doim kesh kalitining bir qismi, shuning uchun
// bu yerda chalkashish bo'lishi mumkin emas.
//
// Ko'rinishi:  /api/shot/img/<base64url(sayt)>/wide

import { proxyShot } from "@/app/api/shot/shared";

export const maxDuration = 30;

export async function GET(request, { params }) {
  const { site, variant } = await params;
  let url = "";
  try {
    // base64url -> matn
    const b64 = site.replace(/-/g, "+").replace(/_/g, "/");
    url = Buffer.from(b64, "base64").toString("utf8");
  } catch {
    url = "";
  }
  return proxyShot(url, variant);
}
