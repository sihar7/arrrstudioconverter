"use client";

import Link from "next/link";
import { ArrowUpRight, Discord } from "iconoir-react";
import Url from "@/Url/Url";
import { useT } from "@/hooks/useT";
import { useHydrated } from "@/hooks/useHydrated";
import { getDesktop } from "@/type/desktop";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/shared/Logo";
import { NAV } from "../header/Header";

/**
 * Footer "Studio Kertas": panel tinta bersudut atas membulat yang duduk di atas kertas (acuan referensi) —
 * logo + tagline · kolom tautan · baris legal. withTabBar: ruang untuk tab bar bawah di layar sentuh.
 */
export default function Footer({ withTabBar = false }: { withTabBar?: boolean }) {
  const { t } = useT();
  const f = t.footer;
  const hydrated = useHydrated();
  // App desktop = fokus fitur: tanpa footer marketing (bahasa & tema ada di title bar)
  if (hydrated && getDesktop()) return null;
  const col = "text-[14px] font-semibold text-ink-fg";
  const link = "link-line text-[13.5px] text-ink-fg-2 transition-colors hover:text-ink-fg";

  return (
    <footer className={cn("bg-paper desk:hidden", withTabBar && "pb-[calc(68px+env(safe-area-inset-bottom))] tabless:pb-0")}>
      <div className="mx-auto max-w-[1180px] px-3 sm:px-8">
        <div className="rounded-t-[22px] bg-ink px-6 text-ink-fg sm:px-12">
          <div className="grid gap-12 pb-12 pt-14 md:grid-cols-[1.5fr_1fr_1fr] md:gap-8">
            <div className="max-w-sm">
              <Link href="/" className="inline-flex items-center gap-3" aria-label="ARRR Studio Converter">
                <LogoMark size={40} />
                <span className="font-display text-[15px] font-bold tracking-[0.18em]">
                  ARRR <span className="font-medium text-ink-fg-2">STUDIO</span>
                </span>
              </Link>
              <p className="mt-5 text-[13.5px] leading-relaxed text-ink-fg-2">{f.tagline}</p>
              <a
                href={Url.arrDiscord}
                target="_blank"
                rel="noreferrer"
                className="mt-7 inline-flex h-10 items-center gap-2.5 rounded-full border-[1.5px] border-ink-fg/25 px-4 text-[14px] font-semibold text-ink-fg transition-colors hover:border-brand hover:text-brand"
              >
                <Discord width={16} height={16} aria-hidden="true" /> Discord
              </a>
            </div>

            <nav aria-label={f.product}>
              <p className={col}>{f.product}</p>
              <ul className="mt-5 flex flex-col gap-3">
                {NAV.map(({ href, key }) => (
                  <li key={href}>
                    <Link href={href} className={link}>
                      {t.nav[key]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label={f.studio}>
              <p className={col}>{f.studio}</p>
              <ul className="mt-5 flex flex-col gap-3">
                <li>
                  <Link href="/download" className={link}>
                    {f.desktopApp}
                  </Link>
                </li>
                <li>
                  <a href={Url.arrWebsite} target="_blank" rel="noreferrer" className={cn(link, "inline-flex items-center gap-1")}>
                    Website <ArrowUpRight width={13} height={13} aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </nav>
          </div>

          <div className="flex flex-col gap-2 border-t border-ink-fg/10 py-6 text-[12px] text-ink-fg-2 sm:flex-row sm:items-center sm:justify-between">
            <p>{t.landing.footer}</p>
            <p>{f.note}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
