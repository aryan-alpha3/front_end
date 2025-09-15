// AlertSeverityLine.tsx (only colors changed vs previous)
"use client";

import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
  type ChartData,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

type SeveritySeries = {
  low?: number[];
  medium?: number[];
  high?: number[];
  critical?: number[];
};

export default function AlertSeverityLine({
  data = {},
  className = "",
}: {
  data?: SeveritySeries;
  className?: string;
}) {
  const labelMMMdd = (d: Date) =>
    d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

  const buildLast7Days = () => {
    const days: Date[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      days.push(d);
    }
    return days;
  };

  const normalize7 = (arr?: number[]) => {
    const a = Array.isArray(arr) ? arr.slice() : [];
    if (a.length >= 7) return a.slice(a.length - 7);
    const pad = 7 - a.length;
    return new Array(pad).fill(0).concat(a);
  };

  const labels = useMemo(() => buildLast7Days().map(labelMMMdd), []);

  // === Colors ===
  // Keep: Low (emerald) and Critical (red)
  const emerald = { border: "#047857", fill: "rgba(16,185,129,0.1)" };   // Low
  const red     = { border: "#B91C1C", fill: "rgba(239, 68, 68, 0.1)" }; // Critical
  // Change: Medium -> Blue, High -> Purple
  const blue    = { border: "#1D4ED8", fill: "rgba(59,130,246,0.1)" };   // Medium
  const purple  = { border: "#6D28D9", fill: "rgba(167,139,250,0.1)" };  // High

  const datasets = useMemo(
    () => [
      {
        label: "Low",
        data: normalize7(data.low),
        fill: true,
        tension: 0.25,
        pointRadius: 1.5,
        pointHoverRadius: 4,
        borderWidth: 1,
        borderCapStyle: "round" as const,
        borderJoinStyle: "round" as const,
        backgroundColor: emerald.fill,
        borderColor: emerald.border,
        spanGaps: true,
      },
      {
        label: "Medium",
        data: normalize7(data.medium),
        fill: true,
        tension: 0.25,
        pointRadius: 1.5,
        pointHoverRadius: 4,
        borderWidth: 1,
        borderCapStyle: "round" as const,
        borderJoinStyle: "round" as const,
        backgroundColor: blue.fill,
        borderColor: blue.border,
        spanGaps: true,
      },
      {
        label: "High",
        data: normalize7(data.high),
        fill: true,
        tension: 0.25,
        pointRadius: 1.5,
        pointHoverRadius: 4,
        borderWidth: 1,
        borderCapStyle: "round" as const,
        borderJoinStyle: "round" as const,
        backgroundColor: purple.fill,
        borderColor: purple.border,
        spanGaps: true,
      },
      {
        label: "Critical",
        data: normalize7(data.critical),
        fill: true,
        tension: 0.25,
        pointRadius: 1.5,
        pointHoverRadius: 4,
        borderWidth: 1,
        borderCapStyle: "round" as const,
        borderJoinStyle: "round" as const,
        backgroundColor: red.fill,
        borderColor: red.border,
        spanGaps: true,
      },
    ],
    [data.low, data.medium, data.high, data.critical]
  );

  const chartData = useMemo<ChartData<"line">>(
    () => ({ labels, datasets }),
    [labels, datasets]
  );

  const options = useMemo<ChartOptions<"line">>(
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
            font: { size: 11, family: "Manrope"},
          },
        },
        tooltip: {
          callbacks: {
            title: (items) => items?.[0]?.label ?? "",
            label: (ctx) => `${ctx.dataset?.label ?? ""}: ${ctx.parsed?.y ?? 0}`,
          },
        },
        filler: { propagate: false },
      },
      elements: { line: { fill: true } },
      scales: {
        x: {
          ticks: { color: "#cbd5e1", maxRotation: 0, autoSkip: true },
          grid: { color: "rgba(148,163,184,0.15)", lineWidth: 0.5 },
        },
        y: {
          title: { display: true, text: "Count", color: "#cbd5e1" },
          ticks: { color: "#cbd5e1", precision: 0 },
          grid: { color: "rgba(148,163,184,0.15)", lineWidth: 0.5 },
          beginAtZero: true,
        },
      },
      interaction: { mode: "nearest", intersect: false },
    }),
    []
  );

  return (
    <div className={["flex h-full min-h-0 flex-col rounded-2xl bg-[#151515CC] p-2", className].join(" ")}>
      <h3 className="text-left font-medium text-slate-300 font-manrope leading-snug text-[clamp(0.8rem,1vw,1rem)]">
        Alert Investigation By Severity
      </h3>
      <div className="mt-2 relative flex-1 min-h-[200px] sm:min-h-[240px]">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}
