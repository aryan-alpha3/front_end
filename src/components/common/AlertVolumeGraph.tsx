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
  type ChartOptions,
  type ChartData,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export type AlertSeries = {
  source: string;   // e.g., "SentinalOne", "Checkpoint", "CrowdStrike"
  data: number[];   // 7 points, oldest -> newest (today at the end)
};

interface LineAlertSourceProps {
  series: AlertSeries[];   // can be 1..N; will render top 3 by total
  className?: string;
}

function pad2(n: number) { return n < 10 ? `0${n}` : `${n}`; }
function labelMMMdd(d: Date) {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }); // e.g. "Sep 3"
}

/** Build last 7 dates: [6 days ago, ..., today] */
function buildLast7Days(): Date[] {
  const days: Date[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }
  return days;
}

/** Ensure exactly 7 points (oldest->newest). If fewer, left-pad with 0s; if more, take the last 7. */
function normalize7(arr: number[]): number[] {
  const a = Array.isArray(arr) ? arr.slice() : [];
  if (a.length >= 7) return a.slice(a.length - 7); // last 7 (assumes already oldest->newest)
  const padCount = 7 - a.length;
  return new Array(padCount).fill(0).concat(a);
}

export default function LineAlertSource({ series, className = "" }: LineAlertSourceProps) {
  // x-axis: last 7 days, oldest -> today
  const days = useMemo(() => buildLast7Days(), []);
  const labels = useMemo(() => days.map(labelMMMdd), [days]);

  // Colors: pink, red, purple
const bgColors = [
  "rgba(255, 192, 203, 0.6)", // pink
  "rgba(255, 99, 132, 0.6)",  // red
  "rgba(0, 209, 255, 0.6)",   // cyan 
];

const borderColors = [
  "rgba(255, 192, 203, 1)",   // pink
  "rgba(255, 99, 132, 1)",    // red
  "rgba(0, 209, 255, 1)",     // cyan 
];

  // Pick top 3 by total
  const top3 = useMemo(() => {
    const withTotals = (series ?? []).map(s => ({
      ...s,
      data: normalize7(s.data || []),
      total: (s.data || []).reduce((acc, v) => acc + (Number(v) || 0), 0),
    }));
    return withTotals
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);
  }, [series]);

  const datasets = useMemo(() => {
    return top3.map((s, idx) => ({
      label: s.source,
      data: s.data,
      fill: false,
      tension: 0,
      pointRadius: 1.5,
      pointHoverRadius: 4,
      borderWidth: 0.5,
      backgroundColor: bgColors[idx % bgColors.length],
      borderColor: borderColors[idx % borderColors.length],
    }));
  }, [top3]);

  const dataObj = useMemo<ChartData<"line">>(() => ({
    labels,
    datasets,
  }), [labels, datasets]);

  const options = useMemo<ChartOptions<"line">>(() => ({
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
          font: { size: 11 },
        },
      },
      tooltip: {
        callbacks: {
          title: items => (items?.[0]?.label ?? ""), // date label (e.g., "Sep 3")
          label: ctx => {
            const src = ctx.dataset?.label ?? "";
            const val = ctx.parsed?.y ?? 0;
            return `${src}: ${val}`;
          },
        },
      },
    },
    scales: {
      x: {
        ticks: { color: "#cbd5e1", maxRotation: 0, autoSkip: true },
        grid: {
           color: "rgba(148,163,184,0.15)",  lineWidth:0.5
         
          },
      },
      y: {
        title: { display: true, text: "Count", color: "#cbd5e1" },
        ticks: { color: "#cbd5e1", precision: 0 },
        grid: { color: "rgba(148,163,184,0.15)" ,lineWidth:0.5},
        beginAtZero: true,
      },
    },
  }), []);

  return (
    <div className={["flex h-full min-h-0 flex-col rounded-2xl bg-[#151515CC] p-2", className].join(" ")}>
      <h3 className="text-left font-medium text-slate-300 font-manrope leading-snug text-[clamp(0.8rem,1vw,1rem)]">
        Top Alert Sources (Last 7 Days)
      </h3>
      <div className="mt-2 relative flex-1 min-h-[200px] sm:min-h-[240px]">
        <Line data={dataObj} options={options} />
      </div>
    </div>
  );
}
