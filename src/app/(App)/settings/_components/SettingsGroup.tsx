import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bagian pengaturan bertajuk besar (ala seksi landing): judul display + satu kalimat, lalu baris-baris pengaturan
 * di atas kertas (tanpa kartu). scroll-mt supaya lompatan dari navigasi kiri tidak tertutup header.
 */
export default function SettingsSection({ id, title, sub, children }: { id: string; title: string; sub: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-[calc(var(--nav-h)+24px)] desk:scroll-mt-4">
      <h2 id={`${id}-h`} className="font-display text-[clamp(26px,2.6vw,34px)] font-medium leading-tight tracking-[-0.035em] text-fg desk:text-[20px] desk:tracking-[-0.02em]">
        {title}
      </h2>
      <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-fg-2 desk:mt-1 desk:text-[13px]">{sub}</p>
      <div className="mt-6 flex flex-col border-t-[1.5px] border-fg desk:mt-4">{children}</div>
    </section>
  );
}

/** Satu baris: label (+ penjelasan) kiri, kontrol kanan; HP bertumpuk. Garis tipis antarbaris. */
export function SettingRow({ label, hint, children, className, labelFor }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string; labelFor?: string }) {
  return (
    <div className={cn("grid gap-3 border-b border-line/70 py-5 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] md:gap-8 desk:py-3.5 desk:md:grid-cols-[200px_minmax(0,1fr)]", className)}>
      <div className="min-w-0">
        {labelFor ? (
          <label htmlFor={labelFor} className="text-[15px] font-semibold text-fg desk:text-[13px]">
            {label}
          </label>
        ) : (
          <p className="text-[15px] font-semibold text-fg desk:text-[13px]">{label}</p>
        )}
        {hint && <p className="mt-1 text-[13px] leading-relaxed text-fg-3 desk:text-[12px]">{hint}</p>}
      </div>
      <div className="min-w-0 md:self-center">{children}</div>
    </div>
  );
}
