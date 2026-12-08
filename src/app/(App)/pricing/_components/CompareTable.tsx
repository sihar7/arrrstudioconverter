"use client";

import { Fragment, useState } from "react";
import { Check, Minus, NavArrowDown } from "iconoir-react";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { usePlans } from "@/hooks/usePlans";
import { PLAN_IDS, type PlanId, type PublicPlanId } from "@/lib/schemas/plans";
import { compareGroups, type CompareValue } from "./planSpec";

/**
 * "Bandingkan semua fitur" — dilipat secara bawaan (kartu plan sudah cukup untuk memilih).
 * Dibuka → tabel semua batas per plan; kolom label menempel di kiri saat tabel digeser di HP.
 */
export default function CompareTable({ featured, current }: { featured: PublicPlanId; current: PlanId }) {
  const { t } = useT();
  const { plans, tokens } = usePlans();
  const [open, setOpen] = useState(false);
  const c = t.pricing.compare;

  return (
    <section aria-labelledby="compare-toggle" className="flex flex-col items-stretch">
      <button
        id="compare-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="compare-table"
        onClick={() => setOpen((v) => !v)}
        className="state-layer group flex min-h-14 items-center justify-between gap-4 rounded-[10px] border-[1.5px] border-fg/80 px-5 text-left transition-colors duration-200 hover:bg-fg/[0.04] desk:min-h-11 desk:rounded-[10px] desk:px-4"
      >
        <span className="flex flex-col">
          <span className="text-[16px] font-semibold tracking-[-0.01em] desk:text-[14px]">{t.pricing.compareOpen}</span>
          <span className="text-[13px] text-fg-3 desk:hidden">{t.pricing.compareSub}</span>
        </span>
        <NavArrowDown
          width={20}
          height={20}
          aria-hidden="true"
          className={cn("shrink-0 transition-transform duration-300 ease-[var(--ease)]", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          id="compare-table"
          className="rise mt-3 overflow-x-auto overscroll-x-contain rounded-[10px] border border-line/60 bg-surface shadow-[var(--elev-2)] light:border-transparent desk:shadow-none desk:light:border-line/70"
        >
          <table className="w-full min-w-[680px] border-collapse text-[13.5px]">
            <caption className="sr-only">{t.pricing.compareOpen}</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-surface px-4 py-4 text-left text-[12.5px] font-semibold text-fg-3 sm:px-5">
                  {c.feature}
                </th>
                {PLAN_IDS.map((id) => (
                  <th
                    key={id}
                    scope="col"
                    className={cn("px-3 py-4 text-left align-bottom", id === featured && "bg-brand/[0.12] light:bg-brand/25")}
                  >
                    <span className="block text-[15px] font-semibold tracking-[-0.01em]">{t.plan.names[id]}</span>
                    {id === current && <span className="mt-0.5 block text-[11.5px] font-medium text-fg-3">{t.pricing.current}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareGroups(plans, t, tokens).map((g) => (
                <Fragment key={g.title}>
                  <tr>
                    <th
                      scope="colgroup"
                      colSpan={PLAN_IDS.length + 1}
                      className="sticky left-0 bg-paper px-4 pb-2 pt-5 text-left text-[13px] font-semibold text-fg sm:px-5"
                    >
                      {g.title}
                    </th>
                  </tr>
                  {g.rows.map((r) => (
                    <tr key={r.label} className="border-t border-line/60">
                      <th scope="row" className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-medium text-fg-2 sm:px-5">
                        {r.label}
                      </th>
                      {PLAN_IDS.map((id) => (
                        <td key={id} className={cn("px-3 py-3 tabular-nums", id === featured && "bg-brand/[0.12] light:bg-brand/25")}>
                          <Value v={r.values[id]} yes={c.yes} no={c.no} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Value({ v, yes, no }: { v: CompareValue; yes: string; no: string }) {
  if (v === true)
    return (
      <>
        <Check width={18} height={18} strokeWidth={2.2} aria-hidden="true" />
        <span className="sr-only">{yes}</span>
      </>
    );
  if (v === false)
    return (
      <>
        <Minus width={18} height={18} className="text-fg-3" aria-hidden="true" />
        <span className="sr-only">{no}</span>
      </>
    );
  return <span className="text-fg">{v}</span>;
}
