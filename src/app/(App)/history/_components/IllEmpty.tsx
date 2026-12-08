import type { ReactNode } from "react";
import { withBase } from "@/Url/Url";
import { cn } from "@/lib/utils";

/**
 * Keadaan kosong bergambar (Riwayat, Audio saya, YouTube): ilustrasi garis tinta + 1 judul + 1 kalimat + 1 aksi.
 * Gelap: ilustrasi di atas lembar kertas (.ill-plate) supaya garis tinta tetap terbaca.
 */
export default function IllEmpty({
  ill,
  title,
  sub,
  action,
  wide,
  className,
}: {
  /** nama file di /landing/ill tanpa ekstensi */
  ill: string;
  title: string;
  sub?: ReactNode;
  action?: ReactNode;
  /** ilustrasi lebar (hero/start/cta) vs ikon persegi */
  wide?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("rise flex flex-col items-center px-6 py-12 text-center sm:py-16 desk:py-10", className)}>
      <span className={cn("ill-plate inline-block", !wide && "ill-plate-sm")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={withBase(`/landing/ill/${ill}.webp`)}
          alt=""
          width={wide ? 872 : 192}
          height={wide ? 900 : 192}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={cn("h-auto select-none", wide ? "w-[180px] sm:w-[220px] desk:w-[150px]" : "size-20 desk:size-16")}
        />
      </span>
      <p className="mt-6 font-display text-[20px] font-semibold tracking-[-0.025em] text-fg desk:mt-4 desk:text-[16px]">{title}</p>
      {sub && <p className="mt-2 max-w-sm text-[14.5px] leading-relaxed text-fg-2 desk:text-[13px]">{sub}</p>}
      {action && <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 desk:mt-4">{action}</div>}
    </div>
  );
}
