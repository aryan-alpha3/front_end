"use client";

import { Radar, Shield } from "lucide-react";

export type SeverityRow = {
  agent: string;          // "Triage", "EDR Agent", etc.
  low: number;
  medium: number;
  high: number;
  critical: number;
};

interface AlertBySeverityProps {
  data: SeverityRow[];
  className?: string; // optional for container overrides
}

function pillClasses(
  sev: "low" | "medium" | "high" | "critical"
): string {
  switch (sev) {
    case "critical":
      return "bg-red-500/15 text-red-300 border border-red-500/30";
    case "high":
      return "bg-orange-500/15 text-orange-300 border border-orange-500/30";
    case "medium":
      return "bg-amber-500/15 text-amber-300 border border-amber-500/30";
    case "low":
    default:
      return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30";
  }
}

export default function AlertBySeverity({ data, className = "" }: AlertBySeverityProps) {
  return (
    <div className={["flex h-full min-h-0 flex-col", className].join(" ")}>
      <h3 className="flex items-center gap-2 text-left font-medium text-slate-300 font-manrope leading-snug text-[clamp(0.8rem,1vw,1rem)]">
         <Shield className="w-4 h-4 text-red-400" />
        Alert Investigation By Severity
      </h3>

      <div className="mt-2 min-h-0 flex-1 overflow-x-auto">
        <table className="w-full border-collapse text-[clamp(0.7rem,0.95vw,0.9rem)]">
          <thead>
            <tr className="text-slate-400">
              <th className="text-left font-medium px-2 py-1.5 font-manrope">
                <span className="flex items-center gap-1">
                  <Radar className="w-4 h-4 text-blue-400" />
                  Agent Name
                </span>
              </th>

              <th className="text-center font-medium px-2 py-1.5 font-manrope">
                <span className={`inline-block px-2 py-0.5 rounded-md text-xs ${pillClasses("low")}`}>
                  Low
                </span>
              </th>

              <th className="text-center font-medium px-2 py-1.5 font-manrope">
                <span className={`inline-block px-2 py-0.5 rounded-md text-xs ${pillClasses("medium")}`}>
                  Medium
                </span>
              </th>

              <th className="text-center font-medium px-2 py-1.5 font-manrope">
                <span className={`inline-block px-2 py-0.5 rounded-md text-xs ${pillClasses("high")}`}>
                  High
                </span>
              </th>

              <th className="text-center font-medium px-2 py-1.5 font-manrope">
                <span className={`inline-block px-2 py-0.5 rounded-md text-xs ${pillClasses("critical")}`}>
                  Critical
                </span>
              </th>

              <th className="text-center font-medium px-2 py-1.5 font-manrope">Total</th>
            </tr>
          </thead>

          <tbody className="text-slate-200">
            {data.map((row) => {
              const total = row.low + row.medium + row.high + row.critical;
              return (
                <tr key={row.agent} className="border-b border-neutral-800">
                  <td className="px-2 py-1.5  font-manrope font-medium whitespace-nowrap">{row.agent}</td>
                  <td className="px-2 py-1.5 text-center font-manrope">{row.low}</td>
                  <td className="px-2 py-1.5 text-center font-manrope">{row.medium}</td>
                  <td className="px-2 py-1.5 text-center font-manrope">{row.high}</td>
                  <td className="px-2 py-1.5 text-center font-manrope">{row.critical}</td>
                  <td className="px-2 py-1.5 text-center font-manrope font-semibold">{total}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
