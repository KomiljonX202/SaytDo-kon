"use client";

// Ombor javob bermay qolganda chiqadi — bo'sh yoki noto'g'ri ma'lumot
// ko'rsatgandan ko'ra shunisi to'g'ri.
export default function Xato() {
  return (
    <div className="mx-auto max-w-[520px] px-6 py-40 text-center">
      <h1 className="mb-3 text-[30px] font-semibold tracking-[-0.8px]">Bir soniya…</h1>
      <p className="mb-8 text-[16px] leading-[1.6] text-muted">
        Server hozir javob bermadi. Ma'lumotlaringiz joyida — sahifani yangilang.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-full bg-ink px-8 py-4 text-base font-medium text-[#FFFBF4]"
      >
        Yangilash
      </button>
    </div>
  );
}
