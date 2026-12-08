import { withBase } from "@/Url/Url";
import { cn } from "@/lib/utils";

/**
 * Potongan kecil "Studio Kertas" untuk halaman Roblox (Pengaturan, Upload, Spoof):
 * ilustrasi garis tinta + nomor langkah bulatan amber. Sumber pola: templates/landing/_components/Paper.tsx.
 */

/** Ilustrasi garis tinta transparan dari public/landing/ill (dekoratif → alt kosong) */
export function Ill({ name, w, h, className, eager }: { name: string; w: number; h: number; className?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={withBase(`/landing/ill/${name}.webp`)}
      alt=""
      width={w}
      height={h}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className={cn("h-auto select-none", className)}
    />
  );
}

/** Nomor langkah besar: bulatan amber bergaris tinta. done = centang. */
export function StepMark({ n, done, className }: { n: number; done?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full font-display text-[19px] font-semibold tabular-nums ring-[1.5px] ring-fg transition-colors duration-300 desk:size-8 desk:text-[14px]",
        done ? "bg-fg text-bg" : "bg-brand text-on-brand",
        className,
      )}
    >
      {done ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      ) : (
        n
      )}
    </span>
  );
}
