import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Kartu "Studio Kertas": lembar putih (gelap: tinta hangat) bersudut 10px, bayangan lembut, tanpa garis di tema terang.
 * App desktop: panel datar 12px.
 */
export default function CardBox({ className, children, as: Tag = "section" }: { className?: string; children: ReactNode; as?: "section" | "div" | "aside" }) {
  return (
    <Tag
      className={cn(
        "rounded-[10px] border border-line/60 bg-surface shadow-[var(--elev-2)] light:border-transparent desk:rounded-[12px] desk:shadow-none desk:light:border-line/70",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** Kepala kartu: nomor langkah (bulatan amber bergaris tinta) supaya urutan pakai langsung terbaca */
export function CardHeader({ title, aside, step, className }: { title: ReactNode; aside?: ReactNode; step?: number; className?: string }) {
  return (
    <div className={cn("flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 pb-1 pt-5 desk:min-h-12 desk:px-4 desk:py-2", className)}>
      <h2 className="flex items-center gap-3 font-display text-[18px] font-semibold tracking-[-0.015em] text-fg desk:gap-2 desk:text-[14px]">
        {step != null && (
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-full bg-brand text-[13px] font-bold tabular-nums text-on-brand ring-[1.5px] ring-fg desk:size-5 desk:text-[11px]"
          >
            {step}
          </span>
        )}
        {title}
      </h2>
      {aside}
    </div>
  );
}
