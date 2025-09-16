export default function MitreKillChain({
  stages = [],
  onStageClick,
  className = "",
}: {
  stages?: { title: string; value: number }[];   // allow missing/empty
  onStageClick?: (title: string) => void;
  className?: string;
}) {
  // Canonical 13 (no Resource Development)
  const BASE_TITLES = [
    "Reconnaissance",
    "Initial Access",
    "Execution",
    "Persistence",
    "Privilege Escalation",
    "Defense Evasion",
    "Credential Access",
    "Discovery",
    "Lateral Movement",
    "Collection",
    "Command and Control",
    "Exfiltration",
    "Impact",
  ] as const;

  // Normalize helper: lowercase, replace &→and, strip non-alnum, collapse spaces
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  // Build alias map -> base key (normalized)
  const baseNorms = new Map(BASE_TITLES.map((t) => [norm(t), t]));
  const ALIASES: Record<string, string> = {
    // Command and Control variants
    [norm("Command & Control")]: "Command and Control",
    [norm("C2")]: "Command and Control",
    [norm("C&C")]: "Command and Control",
    // UK spelling
    [norm("Defence Evasion")]: "Defense Evasion",
    // Common typos
    [norm("Privileged Escalation")]: "Privilege Escalation",
  };

  // Fold incoming API stages into a map keyed by canonical title
  const incomingMap = new Map<string, number>();
  for (const s of stages || []) {
    const n = norm(s.title || "");
    // Resolve to a canonical base title, if possible
    const baseTitle =
      (baseNorms.has(n) ? (baseNorms.get(n) as string) : undefined) ||
      ALIASES[n]; // alias lookup
    if (!baseTitle) continue; // unknown label → ignore (prevents rendering duplicates)

    // Sum values if duplicates show up
    const prev = incomingMap.get(baseTitle) ?? 0;
    const val = Number.isFinite(s.value) ? Number(s.value) : 0;
    incomingMap.set(baseTitle, prev + Math.max(0, val));
  }

  // Build the full array in fixed order; fill missing with zero
  const fullStages = BASE_TITLES.map((title) => ({
    title,
    value: incomingMap.get(title) ?? 0,
  }));

  const maxVal = Math.max(...fullStages.map((s) => s.value || 0), 1);

  const hyphenateWord = (t: string) => {
  //  split for Reconnaissance
  if (t.toLowerCase() === "reconnaissance") return "Recon\u00ADnais\u00ADsance";
  // generic: add one soft hyphen near the middle if it's a single long word
  if (!/\s/.test(t) && t.length > 12) {
    const mid = Math.floor(t.length / 2);
    return t.slice(0, mid) + "\u00AD" + t.slice(mid);
  }
  return t;
};

  return (
    <div className={["rounded-2xl border border-neutral-800 p-3 sm:p-4", className].join(" ")}>
      {/* Header */}
      <div className="mb-3 sm:mb-4">
        <div className="text-slate-300 font-medium font-manrope text-[clamp(0.8rem,1vw,1rem)]">
          MITRE ATTACK — Kill Chain Map
        </div>
      </div>

      {/* 13 cols by default; snap to 7 cols <=700px (→ 2 rows: 7 + 6) */}
      <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] max-[700px]:grid-cols-7 gap-2 sm:gap-3">
       {fullStages.map((s, i) => {
  const pct = Math.max(0, Math.min(100, Math.round((s.value / maxVal) * 100)));
  const words = s.title.trim().split(/\s+/);
  const isTwoWords = words.length === 2;

  // force Command and Control into 2 lines
  const isC2 = s.title.trim().toLowerCase() === "command and control";

  const singleLineSize = "text-[clamp(0.46rem,0.95cqi,0.68rem)]";
  const twoLineSize    = "text-[clamp(0.46rem,0.95cqi,0.68rem)]";

  return (
    <button
      key={s.title}
      type="button"
      onClick={() => onStageClick?.(s.title)}
      className={[
        "w-full h-[clamp(80px,9.5cqi,118px)] rounded-2xl border border-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.25)]",
        i % 2 === 0
          ? "bg-gradient-to-b from-sky-600 via-[#00d0ff70] to-[#003344] bg-no-repeat bg-top bg-[length:100%_115%]"
          : "bg-[#0F1A22]",
        "p-2 sm:p-3",
        "focus:outline-none",
      ].join(" ")}
    >
      <div className="flex h-full flex-col justify-between">
        {/* Title lane (taller to comfortably fit 2 lines) */}
        <div className="h-[clamp(28px,2.4cqi,36px)] flex items-center justify-center text-slate-200 font-light leading-tight text-center min-w-0">
          {isC2 ? (
            // Force Command and Control into two lines
            <div className={`leading-[1.05] ${twoLineSize}`}>
              <div className="block">Command and</div>
              <div className="block">Control</div>
            </div>
          ) : isTwoWords ? (
            // Your existing two-line behavior for 2-word titles
            <div className={`leading-[1.05] ${twoLineSize}`}>
              <div className="block break-words">{words[0]}</div>
              <div className="block break-words">{words[1]}</div>
            </div>
          ) : (
            // Single long words: allow breaking + show a dash via soft hyphen
            <div className={`leading-tight font-manrope break-words ${singleLineSize}`}>
              {hyphenateWord(s.title)}
            </div>
          )}
        </div>

        {/* Progress bar lane */}
        <div className="h-[clamp(6px,0.9cqi,8px)] rounded-full overflow-hidden bg-[#0a1217]">
          <div
            className="h-full rounded-full bg-[#00D1FF] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Value lane */}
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