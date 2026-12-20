// Skrinshot. src berilsa rasm, berilmasa kulrang o'rin chiqadi.
export default function Shot({ src, label = "Skrinshot", ratio = "4 / 3", className = "" }) {
  if (src) {
    return (
      <img
        src={src}
        alt={label}
        loading="lazy"
        className={`block h-full w-full object-cover object-top ${className}`}
        style={{ aspectRatio: ratio }}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-center bg-fill text-xs text-muted ${className}`}
      style={{ aspectRatio: ratio }}
    >
      {label}
    </div>
  );
}
