// src/components/dashboard/DonutAlertClassification.tsx
"use client";

import { useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type ChartOptions,
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

interface DonutAlertClassificationProps {
  values: {
    malware:number;
    ransomware:number;
    phishing:number;
  };
  className?: string;
}

export default function DonutAlertClassification({
  values,
  className = "",
}: DonutAlertClassificationProps) {
  // Requested palette (only 2 provided); add a fallback for the 3rd slice.
  // const backgroundColorsBase = [
  //   "rgba(75, 192, 192, 0.6)", // teal
  //   "rgba(255, 99, 132, 0.6)", // red
  // ];
  // const borderColorsBase = [
  //   "rgba(75, 192, 192, 1)",
  //   "rgba(255, 99, 132, 1)",
  // ];
const backgroundColorsBase = [
  "rgba(75, 192, 192, 0.6)",  // teal
  "rgba(226, 232, 240, 0.6)",  // red
  "rgba(54, 162, 235, 0.6)",  // cyan / sky blue
];

const borderColorsBase = [
  "rgba(75, 192, 192, 1)",    // teal
  "rgba(226, 232, 240, 1)",    // red
  "rgba(54, 162, 235, 1)",    // cyan / sky blue
];


  const fallbackBg = "rgba(53, 162, 235, 0.6)"; // blue fallback
  const fallbackBorder = "rgba(53, 162, 235, 1)";

  const labels = ["Malware", "Ransomware","Phishing"];
  const valuesArr = [values.malware, values.ransomware,values.phishing];

  const bgColors = useMemo(() => {
    const arr = [...backgroundColorsBase];
    while (arr.length < labels.length) arr.push(fallbackBg);
    return arr.slice(0, labels.length);
  }, [labels.length]);

  const borderColors = useMemo(() => {
    const arr = [...borderColorsBase];
    while (arr.length < labels.length) arr.push(fallbackBorder);
    return arr.slice(0, labels.length);
  }, [labels.length]);

  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          data: valuesArr,
          backgroundColor: bgColors,
          borderColor: borderColors,
          borderWidth: 1,
          hoverOffset: 6,
          cutout: "85%",
        },
      ],
    }),
    [labels, valuesArr, bgColors, borderColors]
  );

  const options = useMemo<ChartOptions<"doughnut">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: 4 },
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#cbd5e1",
            usePointStyle: true,
            boxWidth: 10,
            font: { size: 11,family:"roboto" },
          },
        },
        tooltip: {
          displayColors: false,
          bodyFont: {
            family: "roboto",
            size: 12,
          },
          titleFont: {
            family: "manrope",
            size: 13,
            weight: "bold",
          },
      
          callbacks: {
            // Title shows ONLY the label ("EDR", "Firewall", "Email")
            title: (items) => (items[0]?.label ?? ""),
            // Label shows the count value
            label: (ctx) => {
              const raw = ctx.raw as number;
              return `Count: ${raw}`;
            },
          },
        },
      },
    }),
    []
  );

  return (
    <div
      className={[
        "flex h-full min-h-0 flex-col rounded-2xl bg-[#151515CC] p-2",
        className,
      ].join(" ")}
    >
      <h3 className="text-left font-medium text-slate-300 font-manrope leading-snug text-[clamp(0.8rem,1vw,1rem)]">
        Alert Classification by Threat
      </h3>
      <div className="mt-2 relative flex-1 min-h-[180px] sm:min-h-[200px]">
        <Doughnut data={data} options={options} />
      </div>
    </div>
  );
}
