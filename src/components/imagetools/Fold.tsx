import type { ReactNode } from "react";
import { NavArrowDown } from "iconoir-react";
import { cn } from "@/lib/utils";
import { withBase } from "@/Url/Url";

/**
 * Lipatan opsi teknis (native <details>: tanpa state/listener, keyboard & pembaca layar gratis).
 * Baris judul setinggi 44px supaya enak disentuh; `meta` = ringkasan nilai saat ini di kanan.
 */
export default function Fold({
  title,
  meta,
  children,
  defaultOpen,
  className,
}: {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details open={defaultOpen} className={cn("group/fold", className)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[8px] text-[14px] font-semibold text-fg-2 outline-none transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent desk:min-h-9 desk:text-[13px] [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate">{title}</span>
        <span className="flex shrink-0 items-center gap-2 text-[12.5px] font-medium tabular-nums text-fg-3">
          {meta}
          <NavArrowDown width={16} height={16} aria-hidden="true" className="transition-transform duration-200 ease-[var(--ease)] group-open/fold:rotate-180" />
        </span>
      </summary>
      <div className="pb-1 pt-3">{children}</div>
    </details>
  );
}

/** Ilustrasi garis tinta "Studio Kertas" (public/landing/ill). Gelap: di atas lembar kertas (.ill-plate) supaya garis terbaca. */
export function Ill({ name, w, h, className, small }: { name: string; w: number; h: number; className?: string; small?: boolean }) {
  return (
    <span className={cn("ill-plate inline-block", small && "ill-plate-sm", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={withBase(`/landing/ill/${name}.webp`)} alt="" width={w} height={h} decoding="async" draggable={false} className="block h-auto w-full select-none" />
    </span>
  );
}
