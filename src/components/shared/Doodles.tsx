import type { CSSProperties } from "react";

/** Coretan tangan "Studio Kertas" — dekoratif (aria-hidden), warna dari currentColor. Dipakai landing & kepala halaman. */
export function Petal({ className, style }: { className?: string; style?: CSSProperties }) {
  // Bunga empat kelopak membulat — bentuk latar referensi
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className} style={style}>
      <path
        fill="currentColor"
        d="M100 8c22 0 38 18 38 40 0 4-.6 8-1.6 11.6C140 58.6 144 58 148 58c24 0 44 18 44 42s-20 42-44 42c-4 0-8-.6-11.6-1.6 1 3.6 1.6 7.6 1.6 11.6 0 22-16 40-38 40s-38-18-38-40c0-4 .6-8 1.6-11.6C60 141.4 56 142 52 142 28 142 8 124 8 100s20-42 44-42c4 0 8 .6 11.6 1.6C62.6 56 62 52 62 48c0-22 16-40 38-40Z"
      />
    </svg>
  );
}
export function Squiggle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 40" fill="none" aria-hidden="true" className={className}>
      <path d="M4 8c2 14 6 22 10 22s4-20 8-20 4 22 9 22 5-22 9-22 4 16 8 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
export function Curl({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 50" fill="none" aria-hidden="true" className={className}>
      <path d="M4 44c6-2 10-10 8-18s-8-6-7 0 10 10 16 2 2-22 8-22 8 14 3 18-6-6 2-12 14-2 20 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
export function Rays({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <path d="M30 6 24 18M14 4l2 14M4 16l10 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

