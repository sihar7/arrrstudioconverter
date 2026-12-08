import FaceCross from "./FaceCross";

/** Keadaan kosong preview Gabung 6 sisi: diagram salib 6 sisi + satu kalimat (warna dari token, latar kertas) */
export default function PreviewEmpty({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex max-w-md flex-col items-center px-6 text-fg">
      <div className="w-[min(220px,56%)]">
        <FaceCross
          renderTile={(_face, prop) => (
            <span className="absolute inset-0 grid place-items-center rounded-[6px] border-[1.5px] border-dashed border-line-2 text-[10.5px] font-semibold text-fg-3 sm:text-[11.5px]">
              {prop.replace("Skybox", "")}
            </span>
          )}
        />
      </div>
      <p className="mt-6 font-display text-[19px] font-medium tracking-[-0.025em] sm:text-[22px]">{title}</p>
      <p className="mt-2 hidden text-[14px] leading-relaxed text-fg-2 sm:block">{sub}</p>
    </div>
  );
}
