"use client";

import  { useMemo } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
  type ChartOptions,
  type ChartData,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export interface SeverityData {
  [threatType: string]: { high: number; critical: number };
}

interface SeverityBarChartProps {
  data: SeverityData;      // dynamic threat type data from Dashboard
  className?: string;
  title?: string;          // optional override
}

export default function SeverityBarChart({
  data,
  className = "",
  title = "Severity by Threat Type",
}: SeverityBarChartProps) {
  // Convert dynamic data object to arrays
  const threatEntries = Object.entries(data).filter(([_, severities]) => 
    severities.high > 0 || severities.critical > 0
  );
  
  const labels = useMemo(() => 
    threatEntries.map(([threat, _]) => threat.charAt(0).toUpperCase() + threat.slice(1)), 
    [threatEntries]
  );

  const chartData = useMemo<ChartData<"bar">>(() => {
    const highData = threatEntries.map(([_, severities]) => severities.high);
    const criticalData = threatEntries.map(([_, severities]) => severities.critical);

    return {
      labels,
datasets: [
  {
    label: "High",
    data: highData,
    backgroundColor: "rgba(232, 121, 249, 0.6)",  // fuchsia-400
    borderColor: "rgba(232, 121, 249, 1)",
    borderWidth: 1,
    barThickness: "flex",
    maxBarThickness: 36,
  },
  {
    label: "Critical",
    data: criticalData,
    backgroundColor: "rgba(58, 51, 92, 0.6)",  // #1D1930
    borderColor: "rgba(58, 51, 92, 1)",
    borderWidth: 1,
    barThickness: "flex",
    maxBarThickness: 36,
  },
]

  };
}, [threatEntries]);


  const options = useMemo<ChartOptions<"bar">>(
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
            title: (items) => items?.[0]?.label ?? "",
            label: (ctx) => {
              const dsLabel = ctx.dataset?.label ?? "";
              const val = ctx.parsed?.y ?? 0;
              return `${dsLabel}: ${val}`;
            },
          },
        },
      },
      scales: {
        x: {
          ticks: { color: "#cbd5e1" },
          grid: { color: "rgba(148,163,184,0.15)" },
        },
        y: {
          beginAtZero: true,
          ticks: { color: "#cbd5e1", precision: 0 },
          grid: { color: "rgba(148,163,184,0.15)" },
          title: { display: true, text: "Count", color: "#cbd5e1" },
        },
      },
    }),
    []
  );

  return (
    <div
      className={[
        "flex h-full min-h-0 flex-col rounded-2xl bg-[#151515CC] p-2 [container-type:inline-size]",
        className,
      ].join(" ")}
    >
      <h3 className="text-left font-medium text-slate-300 font-manrope leading-snug
                     text-[clamp(0.8rem,1vw,1rem)]">
        {title}
      </h3>

      <div className="mt-2 relative flex-1 min-h-[220px] sm:min-h-[260px]">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
}
