"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Crown, Discord, QrCode } from "iconoir-react";
import { useMeQuery, baseApi } from "@/store/api/baseApi";
import { useAppDispatch } from "@/store/hooks";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks/useToast";
import { ApiError, cn, formatDate } from "@/lib/utils";
import { rupiah } from "@/lib/planFeatures";
import { BILLING_PERIODS, PAID_PLANS, PLAN_PRICE, planTotal, type BillingMonths, type PaidPlanId } from "@/lib/schemas/plans";
import { usePlans } from "@/hooks/usePlans";
import Link from "next/link";
import PageHero from "@/components/shared/PageHero";
import { Petal } from "@/components/shared/Doodles";
import CardBox, { CardHeader } from "@/components/shared/CardBox";
import Button, { ButtonLink } from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Segmented from "@/components/ui/Segmented";
import Skeleton from "@/components/ui/Skeleton";
import type { UserPlan } from "@/type/auth";
import type { BillingInfo, Order, OrderDetail, OrderStatus } from "@/type/billing";
import { createOrder, getBilling, getOrder } from "../_service/billing.service";
import PlanCard from "./PlanCard";
import CheckoutDialog from "./CheckoutDialog";
import CompareTable from "./CompareTable";
import { planSpecs } from "./planSpec";

/** Plan unggulan ("Paling populer") — kartu tinta */
const POPULAR: PaidPlanId = "pro";

const STATUS_TONE: Record<OrderStatus, "neutral" | "ok" | "warn" | "err"> = {
  awaiting: "warn",
  confirming: "warn",
  paid: "ok",
  rejected: "err",
  expired: "neutral",
  cancelled: "neutral",
};

