// Eski ko'rinish: /api/shot/img?u=<sayt>&v=wide
// Avval joylangan shablonlar shu manzilni saqlab qolgan, shuning uchun
// ishlab turishi kerak. Yangilari yo'l ko'rinishini ishlatadi.

import { proxyShot } from "@/app/api/shot/shared";

export const maxDuration = 30;

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  return proxyShot(params.get("u") || "", params.get("v") || "wide");
}
