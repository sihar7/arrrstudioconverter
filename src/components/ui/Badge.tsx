import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "accent" | "ok" | "warn" | "err";

const tones: Record<Tone, string> = {
  neutral: "text-fg-2",
  accent: "text-fg [&>span:first-child]:bg-brand [&>span:first-child]:shadow-[0_0_0_1.5px_var(--fg)]",
  ok: "text-ok",
  warn: "text-warn",
  err: "text-err",
};

/** Status ringkas: titik + teks, tanpa bingkai (warna tidak jadi satu-satunya penanda — selalu ada teks) */
export default function Badge({ tone = "neutral", children, className, dot = true }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-current/25 px-2.5 text-[12px] font-semibold desk:h-5 desk:px-2 desk:text-[11px]",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
