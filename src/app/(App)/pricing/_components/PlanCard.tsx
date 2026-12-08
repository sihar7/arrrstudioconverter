"use client";

import type { ReactNode } from "react";
import { Plus } from "iconoir-react";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { usePlans } from "@/hooks/usePlans";
import type { PaidPlanId } from "@/lib/schemas/plans";
import { Rays } from "@/components/shared/Doodles";
import { planSpecs, planUnlocks, prevPlan } from "./planSpec";

interface Props {
  id: PaidPlanId;
  price: ReactNode;
  billed: string;
  /** Plan unggulan → kartu tinta (seperti kartu "Fitur Andalan" di landing) */
  featured?: boolean;
  current?: boolean;
  action: ReactNode;
}

/**
 * Kartu plan "Studio Kertas": nama · untuk siapa · harga besar · CTA · 3 angka utama · "Semua di X, plus" (maks 3).
 * Sengaja pendek supaya kartu bisa dibandingkan sekilas; daftar lengkap ada di tabel "Bandingkan semua fitur".
 */
export default function PlanCard({ id, price, billed, featured, current, action }: Props) {
  const { t, f } = useT();
  const { plans, tokens } = usePlans();
  const specs = planSpecs(plans[id], t, tokens);
  const unlocks = planUnlocks(id, plans, t);
  const prev = prevPlan(id);

  return (
    <article
      aria-labelledby={`plan-${id}`}
      className={cn(
        "rise relative flex flex-col overflow-hidden p-6 sm:p-7 desk:p-5",
        featured && "max-md:order-first",
        featured
          ? "rounded-[14px] bg-ink text-ink-fg ring-[1.5px] ring-brand/45 light:ring-0 desk:rounded-[12px]"
          : "rounded-[10px] border border-line/60 bg-surface shadow-[var(--elev-2)] light:border-transparent desk:rounded-[12px] desk:shadow-none desk:light:border-line/70",
      )}
    >
      {featured && <Rays className="pointer-events-none absolute right-6 top-5 w-6 text-brand" />}

      <div className="flex min-h-6 items-center gap-3 pr-8">
        <h2 id={`plan-${id}`} className="font-display text-[19px] font-semibold tracking-[-0.02em] desk:text-[16px]">
          {t.plan.names[id]}
        </h2>
        {(current || featured) && (
          <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] font-semibold", featured ? "text-brand" : "text-fg-2")}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {current ? t.pricing.current : t.pricing.popular}
          </span>
        )}
      </div>
      <p className={cn("mt-1.5 text-[14px] md:min-h-[2lh] leading-snug", featured ? "text-ink-fg-2" : "text-fg-2")}>{t.plan.taglines[id]}</p>

      {/* flex-wrap: harga coret turun ke baris sendiri, "/bulan" ikut membungkus di kartu sempit */}
      <div className="mt-6 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">{price}</div>
      <p className={cn("mt-1.5 text-[12.5px] md:min-h-[2lh] leading-snug", featured ? "text-ink-fg-2" : "text-fg-3")}>{billed}</p>

      <div className="mt-5">{action}</div>

      <dl className={cn("mt-7 border-t", featured ? "border-ink-fg/15" : "border-line/70")}>
        {specs.map((s) => (
          <div key={s.label} className={cn("flex items-baseline justify-between gap-3 border-b py-2.5", featured ? "border-ink-fg/15" : "border-line/70")}>
            <dt className={cn("text-[13px]", featured ? "text-ink-fg-2" : "text-fg-3")}>{s.label}</dt>
            <dd className="text-right text-[14px] font-semibold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      {prev && unlocks.length > 0 && (
        <div className="mt-6">
          <p className={cn("text-[13px] font-semibold", featured ? "text-ink-fg" : "text-fg")}>{f(t.pricing.plus, { plan: t.plan.names[prev] })}</p>
          <ul className="mt-3 flex flex-col gap-2.5">
            {unlocks.map((u) => (
              <li key={u} className={cn("flex gap-2.5 text-[14px] leading-snug", featured ? "text-ink-fg-2" : "text-fg-2")}>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-brand text-on-brand",
                    !featured && "ring-[1.5px] ring-fg",
                  )}
                >
                  <Plus width={11} height={11} strokeWidth={2.6} />
                </span>
                {u}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
