// Kelas tombol — modul netral (bisa dipakai Server & Client Component)
import { cn } from "@/lib/utils";

export type Variant = "primary" | "brand" | "outline" | "tonal" | "ghost" | "subtle" | "danger" | "inverse";
export type Size = "sm" | "md" | "lg";

// Bahasa "Studio Kertas": kapsul rata tanpa kilau, label sans semibold.
// primary = tinta (terang) / amber (gelap) · brand = amber · outline = garis 1.5px warna teks · tonal = isi krem
// ghost = isi tipis · subtle = teks · danger = merah tonal · inverse = kebalikan teks.
// Tekan = turun 1px (bukan skala) — terasa seperti kertas ditekan. App desktop (desk:) lebih rapat, sudut 8px.
const base =
  "state-layer relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-transparent font-sans font-semibold tracking-[-0.01em] transition-[background-color,color,border-color,box-shadow,translate] duration-200 ease-[var(--ease)] active:translate-y-px disabled:pointer-events-none disabled:opacity-40 cursor-pointer [&_svg]:transition-transform [&_svg:last-child]:duration-300 hover:[&_svg:last-child:not(:first-child)]:translate-x-0.5 hover:[&_svg:last-child:not(:first-child)]:-translate-y-0.5 desk:rounded-[8px]";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong hover:shadow-[var(--glow-strong)]",
  brand: "bg-brand text-on-brand hover:bg-[color-mix(in_oklab,var(--brand)_88%,var(--fg))]",
  outline: "border-current bg-transparent text-fg hover:bg-fg hover:text-bg",
  tonal: "bg-tonal text-on-tonal hover:bg-hover",
  inverse: "bg-fg text-bg hover:bg-accent-strong hover:text-on-accent",
  ghost: "bg-fg/[0.06] text-fg hover:bg-fg/[0.11]",
  subtle: "bg-transparent text-fg-2 hover:text-fg",
  danger: "bg-err/[0.12] text-err hover:bg-err/[0.2]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13.5px] [&_svg]:size-4 desk:h-8 desk:gap-1.5 desk:px-3 desk:text-[12.5px] desk:[&_svg]:size-[15px]",
  md: "h-11 px-5 text-[15px] [&_svg]:size-[18px] desk:h-9 desk:px-4 desk:text-[13px] desk:[&_svg]:size-4",
  lg: "h-[52px] px-7 text-[16px] [&_svg]:size-5 desk:h-11 desk:px-6 desk:text-[14px] desk:[&_svg]:size-[18px]",
};

export function buttonClass(variant: Variant = "ghost", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}
