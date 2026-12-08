import type { ReactNode } from "react";
import { withBase } from "@/Url/Url";
import { cn } from "@/lib/utils";

/** Ilustrasi garis tinta (public/landing/ill) yang cocok untuk keadaan kosong */
export type EmptyArt = "upload" | "history" | "preview" | "approve" | "start" | "smart";

const ART: Record<EmptyArt, string> = {
  upload: "icon-upload",
  history: "icon-history",
  preview: "icon-preview",
  approve: "icon-approve",
  start: "start",
  smart: "smart",
};

/**
 * Keadaan kosong "Studio Kertas": ilustrasi garis tinta (art) ATAU ikon di bulatan amber bergaris tinta,
 * lalu satu judul + satu kalimat + satu tombol. Di tema gelap ilustrasi duduk di atas .ill-plate (lembar kertas).
 * art tanpa icon → ilustrasi saja; tanpa art → ikon (API lama tetap jalan).
 */
export default function EmptyState({
  icon,
  title,
  sub,
  action,
  art,
  className,
}: {
  icon?: ReactNode;
  title: string;
  sub?: string;
  action?: ReactNode;
  art?: EmptyArt;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center desk:py-10", className)}>
      {art ? (
        <span className="ill-plate ill-plate-sm block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(`/landing/ill/${ART[art]}.webp`)} alt="" width={132} height={132} loading="lazy" decoding="async" className="size-[132px] object-contain desk:size-[112px]" />
        </span>
      ) : (
        icon && (
          <span aria-hidden="true" className="ink-dot grid size-16 place-items-center rounded-full [&_svg]:size-[26px]">
            {icon}
          </span>
        )
      )}
      <p className="mt-5 font-display text-[19px] font-semibold tracking-[-0.03em] desk:text-[16px]">{title}</p>
      {sub && <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-fg-2 desk:text-[13px]">{sub}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
