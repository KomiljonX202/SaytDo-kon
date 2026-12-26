import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthForm from "@/components/AuthForm";
import { SESSION_COOKIE, readSession } from "@/lib/auth";
import { getDeveloper } from "@/lib/store";
import { SITE_NAME } from "@/lib/config";

export const metadata = {
  title: `Ro'yxatdan o'tish — ${SITE_NAME}`,
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function Royxat() {
  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  // Hisob o'chirilgan bo'lsa eski cookie bilan /dasturchi ga yubormaymiz —
  // aks holda ikki sahifa bir-biriga cheksiz yo'naltiradi.
  if (session && (await getDeveloper(session.login))) redirect("/dasturchi");

  return (
    <>
      <Header />

      <div className="mx-auto max-w-[1180px] px-6 pt-32 pb-24 sm:px-12 sm:pt-40">
        <div className="mx-auto max-w-[420px]">
          <h1 className="anim-rise mb-3 text-[34px] leading-[1.1] font-semibold tracking-[-1px]">
            Dasturchi bo'lib qo'shiling
          </h1>
          <p
            className="anim-rise mb-8 text-[16px] leading-[1.6] text-muted"
            style={{ animationDelay: "80ms" }}
          >
            Uch narsa so'raymiz, boshqa hech nima kerak emas. Keyin saytlaringizni
            joylashtirib, sotuvni kuzatib turasiz.
          </p>

          <div className="anim-rise" style={{ animationDelay: "160ms" }}>
            <AuthForm mode="register" />
          </div>

          <p className="mt-8 text-[15px] leading-[1.6] text-muted">
            Allaqachon ro'yxatdan o'tganmisiz?{" "}
            <Link href="/kirish" className="link-sweep font-medium text-ink">
              Kiring
            </Link>
          </p>
        </div>
      </div>

      <Footer />
    </>
  );
}
