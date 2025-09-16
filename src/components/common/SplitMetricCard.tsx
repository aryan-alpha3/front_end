// components/common/SplitMetricCard.tsx
import React from "react";

type Metric = {
  title: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
};

export default function SplitMetricCard({
  top,
  bottom,
  className = "",
}: {
  top: Metric;
  bottom: Metric;
  className?: string;
}) {
  const Block = ({ m }: { m: Metric }) => {

    const safeValue =
      typeof m.value === "string" && m.value.trim() === "" ? "N/A" : m.value;
      
    return (
    <div className="min-h-0 flex-1 flex flex-col items-center justify-center text-center overflow-hidden">
      <h4 className="font-light font-manrope text-slate-400 leading-tight text-[clamp(0.6rem,0.85vw,0.8rem)]">
        {m.title}
      </h4>
      <div className="font-normal text-white tracking-tight font-manrope leading-tight text-[clamp(0.9rem,1.6vw,1.2rem)]">
        {safeValue}
      </div>
      {m.subtext !== undefined && m.subtext !== null && (
        <div className="text-slate-500 font-roboto mt-0.5 leading-tight text-[clamp(0.58rem,0.75vw,0.78rem)]">
          {m.subtext}
        </div>
      )}
    </div>
  )
};

  return (
    <div
      className={[
        "rounded-2xl shadow-md bg-[#151515CC] text-slate-200 ",
        "h-full min-h-0 overflow-hidden px-1.5 py-1.5 [container-type:inline-size]",
        className,
      ].join(" ")}
    >
      <div className="flex h-full flex-col">
        <Block m={top} />
        {/* centered small divider */}
        <div className="my-0.5 flex items-center justify-center shrink-0">
          <div className="h-px w-10 bg-white/15 rounded-full" />
        </div>
        <Block m={bottom} />
      </div>
    </div>
  );
}
