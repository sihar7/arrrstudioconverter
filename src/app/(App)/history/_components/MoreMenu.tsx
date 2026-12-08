"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { MoreHoriz } from "iconoir-react";
import { cn } from "@/lib/utils";
import { withBase } from "@/Url/Url";
import { buttonClass } from "@/components/ui/buttonStyles";

export interface MoreItem {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  /** teks kecil di kanan (jumlah / plan yang dibutuhkan) */
  hint?: ReactNode;
  onClick?: () => void;
  /** link internal (mis. /pricing untuk fitur terkunci) */
  href?: string;
  disabled?: boolean;
  danger?: boolean;
}

/**
 * Menu "Lainnya" (Riwayat & Audio saya): aksi jarang dipakai dilipat di sini supaya toolbar hanya
 * memajang aksi utama. Listener klik-luar / Esc / panah hanya terpasang selama menu terbuka.
 */
export default function MoreMenu({ label, items, className }: { label: string; items: (MoreItem | false | null | undefined)[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const shown = items.filter((i): i is MoreItem => Boolean(i));

  useEffect(() => {
    if (!open) return;
    const root = ref.current;
    const onDown = (e: PointerEvent) => !root?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        root?.querySelector<HTMLButtonElement>("[aria-haspopup]")?.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const list = [...(root?.querySelectorAll<HTMLElement>("[role=menuitem]:not([aria-disabled=true])") ?? [])];
        const i = list.indexOf(document.activeElement as HTMLElement);
        list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    root?.querySelector<HTMLElement>("[role=menuitem]:not([aria-disabled=true])")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!shown.length) return null;

  const row =
    "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 text-left text-[14px] font-medium transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none desk:min-h-8 desk:text-[12.5px] [&_svg]:size-[17px] [&_svg]:shrink-0 desk:[&_svg]:size-[15px]";

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={label}
        title={label}
        onClick={() => setOpen((v) => !v)}
        className={buttonClass("ghost", "md", cn("max-sm:w-11 max-sm:px-0", open && "bg-fg/[0.11]"))}
      >
        <MoreHoriz aria-hidden="true" />
        <span className="max-sm:sr-only">{label}</span>
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          aria-label={label}
          className="ios-pop absolute right-0 top-[calc(100%+6px)] z-[60] w-[min(17rem,calc(100vw-2rem))] rounded-[12px] border border-line/70 bg-raised p-1.5 shadow-[var(--elev-3)]"
        >
          {shown.map((it) => {
            const body = (
              <>
                {it.icon}
                <span className="min-w-0 flex-1 truncate">{it.label}</span>
                {it.hint != null && <span className="shrink-0 font-mono text-[12px] text-fg-3">{it.hint}</span>}
              </>
            );
            const cls = cn(row, it.danger ? "text-err" : "text-fg", it.disabled && "pointer-events-none opacity-40");
            return it.href ? (
              <a key={it.key} role="menuitem" href={withBase(it.href)} className={cls} onClick={() => setOpen(false)}>
                {body}
              </a>
            ) : (
              <button
                key={it.key}
                type="button"
                role="menuitem"
                aria-disabled={it.disabled || undefined}
                tabIndex={it.disabled ? -1 : 0}
                onClick={() => {
                  if (it.disabled) return;
                  setOpen(false);
                  it.onClick?.();
                }}
                className={cls}
              >
                {body}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
