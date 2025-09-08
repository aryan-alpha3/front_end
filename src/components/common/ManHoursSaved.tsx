// src/components/dashboard/ManHoursSaved.tsx
"use client";

import { UserRoundCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export type AgentHours = {
  agent: "Triage" | "Supervisor" | "Investigation" | string;
  hours: number;
};

interface ManHoursSavedProps {
  agents: AgentHours[];
  savedHours: number;
  className?: string;
}

const fmtHours = (n: number) => (Number.isInteger(n) ? `${n}h` : `${n.toFixed(1)}h`);

function BarColor({ rank }: { rank: number }) {
  // 0 = most (green→red), 1 = second (green→yellow), 2+ = least (green)
  if (rank === 0) return <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 via-yellow-400 to-rose-500" />;
  if (rank === 1) return <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-yellow-400" />;
  return <div className="h-full w-full rounded-full bg-emerald-500" />;
}

function AgentItem({
  name,
  hours,
  rank,
}: {
  name: string;
  hours: number;
  rank: number;
}) {
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const [barPx, setBarPx] = useState<number>(84); // default a bit wider than label

  // Bar width = label width + padding; re-measure on resize / font changes
  useEffect(() => {
    const el = labelRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth;
      // A little wider than the label; clamp for responsiveness
      // (max grows on large screens due to font scaling)
      setBarPx(Math.max(72, Math.min(320, w + 20)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="flex flex-col items-center gap-[clamp(0.25rem,1cqi,0.6rem)]">
      <span
        ref={labelRef}
        className="px-1 text-slate-200 font-manrope font-medium 
                   text-[clamp(0.8rem,1.2cqi,1.05rem)]
                   leading-[clamp(1rem,1.8cqi,1.4rem)]"
      >
        {name}
      </span>

      <div className="flex items-center gap-[clamp(0.35rem,1cqi,0.75rem)]">
        {/* Compact, fully-filled bar; responsive height */}
        <div
          className="rounded-full overflow-hidden bg-white/10
                     h-[clamp(0.35rem,1.1cqi,0.7rem)]"
          style={{ width: `${barPx}px` }}
          aria-hidden="true"
        >
          <BarColor rank={rank} />
        </div>

        <span className="text-slate-100 font-light font-manrope
                         text-[clamp(0.8rem,1.2cqi,1.05rem)]
                         leading-[clamp(1rem,1.8cqi,1.4rem)]">
          {fmtHours(hours)}
        </span>
      </div>
    </div>
  );
}

export default function ManHoursSaved({
  agents,
  savedHours,
  className = "",
}: ManHoursSavedProps) {
  // Prepare + rank
  const rows = useMemo(
    () =>
      (agents ?? []).map((a) => ({
        agent: a.agent,
        hours: Number.isFinite(a.hours) ? a.hours : 0,
      })),
    [agents]
  );

  const ranks = useMemo(() => {
    const sorted = [...rows].sort((a, b) => b.hours - a.hours);
    const map = new Map<string, number>();
    sorted.forEach((r, i) => map.set(r.agent, i));
    return map;
  }, [rows]);

  // Measure the center block; size circle slightly larger (but responsive)
  const centerRef = useRef<HTMLDivElement | null>(null);
  const [circlePx, setCirclePx] = useState<number>(130);
  useEffect(() => {
    const el = centerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const h = el.clientHeight;
      // Circle roughly tracks the content height; wider clamp so it can scale up
      const size = Math.max(110, Math.min(220, h + 16));
      setCirclePx(size);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className={[
        // Main dark container; enable container queries for <cqi> units to work
        "flex h-full min-h-0 flex-col md:flex-row items-center justify-between gap-[clamp(0.5rem,2cqi,1.25rem)]",
        "rounded-2xl bg-[#151515CC] p-[clamp(0.5rem,1.5cqi,1rem)]",
        "[container-type:inline-size]",
        className,
      ].join(" ")}
    >
      {/* LEFT: Label — centers on small, left-aligns on md+ */}
     <div className="shrink-0 text-center md:text-left">
  <div
    className="flex items-center justify-center md:justify-start gap-2 
               text-slate-300 font-manrope font-medium
               text-[clamp(0.9rem,1.6cqi,1.2rem)]
               leading-[clamp(1.1rem,2cqi,1.6rem)]"
  >
    <UserRoundCheck className="w-4 h-4 text-blue-400" />
    Man hours Saved
  </div>
</div>

      {/* CENTER: Progress bars — responsive spacing and sizing */}
      <div
        ref={centerRef}
        className="flex-1 w-full"
      >
        <div className="flex flex-row flex-wrap items-end justify-center
                        gap-[clamp(0.5rem,1.8cqi,1.25rem)]">
          {rows.map((r) => (
            <AgentItem
              key={r.agent}
              name={r.agent}
              hours={r.hours}
              rank={ranks.get(r.agent) ?? 2}
            />
          ))}
        </div>
      </div>

      {/* RIGHT: Small circular KPI — sized to match center block, slightly bigger */}
      <div className="shrink-0 flex items-center justify-center">
        <div
          className="rounded-full border-2 border-[#397549] bg-transparent
                     flex flex-col items-center justify-center text-center
                     p-[clamp(0.4rem,1.2cqi,0.8rem)]"
          style={{ width: `${circlePx}px`, height: `${circlePx}px` }}
        >
          <div className="text-slate-300 font-manrope font-medium
                          text-[clamp(0.8rem,1cqi,1.05rem)]
                          leading-[clamp(1rem,1.8cqi,1.4rem)]">
            Total Hours Saved
          </div>
          <div className="mt-[clamp(0.2rem,0.8cqi,0.4rem)]
                          font-manrope text-white font-base tracking-tight
                          text-[clamp(1.1rem,2cqi,1.8rem)]
                          leading-[clamp(1.2rem,2.6cqi,2rem)]">
            {fmtHours(savedHours)}
          </div>
        </div>
      </div>
    </div>
  );
}
