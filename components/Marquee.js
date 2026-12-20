// To'xtovsiz yuruvchi lenta. Ro'yxat ikki marta chiqadi — shuning uchun uzluksiz ko'rinadi.
export default function Marquee({ items, className = "" }) {
  const doubled = [...items, ...items];

  return (
    <div
      className={`overflow-hidden ${className}`}
      style={{
        maskImage: "linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)",
        WebkitMaskImage: "linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)",
      }}
    >
      <div className="marquee-track flex w-max gap-3">
        {doubled.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="rounded-full border border-line bg-white px-5 py-2.5 text-sm whitespace-nowrap text-slate"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
