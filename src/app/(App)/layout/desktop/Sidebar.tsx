"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, SidebarCollapse, SidebarExpand } from "iconoir-react";
import { LogoMark } from "@/components/shared/Logo";
import UserMenu, { useQuotaText } from "@/components/shared/UserMenu";
import { useAppSelector } from "@/store/hooks";
import { isRunning } from "@/store/slices/converterSlice";
import { useMeQuery } from "@/store/api/baseApi";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/utils";
import type { NavItem } from "../header/Header";
import { D_CONVERTER, D_SETTINGS, isMac, navSections, shortcutOf } from "./nav";

interface Props {
  rail: boolean;
  onToggleRail: () => void;
  onOpenPalette: () => void;
}

/**
 * Sidebar app desktop — lembar kertas "Studio Kertas" (krem / tinta hangat): pencarian/command palette ·
 * grup Studio, Gambar, Pustaka (label + garis rambut) · kuota · Pengaturan · akun.
 * Menu aktif = satu pill amber bergaris tinta yang meluncur vertikal dengan pegas.
 * Lebar dari CSS var --side-w; mode rail (ikon saja) otomatis di jendela sempit atau lewat tombol ciutkan.
 */
export default function Sidebar({ rail, onToggleRail, onOpenPalette }: Props) {
  const pathname = usePathname();
  const { t, lang } = useT();
  const { data: me } = useMeQuery();
  const member = Boolean(me?.user);
  const sections = navSections(member, Boolean(me?.user?.isAdmin));
  const all = [...sections.flatMap((s) => s.items), D_SETTINGS];
  const activeHref = all.find((n) => pathname.startsWith(n.href))?.href;
  const labels = { studio: t.nav.studio, images: t.nav.images, shelf: t.desktop.shelf, admin: t.nav.adminTools };

  // Pill aktif ditulis langsung ke DOM (tanpa render ulang); ukur ulang saat isi berubah (login, bahasa, rail)
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;
    const measure = () => {
      const el = nav.querySelector<HTMLElement>("a[aria-current='page']");
      pill.style.opacity = el ? "1" : "0";
      if (!el) return;
      const top = el.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
      pill.style.translate = `0 ${top}px`;
      pill.style.height = `${el.offsetHeight}px`;
    };
    measure();
    const frame = requestAnimationFrame(() => pill.removeAttribute("data-init"));
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [activeHref, member, lang, rail]);

  return (
    <aside
      aria-label="App"
      className="side-glass fixed inset-y-0 left-0 z-50 flex w-[var(--side-w)] flex-col border-r border-line transition-[width] duration-[var(--spring-dur)] ease-[var(--spring)]"
    >
      {/* Strip atas = area seret jendela (macOS: tempat tombol lampu lalu lintas) */}
      <div className="app-drag flex h-[var(--bar-h)] shrink-0 items-center gap-2.5 px-4 mac:justify-end mac:pl-[84px] rail:justify-center rail:px-0 mac:rail:pl-0 mac:rail:pt-7">
        <span className={cn("flex min-w-0 flex-1 items-center gap-2.5 mac:hidden", rail && "hidden")}>
          <LogoMark size={28} priority />
          <span className="truncate text-[14px] font-semibold tracking-[-0.02em]">
            Arrr <span className="font-medium text-fg-3">Studio</span>
          </span>
        </span>
        <button
          type="button"
          onClick={onToggleRail}
          aria-label={rail ? t.desktop.shell.expand : t.desktop.shell.collapse}
          title={rail ? t.desktop.shell.expand : t.desktop.shell.collapse}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-fg-3 transition-colors hover:bg-hover hover:text-fg active:translate-y-px"
        >
          {rail ? <SidebarExpand width={18} height={18} /> : <SidebarCollapse width={18} height={18} />}
        </button>
      </div>

      <div className="px-3 pb-2 rail:px-2.5">
        <button
          type="button"
          onClick={onOpenPalette}
          title={rail ? t.desktop.shell.search : undefined}
          className="group flex h-9 w-full cursor-pointer items-center gap-2 rounded-[10px] border-[1.5px] border-line bg-surface px-2.5 text-[13px] text-fg-3 transition-colors hover:border-line-2 hover:text-fg-2 active:translate-y-px rail:justify-center rail:px-0"
        >
          <Search width={15} height={15} strokeWidth={2} className="shrink-0" />
          <span className="flex-1 truncate text-left rail:hidden">{t.desktop.shell.search}</span>
          <kbd className="rounded-[5px] border border-line px-1.5 py-px font-sans text-[11px] font-medium text-fg-3 rail:hidden">{isMac() ? "⌘K" : "Ctrl K"}</kbd>
        </button>
      </div>

      <nav ref={navRef} className="thin-scroll relative min-h-0 flex-1 overflow-y-auto px-3 pb-3 rail:px-2.5">
        <span
          ref={pillRef}
          aria-hidden="true"
          data-init=""
          className="side-pill absolute inset-x-3 top-0 transition-[translate,height,opacity] duration-[var(--spring-dur)] ease-[var(--spring)] data-[init]:transition-none rail:inset-x-2.5"
        />
        {sections.map((s) => (
          <div key={s.id} className="mt-4 first:mt-1.5 rail:mt-2.5 rail:border-t rail:border-line rail:pt-2.5 rail:first:mt-1.5 rail:first:border-t-0 rail:first:pt-0">
            <p className="side-group mb-1.5 pl-2.5 text-[11.5px] font-semibold text-fg-3 rail:sr-only">{labels[s.id]}</p>
            <ul className="flex flex-col gap-px">
              {s.items.map((n) => (
                <li key={n.href}>
                  <SideLink item={n} active={activeHref === n.href} rail={rail} trailing={n.href === D_CONVERTER.href ? <QueueBadge active={activeHref === n.href} /> : undefined} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-2 p-3 rail:px-2.5">
        <SideLink item={D_SETTINGS} active={activeHref === D_SETTINGS.href} rail={rail} solid />
        {/* Kartu akun: satu lembar kertas berisi akun + sisa token (klik token → Harga) */}
        <div className="rounded-[12px] border border-line bg-surface p-1.5 shadow-[var(--elev-1)] rail:border-0 rail:bg-transparent rail:p-0 rail:shadow-none">
          <UserMenu placement="up" full={!rail} />
          <QuotaMeter rail={rail} />
        </div>
      </div>
    </aside>
  );
}

function SideLink({ item, active, rail, trailing, solid }: { item: NavItem; active: boolean; rail: boolean; trailing?: ReactNode; solid?: boolean }) {
  const { t } = useT();
  const Icon = item.icon;
  const label = t.nav[item.key as keyof typeof t.nav] as string;
  const key = shortcutOf(item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={rail ? label : undefined}
      className={cn(
        "group/link relative z-10 flex h-9 items-center gap-2.5 rounded-full px-3 text-[13.5px] tracking-[-0.01em] transition-[color,background-color,translate] duration-150 active:translate-y-px rail:justify-center rail:px-0",
        active ? "font-semibold text-on-brand" : "font-medium text-fg-2 hover:bg-hover hover:text-fg",
        // Pengaturan di luar <nav> → sorotan sendiri (pill meluncur hanya untuk menu utama)
        solid && active && "side-pill",
      )}
    >
      <Icon
        size={18}
        filled={active}
        className={cn("shrink-0 transition-transform duration-200 group-hover/link:scale-105", active ? "text-on-brand" : "text-fg-3 group-hover/link:text-fg-2")}
      />
      <span className="min-w-0 flex-1 truncate rail:sr-only">{label}</span>
      {trailing}
      {key && !trailing && (
        <kbd className={cn("font-sans text-[11px] opacity-0 transition-opacity group-hover/link:opacity-100 rail:hidden", active ? "text-on-brand-2" : "text-fg-3")}>
          {isMac() ? "⌘" : "Ctrl "}
          {key}
        </kbd>
      )}
    </Link>
  );
}

/** Jumlah lagu di antrean (belum selesai); titik berdenyut saat ada yang sedang diproses */
function QueueBadge({ active }: { active: boolean }) {
  const open = useAppSelector((s) => s.converter.items.filter((i) => i.status !== "done").length);
  const running = useAppSelector((s) => s.converter.items.some((i) => isRunning(i.status)));
  if (!open) return null;
  return (
    <span className="flex shrink-0 items-center gap-1.5 rail:absolute rail:right-1 rail:top-1">
      {running && <span aria-hidden="true" className={cn("size-1.5 animate-pulse rounded-full motion-reduce:animate-none rail:hidden", active ? "bg-on-brand" : "bg-ok")} />}
      <span
        className={cn(
          "min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-5 tabular-nums rail:min-w-4 rail:px-1 rail:text-[10px] rail:leading-4",
          active ? "bg-on-brand text-brand" : "ink-dot",
        )}
      >
        {open}
      </span>
    </span>
  );
}

/** Sisa token (tamu: gratis) sebagai meter tipis + kapan terisi lagi; admin tanpa batas → disembunyikan */
function QuotaMeter({ rail }: { rail: boolean }) {
  const q = useQuotaText();
  if (!q) return null;
  const { left, limit, low } = q;
  const pct = limit ? Math.max(0, Math.min(1, left / limit)) : 0;
  if (rail) {
    return (
      <Link
        href="/pricing"
        title={q.long}
        className={cn("mx-auto mt-1.5 block w-fit rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-colors hover:bg-hover", low ? "text-warn" : "text-fg-3")}
      >
        {left}/{limit}
      </Link>
    );
  }
  // Token sedikit → satu sel per token (terisi = amber bergaris tinta); banyak → satu bilah
  const cells = limit != null && limit > 0 && limit <= 12;
  return (
    <Link href="/pricing" className="relative mt-1.5 block rounded-[8px] px-2 pb-1.5 pt-2 transition-colors before:absolute before:inset-x-1 before:-top-[3px] before:h-px before:bg-line hover:bg-raised" title={q.long}>
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className={cn("font-semibold", low ? "text-warn" : "text-fg")}>{q.short}</span>
        {q.reset && <span className="truncate text-[11.5px] text-fg-3">{q.reset}</span>}
      </div>
      {cells ? (
        <div aria-hidden="true" className="mt-2 flex gap-1">
          {Array.from({ length: limit }, (_, i) => (
            <span
              key={i}
              className={cn("h-2 flex-1 rounded-full transition-colors duration-300", i < left ? (low ? "bg-warn" : "ink-dot") : "shadow-[inset_0_0_0_1px_var(--line-2)]")}
            />
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full shadow-[inset_0_0_0_1px_var(--line-2)]">
          <div className={cn("h-full rounded-full transition-[width] duration-500 ease-[var(--ease)]", low ? "bg-warn" : "ink-dot")} style={{ width: `${pct * 100}%` }} />
        </div>
      )}
    </Link>
  );
}
