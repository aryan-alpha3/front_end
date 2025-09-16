"use client";

import { CopyX, LocateOff, ShieldAlert, ShieldUser, ShieldX, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { getIncidentSourceIcon } from "@/assets/IncidentSources";

export type EscalatedRow = {
  alertId: string;
  analystAssigned: string;
  incidentSource: string; // e.g., "SentinelOne", "Checkpoint", "CrowdStrike", "Email", etc.
  incidentType: string;   // e.g., "Malware", "Phishing", ...
  severity: "Low" | "Medium" | "High" | "Critical" | string;
};

interface EscalatedAlertsTableProps {
  /** Provide pre-filtered arrays. The component will take the first 5 of the selected filter. */
  rowsResolved: EscalatedRow[];
  rowsUnresolved: EscalatedRow[];
  /** Optional starting filter; default is 'Unresolved' */
  initialFilter?: "Resolved" | "Unresolved";
  className?: string;
  onFilterChange?: (filter: "Resolved" | "Unresolved") => void;
}

export default function EscalatedAlertsTable({
  rowsResolved,
  rowsUnresolved,
  initialFilter = "Unresolved",
  className = "",
  onFilterChange,
}: EscalatedAlertsTableProps) {
  const [filter, setFilter] = useState<"Resolved" | "Unresolved">(initialFilter);

  const rows = useMemo(() => {
    const src = filter === "Resolved" ? rowsResolved : rowsUnresolved;
    // Take top 5 (assume parent already sorts/ranks as needed)
    return (src ?? []).slice(0, 5);
  }, [filter, rowsResolved, rowsUnresolved]);

  const toggleFilter = () => {
    const next = filter === "Resolved" ? "Unresolved" : "Resolved";
    setFilter(next);
    onFilterChange?.(next);
  };

  const pillClasses = (sev: EscalatedRow["severity"]) => {
    switch (sev.toLowerCase()) {
      case "critical":
        return " text-red-400 ";
      case "high":
        return " text-amber-300";
      case "medium":
        return "   text-orange-300 ";
      case "low":
        return " text-emerald-300";
      default:
        return " text-slate-300 ";
    }
  };

  return (
    <div
      className={[
        "flex h-full min-h-0 flex-col rounded-2xl",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-left font-medium text-slate-300 font-manrope leading-snug text-[clamp(0.8rem,1vw,1rem)]">
          <ShieldAlert className="w-4 h-4 text-red-400" />
          Recent Escalated Alerts
        </h3>

        {/* Filter button showing current filter */}
        <button
          type="button"
          onClick={toggleFilter}
          className="shrink-0 inline-flex items-center gap-2 rounded-md border border-white/10 bg-[#00d0ff85]/30 px-2.5 py-1 text-[clamp(0.7rem,0.9vw,0.85rem)] text-slate-200 hover:bg-white/10 "
          aria-label={`Toggle filter (currently ${filter})`}
          title={`Click to view ${filter === "Resolved" ? "Unresolved" : "Resolved"}`}
        >
          Filter: <span className="font-semibold">{filter}</span>
        </button>
      </div>

      {/* Table wrapper: horizontal scroll if needed */}
      <div className="mt-1 min-h-0 flex-1 overflow-hidden">
        <table
          className="w-full border-collapse text-[clamp(0.7rem,0.95vw,0.9rem)] "
          role="table"
        >
          <thead>
            <tr className="text-slate-400">
              {/* <th scope="col" className="text-left font-medium font-manrope px-2 py-1.5 whitespace-nowrap">
                 <span className="flex items-center gap-1">
                  <ShieldX className="w-4 h-4 text-red-600" />
                  Alert ID
                </span>
              </th> */}
               <th scope="col" className="text-left font-medium font-manrope px-2 py-1.5 whitespace-nowrap">
                 <span className="flex items-center gap-1">
                  <CopyX className="w-4 h-4 text-amber-200" />
                  Incident Source
                </span>
              </th>

              <th scope="col" className="text-left font-medium font-manrope px-2 py-1.5 whitespace-nowrap">
                 <span className="flex items-center gap-1">
                  <TriangleAlert className="w-4 h-4 text-yellow-400" />
                  Severity
                </span>
              </th>
              
             
              <th scope="col" className="text-left font-medium font-manrope px-2 py-1.5 whitespace-nowrap">
                 <span className="flex items-center gap-1">
                  <LocateOff className="w-4 h-4 text-blue-300" />
                  Incident Type
                </span>
              </th>
              <th scope="col" className="text-left font-medium font-manrope px-2 py-1.5 whitespace-nowrap">
                 <span className="flex items-center gap-1">
                  <ShieldUser className="w-4 h-4 text-blue-400" />
                  Analyst Assigned
                </span>
              </th>
            </tr>
          </thead>

          <tbody className="text-slate-200">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2 py-4 text-center text-slate-400">
                  No {filter.toLowerCase()} escalated alerts to show.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.alertId} className="border-b border-neutral-800">
                  {/* <td className="px-2 py-1.5 font-manrope whitespace-nowrap  ">{r.alertId}</td> */}
                  <td className="px-2 py-1.5 font-manrope text-center whitespace-nowrap">
  {(() => {
    const IconOrPath = getIncidentSourceIcon(r.incidentSource);
    if (typeof IconOrPath === "string") {
      // It's a path to a PNG → render an <img>
      return (
        <img
          src={IconOrPath}
          alt={r.incidentSource}
          className="w-5 h-5 inline-block"
        />
      );
    }
    // It's a React component (like AlertTriangle)
    const FallbackIcon = IconOrPath;
    return <FallbackIcon className="w-5 h-5 text-red-400 inline-block" />;
  })()}
</td>
                  <td className="px-2 py-1.5 font-manrope whitespace-nowrap">
                    <span className={["px-2 py-0.5 font-manrope rounded-md text-xs", pillClasses(r.severity)].join(" ")}>
                      {r.severity}
                    </span>
                  </td>
                  
                  
                  <td className="px-2 py-1.5 font-manrope whitespace-nowrap">{r.incidentType}</td>
                  <td className="px-2 py-1.5 font-manrope whitespace-nowrap">{r.analystAssigned}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
