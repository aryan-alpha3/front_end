// // CustomTitleBox.tsx
// import React from "react";

// interface CustomTitleBoxProps {
//   title: string;
//   value: React.ReactNode;
//   subtext?: React.ReactNode;

//   className?: string;
//   titleClassName?: string;
//   valueClassName?: string;
//   subtextClassName?: string;
// }

// export const CustomTitleBox = ({
//   title,
//   value,
//   subtext,
//   className = "",
//   titleClassName = "",
//   valueClassName = "",
//   subtextClassName = "",
// }: CustomTitleBoxProps) => {
//   return (
//     <div
//       className={[
//         "rounded-2xl shadow-md bg-[#151515CC] text-slate-200 border-1 border-neutral-800",
//         // compact padding + height discipline
//         "flex flex-col h-full min-h-0 overflow-hidden px-1.5 py-1.5",
//         "[container-type:inline-size]",
//         className,
//       ].join(" ")}
//     >
//       {/* Title (smaller than value) */}
//       <h3
//         className={[
//           "text-left font-medium text-slate-400 font-manrope leading-snug",
//           // compact + responsive
//           "text-[clamp(0.7rem,1vw,0.95rem)]",
//           "mb-[clamp(0.2rem,0.6cqi,0.4rem)]",
//           titleClassName,
//         ].join(" ")}
//       >
//         {title}
//       </h3>

//       {/* Main value (compact but dominant) */}
//       <div
//         className={[
//           "font-light text-white font-manrope tracking-tight",
//           "text-[clamp(1rem,2.2vw,1.5rem)]",
//           valueClassName,
//         ].join(" ")}
//       >
//         {value}
//       </div>

//       {/* Subtext (smallest) */}
//       {subtext !== undefined && subtext !== null && (
//         <div
//           className={[
//             "text-slate-500 font-roboto",
//             "mt-[clamp(0.2rem,0.6cqi,0.4rem)]",
//             "text-[clamp(0.65rem,0.9vw,0.85rem)]",
//             subtextClassName,
//           ].join(" ")}
//         >
//           {subtext}
//         </div>
//       )}
//     </div>
//   );
// };

// components/common/CustomTitleBox.tsx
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
  const safeValue =
    typeof value === "string" && value.trim() === "" ? "N/A" : value;

  return (
    <div
      className={[
        "rounded-2xl shadow-md bg-[#151515CC] text-slate-200 border-1 border-[#00d0ff85]/30",
        // compact padding + height discipline + centered content
        "flex flex-col items-center justify-center text-center",
        "h-full min-h-0 overflow-hidden px-1.5 py-1.5",
        "[container-type:inline-size]",
        className,
      ].join(" ")}
    >
      {/* Title (smaller, tight) */}
      <h3
        className={[
          "font-light text-slate-400 font-manrope leading-tight",
          "text-[clamp(0.6rem,0.85vw,0.8rem)]",
          "mb-[clamp(0.15rem,0.5cqi,0.3rem)]",
          titleClassName,
        ].join(" ")}
      >
        {title}
      </h3>

      {/* Main value (compact but clear) */}
      <div
        className={[
          "font-normal text-white font-manrope tracking-tight leading-tight",
          "text-[clamp(0.9rem,1.6vw,1.2rem)]",
          valueClassName,
        ].join(" ")}
      >
        {safeValue}
      </div>

      {/* Subtext (smallest) */}
      {subtext !== undefined && subtext !== null && (
        <div
          className={[
            "text-slate-500 font-roboto leading-tight",
            "mt-[clamp(0.15rem,0.5cqi,0.3rem)]",
            "text-[clamp(0.58rem,0.75vw,0.78rem)]",
            subtextClassName,
          ].join(" ")}
        >
          {subtext}
        </div>
      )}
    </div>
  );
};
