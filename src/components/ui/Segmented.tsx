"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface Option<T extends string | number> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface Props<T extends string | number> {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
  className?: string;
}

/** Radiogroup ber-indikator geser; panah kiri/kanan untuk keyboard */
export default function Segmented<T extends string | number>({ label, value, options, onChange, size = "md", className }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    for (let i = 1; i <= options.length; i++) {
      const n = (idx + dir * i + options.length) % options.length;
      if (!options[n].disabled) {
        onChange(options[n].value);
        refs.current[n]?.focus();
        break;
      }
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      className={cn("relative grid rounded-full border border-line bg-raised p-[3px] desk:rounded-[9px]", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        // Thumb kertas: putih bergaris tinta (terang) / tinta terang bergaris halus (gelap), meluncur dengan pegas
        className="absolute inset-y-[3px] left-[3px] rounded-full bg-[var(--seg-thumb)] shadow-[inset_0_0_0_1px_var(--line-2),0_1px_2px_rgb(0_0_0/0.25)] transition-transform duration-[var(--spring-dur)] ease-[var(--spring)] light:shadow-[inset_0_0_0_1.5px_var(--fg),0_1px_2px_rgb(60_40_10/0.08)] desk:rounded-[7px]"
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative z-10 cursor-pointer truncate rounded-full px-2 transition-colors duration-200 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-35",
              "desk:rounded-[7px]",
              size === "md" ? "h-9 text-[13.5px] desk:h-7 desk:text-[12.5px]" : "h-7 text-[12.5px] desk:h-6 desk:text-[12px]",
              active ? "font-semibold text-fg" : "font-medium text-fg-3 hover:text-fg",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