export default function PricingScreen() {
  const { t, f, lang } = useT();
  const toast = useToast();
  const dispatch = useAppDispatch();
  const { data: me } = useMeQuery();
  const { plans, tokens } = usePlans();
  const [months, setMonths] = useState<BillingMonths>(1);
  const [billing, setBilling] = useState<{ info: BillingInfo; plan: UserPlan; orders: Order[] } | null>(null);
  const [checkout, setCheckout] = useState<OrderDetail | null>(null);
  const [buying, setBuying] = useState<string | null>(null);

  const load = useCallback(() => {
    getBilling()
      .then(setBilling)
      .catch(() => {});
  }, []);
  useEffect(load, [load]);

  const loggedIn = Boolean(me?.user);
  const plan = billing?.plan ?? me?.plan ?? { id: "free" as const, expiresAt: null };
  const period = BILLING_PERIODS.find((p) => p.months === months)!;

  const buy = async (p: PaidPlanId) => {
    setBuying(p);
    try {
      const r = await createOrder(p, months);
      setCheckout(r.order);
      load();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : String(e), "err");
    } finally {
      setBuying(null);
    }
  };

  const resume = async (o: Order) => {
    setBuying(o.id);
    try {
      setCheckout((await getOrder(o.id)).order);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : String(e), "err");
    } finally {
      setBuying(null);
    }
  };

  // Status order berubah (dibayar / dikonfirmasi admin) → segarkan plan & kuota di seluruh app
  const onOrderChange = useCallback(
    (o: OrderDetail) => {
      setCheckout(o);
      load();
      if (o.status === "paid") dispatch(baseApi.util.invalidateTags(["Me"]));
    },
    [load, dispatch],
  );

  const paidAction = (id: PaidPlanId) => {
    if (!loggedIn) {
      return (
        <ButtonLink href="/login?next=/pricing" variant={id === POPULAR ? "brand" : "outline"} className="w-full">
          {t.pricing.loginToBuy}
        </ButtonLink>
      );
    }
    if (billing && !billing.info.enabled) {
      return (
        <ButtonLink href={me?.auth.inviteUrl ?? "#"} target="_blank" rel="noreferrer" variant={id === POPULAR ? "brand" : "outline"} className="w-full" icon={<Discord aria-hidden="true" />}>
          {t.pricing.contact}
        </ButtonLink>
      );
    }
    const label = plan.id === id ? t.pricing.extend : plan.id !== "free" ? f(t.pricing.switchTo, { plan: t.plan.names[id] }) : t.pricing.pay;
    return (
      <Button
        variant={id === POPULAR ? "brand" : "outline"}
        className="w-full"
        loading={buying === id}
        disabled={buying != null || (plan.expiresAt === null && plan.id === id)}
        onClick={() => buy(id)}
        icon={<QrCode aria-hidden="true" />}
      >
        {label}
      </Button>
    );
  };

  const price = (id: PaidPlanId, featured: boolean) => {
    const total = planTotal(id, months);
    const monthly = Math.round(total / months / 100) * 100;
    return {
      node: (
        <>
          {period.discount > 0 && (
            <span className={cn("basis-full text-[14px] tabular-nums line-through", featured ? "text-ink-fg-2" : "text-fg-3")}>{rupiah(PLAN_PRICE[id])}</span>
          )}
          <span className="font-display text-[40px] font-medium leading-none tabular-nums tracking-[-0.045em] xl:text-[36px] 2xl:text-[40px] desk:text-[30px]">
            {rupiah(monthly)}
          </span>
          <span className={cn("text-[14px]", featured ? "text-ink-fg-2" : "text-fg-3")}>{t.pricing.perMonth}</span>
        </>
      ),
      billed: months > 1 ? f(t.pricing.billed, { total: rupiah(total), months: t.pricing.months[months] }) : t.pricing.billedMonthly,
    };
  };

  const freeSpecs = planSpecs(plans.free, t, tokens);
  const off = billing != null && !billing.info.enabled;
  const freeMine = loggedIn && plan.id === "free";

  return (
    <div className="flex flex-col gap-8 desk:gap-5">
      <PageHero eyebrow={t.pricing.eyebrow} title={t.pricing.title} sub={t.pricing.sub} ill={{ name: "cta", w: 918, h: 754 }}>
        {plan.id !== "free" && (
          <p className="inline-flex items-center gap-2.5 text-[14px] font-medium text-hero-fg">
            <Crown width={18} height={18} className="shrink-0" aria-hidden="true" />
            {plan.expiresAt
              ? f(t.pricing.activeUntil, { plan: t.plan.names[plan.id], date: formatDate(plan.expiresAt, lang) })
              : f(t.pricing.activeForever, { plan: t.plan.names[plan.id] })}
          </p>
        )}
      </PageHero>

      {/* Durasi berlangganan mengubah semua harga di bawahnya → tepat di atas kartu */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] font-semibold tracking-[-0.01em] max-sm:hidden">{t.pricing.period}</p>
        <Segmented
          label={t.pricing.period}
          value={months}
          onChange={setMonths}
          className="w-full sm:w-[420px]"
          options={BILLING_PERIODS.map((p) => ({
            value: p.months,
            label: p.discount ? `${t.pricing.months[p.months]} · -${Math.round(p.discount * 100)}%` : t.pricing.months[p.months],
          }))}
        />
      </div>

      <section aria-label={t.pricing.title} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 xl:gap-3.5 2xl:gap-5">
        {PAID_PLANS.map((id) => {
          const featured = id === POPULAR;
          const p = price(id, featured);
          return <PlanCard key={id} id={id} featured={featured} current={plan.id === id} price={p.node} billed={p.billed} action={paidAction(id)} />;
        })}
      </section>

      {/* Free = pita CTA amber (pola landing), bukan kartu kelima: pilihan "tetap gratis" tanpa bersaing dengan plan berbayar */}
      <section
        aria-labelledby="plan-free"
        className="rise relative isolate grid gap-6 overflow-hidden rounded-[18px] bg-brand px-6 py-7 text-on-brand ring-[1.5px] ring-[color-mix(in_oklab,var(--on-brand)_14%,transparent)] sm:px-10 md:grid-cols-[1fr_auto] md:items-center md:gap-10 desk:rounded-[14px] desk:px-6 desk:py-5"
      >
        <Petal className="pointer-events-none absolute -right-14 -top-16 -z-10 w-[170px] -rotate-6 text-[color-mix(in_oklab,var(--brand)_70%,#fff)] max-md:hidden" />
        <div className="min-w-0">
          <h2 id="plan-free" className="font-display text-[clamp(24px,2.4vw,32px)] font-medium leading-[1.15] tracking-[-0.03em] desk:text-[20px]">
            {freeMine ? `${t.plan.names.free} · ${t.pricing.current}` : t.pricing.freeTitle}
          </h2>
          <p className="mt-2 text-[15px] text-on-brand-2 desk:text-[13.5px]">
            {freeMine ? `Rp0 — ${t.plan.taglines.free}` : `${t.plan.names.free} · Rp0 — ${t.plan.taglines.free}`}
          </p>
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            {freeSpecs.map((s) => (
              <div key={s.label}>
                <dt className="text-[12.5px] text-on-brand-2">{s.label}</dt>
                <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Link
          href="/converter"
          className="state-layer inline-flex h-12 items-center justify-center gap-2 justify-self-start rounded-full bg-on-brand px-6 text-[15px] font-semibold text-brand transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px desk:h-10 desk:rounded-[8px]"
        >
          {t.pricing.startFree}
          <ArrowUpRight width={17} height={17} strokeWidth={2} aria-hidden="true" />
        </Link>
      </section>

      <p className={cn("flex max-w-3xl gap-2.5 text-[13.5px] leading-relaxed", off ? "text-warn" : "text-fg-3")}>
        <QrCode width={18} height={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        {off ? t.pricing.billingOff : t.pricing.note}
      </p>

      <CompareTable featured={POPULAR} current={plan.id} />

      {loggedIn && (
        <CardBox>
          <CardHeader title={t.pricing.orders} />
          {!billing ? (
            <div className="flex flex-col gap-2 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : billing.orders.length === 0 ? (
            <p className="px-5 pb-6 pt-2 text-[14px] text-fg-3">{t.pricing.ordersEmpty}</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {billing.orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">
                      {t.plan.names[o.plan]} · {t.pricing.months[o.months]}
                    </p>
                    <p className="mt-0.5 font-mono text-[12px] text-fg-3">
                      {o.id} · {formatDate(o.createdAt, lang)}
                    </p>
                  </div>
                  <p className="font-mono text-[14px] tabular-nums text-fg-2">{rupiah(o.amount)}</p>
                  <Badge tone={STATUS_TONE[o.status]}>{t.pricing.status[o.status]}</Badge>
                  {(o.status === "awaiting" || o.status === "confirming") && (
                    <Button size="sm" variant="outline" loading={buying === o.id} onClick={() => resume(o)}>
                      {t.pricing.resume}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBox>
      )}

      <CheckoutDialog order={checkout} onClose={() => setCheckout(null)} onChange={onOrderChange} />
    </div>
  );
}
