// CustomTitleBox.tsx
import React from "react";

interface CustomTitleBoxProps {
  title: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;

  className?: string;
  titleClassName?: string;
  valueClassName?: string;
  subtextClassName?: string;
}

export const CustomTitleBox = ({
  title,
  value,
  subtext,
  className = "",
  titleClassName = "",
  valueClassName = "",
  subtextClassName = "",
}: CustomTitleBoxProps) => {
  return (
    <div
      className={[
        "rounded-2xl shadow-md bg-[#151515CC] text-slate-200 border-1 border-neutral-800",
        // compact padding + height discipline
        "flex flex-col h-full min-h-0 overflow-hidden px-1.5 py-1.5",
        "[container-type:inline-size]",
        className,
      ].join(" ")}
    >
      {/* Title (smaller than value) */}
      <h3
        className={[
          "text-left font-medium text-slate-400 font-manrope leading-snug",
          // compact + responsive
          "text-[clamp(0.7rem,1vw,0.95rem)]",
          "mb-[clamp(0.2rem,0.6cqi,0.4rem)]",
          titleClassName,
        ].join(" ")}
      >
        {title}
      </h3>

      {/* Main value (compact but dominant) */}
      <div
        className={[
          "font-light text-white font-manrope tracking-tight",
          "text-[clamp(1rem,2.2vw,1.5rem)]",
          valueClassName,
        ].join(" ")}
      >
        {value}
      </div>

      {/* Subtext (smallest) */}
      {subtext !== undefined && subtext !== null && (
        <div
          className={[
            "text-slate-500 font-roboto",
            "mt-[clamp(0.2rem,0.6cqi,0.4rem)]",
            "text-[clamp(0.65rem,0.9vw,0.85rem)]",
            subtextClassName,
          ].join(" ")}
        >
          {subtext}
        </div>
      )}
    </div>
  );
};
