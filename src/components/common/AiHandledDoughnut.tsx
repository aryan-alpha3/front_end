"use client";

import React from "react";
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  ArcElement,
  type ChartOptions,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(Title, Tooltip, ArcElement);

interface ChartProps {
  labels: string[];
  data: number[];
  title?: string;
  backgroundColors?: string[];
  borderColors?: string[];
  className?: string;
}

const AiHandledDoughnut: React.FC<ChartProps> = ({
  labels,
  data,
  title = "AI Handled vs Escalated",
  backgroundColors = [
    "rgba(75, 192, 192, 0.6)",
    "rgba(255, 99, 132, 0.6)",
  ],
  borderColors = [
    "rgba(75, 192, 192, 1)",
    "rgba(255, 99, 132, 1)",
  ],
  className = "",
}) => {
  const chartData = {
    labels,
    datasets: [
      {
        label: title,
        data,
        backgroundColor: backgroundColors,
        borderColor: borderColors,
        borderWidth: 2,
        hoverOffset: 10,
      },
    ],
  };

  const options: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }, // 🔑 disable default legend
      title: { display: false },
      tooltip: { enabled: true },
    },
  };

  return (
    <div
      className={`w-full h-full flex flex-row items-center justify-center  ${className}`}
    >
      {/* Custom Legend on left */}
      <div className="flex flex-col gap-2">
        {labels.map((label, idx) => (
          <div key={label} className="flex items-center gap-2 ">
            <span
              className="block w-1 h-1 rounded-full" // 🔹 smaller dot
              style={{ backgroundColor: backgroundColors[idx] }}
            />
            <span className="[font-size:clamp(0.65rem,1.5vw,0.8rem)] font-roboto"> 
              {label}: {data[idx]}
            </span>
          </div>
        ))}
      </div>

      {/* Doughnut on right */}
      <div className="w-[70%] h-[70%]"> 
        <Doughnut data={chartData} options={options} />
      </div>
    </div>
  );
};

export default AiHandledDoughnut;
