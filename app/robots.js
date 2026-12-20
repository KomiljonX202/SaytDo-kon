import { SITE_URL } from "@/lib/config";

// Qidiruv tizimlari uchun qoidalar. Yashirin sahifalar yopiladi.
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/komiljon", "/dasturchi", "/kirish", "/royxat", "/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
