// --- MITRE Kill Chain (Tailwind-only, clamp fonts, fixed bar, alt colors, no scroll; 2 rows on small) ---
export default function MitreKillChain({
  stages,
  onStageClick,
  className = "",
}: {
  stages: { title: string; value: number }[];
  onStageClick?: (title: string) => void;
  className?: string;
}) {
  const maxVal = Math.max(...stages.map((s) => s.value || 0), 1);

  return (
    <div className={["rounded-2xl border border-neutral-800  p-3 sm:p-4", className].join(" ")}>
      {/* Header */}
      <div className="mb-3 sm:mb-4">
        <div className="text-slate-300 font-medium font-manrope text-[clamp(0.8rem,1vw,1rem)]">
          MITRE ATTACK — Kill Chain Map
        </div>
      </div>

      {/* 13 cols by default; snap to 7 cols <=700px (→ 2 rows: 7 + 6) */}
      <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] max-[700px]:grid-cols-7 gap-2 sm:gap-3">
        {stages.map((s, i) => {
          const pct = Math.max(0, Math.min(100, Math.round((s.value / maxVal) * 100)));
          const words = s.title.trim().split(/\s+/);
          const isTwoWords = words.length === 2;

          // very small → small → normal; tuned so single long words (e.g., “Reconnaissance”) never wrap
          const singleLineSize = "text-[clamp(0.46rem,0.95cqi,0.68rem)]";
          const twoLineSize    = "text-[clamp(0.46rem,0.95cqi,0.68rem)]";

          return (
            <button
              key={s.title}
              type="button"
              onClick={() => onStageClick?.(s.title)}
              className={[
                "w-full h-[clamp(80px,9.5cqi,118px)] rounded-2xl border border-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.25)]",
                // Alternate colors:
                //  - gradient card: smooth top→bottom (fuchsia→via→purple) + extended length to avoid the bottom highlight line
                //  - solid deep indigo/purple card
                i % 2 === 0
                  ? "bg-gradient-to-b from-fuchsia-400 via-[#8E4FB3] to-[#3E2A52] bg-no-repeat bg-top bg-[length:100%_115%]"
                  : "bg-[#1D1930]",
                "p-2 sm:p-3",
                "focus:outline-none", // no thicker border on click
              ].join(" ")}
            >
              {/* Fixed lanes so the bar never shifts */}
              <div className="flex h-full flex-col justify-between">
                {/* Title lane (fixed height) */}
                <div className="h-[clamp(18px,1.6cqi,22px)] flex items-center justify-center  text-slate-200 font-light leading-tight text-center min-w-0">
                  {isTwoWords ? (
                    <div className={`leading-[1.05] ${twoLineSize}`}>
                      <div className="block break-words">{words[0]}</div>
                      <div className="block break-words">{words[1]}</div>
                    </div>
                  ) : (
                    <div className={`leading-tight font-manrope whitespace-nowrap ${singleLineSize}`}>
                      {s.title}
                    </div>
                  )}
                </div>

                {/* Progress bar lane (fixed height) */}
                <div className="h-[clamp(6px,0.9cqi,8px)] rounded-full overflow-hidden bg-[#262238]">
                  <div
                    className="h-full rounded-full bg-[#F176F7] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Value lane (fixed height) */}
                <div className="h-[clamp(18px,1.6cqi,22px)] flex items-center justify-center text-white font-manrope font-medium leading-none text-[clamp(0.62rem,1.1cqi,0.84rem)]">
                  {s.value}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
