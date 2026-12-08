"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, NavArrowRight, Xmark } from "iconoir-react";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { LangToggle, ThemeToggle } from "@/components/shared/PrefToggles";
import IconButton from "@/components/ui/IconButton";
import AppIcon from "@/components/ui/AppIcon";
import { NAV, type NavItem } from "./Header";

/**
 * Menu navigasi HP (< xl): kartu kertas turun dari atas berisi tujuan utama + deskripsi singkat
 * (hover/tekan = krem, halaman aktif = titik amber bergaris tinta).
 * <dialog> modal → fokus terkunci, Esc menutup; tertutup otomatis saat pindah halaman.
 */
export default function MobileMenu({
  activeHref,
  items = NAV,
  tabbed = [],
}: {
  activeHref?: string;
  items?: readonly NavItem[];
  /** Tujuan yang sudah ada di tab bar bawah → disembunyikan di sini selama tab bar tampil (tidak dobel) */
  tabbed?: readonly string[];
}) {
  const { t } = useT();
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // Pindah halaman → tutup
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <>
      <IconButton
        label={t.nav.menu}
        aria-expanded={open}
        aria-haspopup="dialog"
        icon={<Menu width={20} height={20} />}
        onClick={() => setOpen(true)}
        className="xl:hidden"
      />
      <dialog
        ref={ref}
        aria-label={t.nav.menu}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="menu-sheet m-0 mt-2 w-[calc(100%-16px)] max-w-none translate-x-2 overflow-hidden rounded-[10px] border border-line bg-surface p-0 text-fg shadow-[var(--elev-3)] backdrop:bg-[var(--scrim)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line py-2 pl-5 pr-2">
          <span className="text-[13px] font-semibold text-fg-2">{t.nav.menu}</span>
          <div className="flex items-center gap-1">
            <LangToggle />
            <ThemeToggle />
            <IconButton label={t.common.close} icon={<Xmark width={18} height={18} />} onClick={() => setOpen(false)} />
          </div>
        </div>
        {/* Daftar baris: garis rambut dimulai setelah ikon */}
        <ul className="p-2">
          {items.map(({ href, key, icon: Icon, tone }, i) => {
            const active = href === activeHref;
            return (
              <li
                key={href}
                className={cn("menu-item group/row relative", tabbed.includes(href) && "hidden tabless:list-item")}
                style={{ animationDelay: `${40 + i * 35}ms` }}
              >
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-[60px] items-center gap-3.5 rounded-[8px] px-3 py-2.5 transition-colors duration-150 hover:bg-raised active:bg-hover",
                    active ? "text-fg" : "text-fg-2 hover:text-fg",
                  )}
                >
                  <AppIcon tone={tone} size={38}>
                    <Icon filled />
                  </AppIcon>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold tracking-[-0.01em]">{t.nav[key as keyof typeof t.nav] as string}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-fg-3">
                      {t.nav.desc[key as keyof typeof t.nav.desc]}
                    </span>
                  </span>
                  {active ? (
                    <span aria-hidden="true" className="ink-dot mr-1 size-2.5 shrink-0 rounded-full" />
                  ) : (
                    <NavArrowRight width={16} height={16} className="shrink-0 text-fg-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                  )}
                  <span aria-hidden="true" className="absolute bottom-0 left-[64px] right-3 h-px bg-line group-last/row:hidden" />
                </Link>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}
