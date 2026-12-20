import Link from "next/link";
import Shot from "./Shot";
import { categoryName } from "@/lib/data";
import { formatPrice } from "@/lib/format";

export default function TemplateCard({ template, compact = false }) {
  return (
    <Link
      href={`/templates/${template.slug}`}
      className="group block overflow-clip rounded-xl border border-line bg-white transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1.5 hover:border-muted/50 hover:shadow-[0_14px_38px_rgba(17,18,13,0.13)]"
    >
      <div className="overflow-clip border-b border-line">
        <Shot
          src={template.card}
          label={`${template.title} shabloni`}
          className="transition-transform duration-[600ms] ease-out group-hover:scale-[1.06]"
        />
      </div>
      <div className={compact ? "p-4" : "p-5"}>
        <div className="mb-1.5 text-xs text-muted">{categoryName(template.category)}</div>
        <div
          className={`mb-4 font-medium transition-colors group-hover:text-accent ${compact ? "text-base" : "text-lg"}`}
        >
          {compact ? template.title : `${template.title} — ${template.tagline}`}
        </div>
        <div className="flex items-center">
          <span className="text-[17px] font-semibold text-accent">
            {formatPrice(template.price)}
          </span>
          {!compact && (
            <span className="ml-auto text-[13px] text-muted transition-transform group-hover:translate-x-1">
              Demo →
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
