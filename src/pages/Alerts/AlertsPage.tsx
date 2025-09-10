import React, { useMemo, useState, useEffect } from "react";
import { DataGrid } from "react-data-grid";
import type { Column } from "react-data-grid";
import { MoreVertical, ChevronsLeftRight } from "lucide-react";
import "react-data-grid/lib/styles.css";
import { createPortal } from "react-dom";


// ---- Types ----
type Severity = "low" | "medium" | "high";
type IncidentType = "escalated" | "non escalated";
type ThreatType = "phishing" | "malware";
type IncidentSource = "EDR" | "EMAIL" | "Identity";
type AssetType = "user" | "machine";
type FinalVerdict = "tp" | "fp" | "escalate";
type IncidentStatus = "resolved" | "in progress";
type TimePreset = "24h" | "48h" | "7d" | "30d" | "2mo" | "3mo" | "1y";

export interface AlertRow {
  id: string;
  dateTime: string;
  severity: Severity;
  incidentType: IncidentType;
  threatType: ThreatType;
  incidentSource: IncidentSource;
  assetType: AssetType;
  description: string;
  aiConfidence: number;
  finalVerdict: FinalVerdict;
  incidentStatus: IncidentStatus;
  assignedTo: string;
}

// ---- Dummy data ----
const seed: AlertRow[] = [
  { id: "A-1001", dateTime: "2025-09-09 10:04:31", severity: "high",   incidentType: "escalated",     threatType: "malware",  incidentSource: "EDR",     assetType: "machine", description: "Suspicious executable spawned from temp directory.", aiConfidence: 92, finalVerdict: "tp",        incidentStatus: "in progress", assignedTo: "AI-SecOps-01" },
  { id: "A-1002", dateTime: "2025-09-09 09:55:10", severity: "medium", incidentType: "non escalated", threatType: "phishing", incidentSource: "EMAIL",   assetType: "user",    description: "URL click leading to blocked domain.",                aiConfidence: 67, finalVerdict: "escalate", incidentStatus: "in progress", assignedTo: "Priya Sharma" },
  { id: "A-1003", dateTime: "2025-09-09 09:22:44", severity: "low",    incidentType: "non escalated", threatType: "malware",  incidentSource: "Identity", assetType: "user",    description: "Unusual login time noted; MFA success.",               aiConfidence: 41, finalVerdict: "fp",        incidentStatus: "resolved",     assignedTo: "AI-SecOps-01" },
  { id: "A-1004", dateTime: "2025-09-09 08:58:03", severity: "high",   incidentType: "escalated",     threatType: "phishing", incidentSource: "EMAIL",   assetType: "user",    description: "Credential harvest landing page detected.",            aiConfidence: 88, finalVerdict: "tp",        incidentStatus: "in progress", assignedTo: "Arjun Mehta" },
  { id: "A-1005", dateTime: "2025-09-09 08:35:20", severity: "medium", incidentType: "non escalated", threatType: "malware",  incidentSource: "EDR",     assetType: "machine", description: "Unsigned binary executed from downloads.",               aiConfidence: 58, finalVerdict: "escalate", incidentStatus: "in progress", assignedTo: "AI-SecOps-01" }
];

// ---- Theme (RDG CSS variables) ----
const gridThemeVars: React.CSSProperties & Record<string, string> = {
  ["--rdg-background-color"]: "#151515CC",
  ["--rdg-header-background-color"]: "#1b1b1bcc",
  ["--rdg-row-hover-background-color"]: "rgba(255,255,255,0.06)",
  ["--rdg-row-selected-background-color"]: "rgba(59,130,246,0.10)",
  ["--rdg-color"]: "#E5E7EB",
  ["--rdg-border-color"]: "#2a2a2a",
  ["--rdg-selection-color"]: "#3b82f6",
  ["--rdg-checkbox-color"]: "#cbd5e1",
  ["--rdg-header-draggable-color"]: "#9CA3AF"
};

// ---- Little UI helpers ----
function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] bg-neutral-700/60 text-gray-200 border border-neutral-600">
      {children}
    </span>
  );
}

const TIME_LABELS: Record<TimePreset, string> = {
  "24h": "Last 24 hours",
  "48h": "Last 48 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "2mo": "Last 2 months",
  "3mo": "Last 3 months",
  "1y": "Last year"
};

function presetToMs(preset: TimePreset): number {
  const H = 3600_000, D = 24 * H;
  switch (preset) {
    case "24h": return 24 * H;
    case "48h": return 48 * H;
    case "7d":  return 7 * D;
    case "30d": return 30 * D;
    case "2mo": return 60 * D;
    case "3mo": return 90 * D;
    case "1y":  return 365 * D;
  }
}
function parseLocalDateTime(s: string): Date {
  return new Date(s.replace(" ", "T"));
}

// ---- Sort state (custom via menu) ----
type SortDir = "ASC" | "DESC" | null;
interface SortState { key: keyof AlertRow | null; dir: SortDir; }

function ColumnMenuPortal({
  anchorRect,
  onClose,
  children
}: {
  anchorRect: DOMRect;
  onClose: () => void;
  children: React.ReactNode;
}) {
  // Compute a safe on-screen position
  const width = 192; // ≈ w-48
  const pad = 8;
  let left = anchorRect.left;
  if (left + width + pad > window.innerWidth) {
    left = Math.max(pad, window.innerWidth - width - pad);
  }
  const top = Math.min(anchorRect.bottom + 4, window.innerHeight - pad);

  // Close on Esc
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Render at the top layer
  return createPortal(
    <div
      style={{ position: "fixed", top, left, zIndex: 10000 }}
      className="bg-neutral-800 border border-neutral-700 rounded-lg shadow-xl py-1 w-48"
      onPointerDown={(e) => e.stopPropagation()} // prevent outside handler
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body
  );
}


export default function AlertsScreen() {
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [showColumns, setShowColumns] = useState<boolean>(false);

  const ALL_KEYS = [
    "dateTime", "severity", "incidentType", "threatType", "incidentSource",
    "assetType", "description", "aiConfidence", "finalVerdict", "incidentStatus", "assignedTo"
  ] as const;
  type Key = typeof ALL_KEYS[number];

  const [visible, setVisible] = useState<Record<Key, boolean>>({
    dateTime: true, severity: true, incidentType: true, threatType: true, incidentSource: true,
    assetType: true, description: true, aiConfidence: true, finalVerdict: true, incidentStatus: true, assignedTo: true
  });

  // Filters
  const [fSeverity, setFSeverity] = useState<Set<Severity>>(new Set());
  const [fType, setFType] = useState<Set<IncidentType>>(new Set());
  const [fThreat, setFThreat] = useState<Set<ThreatType>>(new Set());
  const [fSource, setFSource] = useState<Set<IncidentSource>>(new Set());
  const [fStatus, setFStatus] = useState<Set<IncidentStatus>>(new Set());
  const [fVerdict, setFVerdict] = useState<Set<FinalVerdict>>(new Set());
  const [fAssigned, setFAssigned] = useState<Set<string>>(new Set());
  const [timePreset, setTimePreset] = useState<TimePreset>("24h");

  // Sorting (custom)
  const [sort, setSort] = useState<SortState>({ key: null, dir: null });

  // Pinning
  const [pinnedLeft, setPinnedLeft] = useState<Set<Key>>(new Set()); // multiple left ok
  const [pinnedRight, setPinnedRight] = useState<Key | null>(null);   // one right for stability

  // Column menu state
type OpenMenu = { key: Key; rect: DOMRect } | null;
const [openMenu, setOpenMenu] = useState<OpenMenu>(null);

// Close on outside click / scroll / resize
useEffect(() => {
  const close = () => setOpenMenu(null);
  document.addEventListener("pointerdown", close);
  window.addEventListener("scroll", close, true);  // any scroll
  window.addEventListener("resize", close);
  return () => {
    document.removeEventListener("pointerdown", close);
    window.removeEventListener("scroll", close, true);
    window.removeEventListener("resize", close);
  };
}, []);


  const rows = seed;

  // Unique assignees
  const assignedNames = useMemo(
    () => Array.from(new Set(rows.map(r => r.assignedTo))).sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  // Base columns
  const BASE_COLUMNS = useMemo<Column<AlertRow>[]>(() => [
    { key: "dateTime",       name: "Date & Time",         resizable: true, minWidth: 170 },
    { key: "severity",       name: "Severity",            resizable: true, minWidth: 110 },
    { key: "incidentType",   name: "Incident Type",       resizable: true, minWidth: 150 },
    { key: "threatType",     name: "Threat Type",         resizable: true, minWidth: 130 },
    { key: "incidentSource", name: "Incident Source",     resizable: true, minWidth: 150 },
    { key: "assetType",      name: "Asset Type",          resizable: true, minWidth: 120 },
    { key: "description",    name: "Description (As is)", resizable: true, minWidth: 320, flex: 1 },
    {
      key: "aiConfidence",
      name: "AI Confidence (%)",
      resizable: true,
      minWidth: 160,
      renderCell: ({ row }) => (
        <div className="w-full">
          <div className="h-2 w-full bg-neutral-600/50 rounded">
            <div className="h-2 bg-emerald-400 rounded" style={{ width: `${Math.max(0, Math.min(100, row.aiConfidence))}%` }} />
          </div>
          <div className="mt-1 text-[12px] text-gray-300">{row.aiConfidence}%</div>
        </div>
      )
    },
    { key: "finalVerdict",   name: "Final Verdict",       resizable: true, minWidth: 130 },
    { key: "incidentStatus", name: "Incident Status",     resizable: true, minWidth: 150 },
    { key: "assignedTo",     name: "Assigned To",         resizable: true, minWidth: 160 }
  ], []);

  // Build columns with header menu + pinning + resizable hint icon
  const columns = useMemo<Column<AlertRow>[]>(() => {
    const visibleCols = BASE_COLUMNS.filter(c => visible[c.key as Key]);

    return visibleCols.map((c) => {
      const k = c.key as Key;
      const isLeft = pinnedLeft.has(k);
      const isRight = pinnedRight === k;
      const isSorted = sort.key === k;

const headerRenderer = (_props: any) => (
  <div className="relative flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
    {/* LEFT: 3-dots + title (+ sort arrow) */}
    <div className="flex items-center gap-1 min-w-0">
      <button
        className="px-1 py-0.5 rounded-md hover:bg-neutral-700/60"
        onClick={(e) => {
          e.stopPropagation();
          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
          setOpenMenu(prev =>
            prev && prev.key === k ? null : { key: k, rect }
          );
        }}
        aria-label={`Column menu ${c.name}`}
        title="Column options"
      >
        <MoreVertical className="w-4 h-4 text-gray-300" />
      </button>

      <span className="truncate">
        {String(c.name)}
        {isSorted && (
          <span className="ml-1 text-[11px] text-gray-400">{sort.dir === "ASC" ? "↑" : "↓"}</span>
        )}
      </span>
    </div>

    {/* RIGHT: resizable hint */}
    <ChevronsLeftRight className="w-3.5 h-3.5 text-gray-400/70 pointer-events-none" />

    {/* TOP-LAYER DROPDOWN via PORTAL */}
    {openMenu?.key === k && (
      <ColumnMenuPortal anchorRect={openMenu.rect} onClose={() => setOpenMenu(null)}>
        <button
          className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-neutral-700/60 text-gray-200"
          onClick={() => { setSort({ key: k, dir: "ASC" }); setOpenMenu(null); }}
        >
          Order by ascending
        </button>
        <button
          className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-neutral-700/60 text-gray-200"
          onClick={() => { setSort({ key: k, dir: "DESC" }); setOpenMenu(null); }}
        >
          Order by descending
        </button>
        <div className="h-px my-1 bg-neutral-700/70" />
        {!isLeft && (
          <button
            className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-neutral-700/60 text-gray-200"
            onClick={() => {
              setPinnedRight(prev => (prev === k ? null : prev));
              setPinnedLeft(prev => new Set(prev).add(k));
              setOpenMenu(null);
            }}
          >
            Pin to left
          </button>
        )}
        {!isRight && (
          <button
            className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-neutral-700/60 text-gray-200"
            onClick={() => {
              setPinnedLeft(prev => { const next = new Set(prev); next.delete(k); return next; });
              setPinnedRight(k);
              setOpenMenu(null);
            }}
          >
            Pin to right
          </button>
        )}
        {(isLeft || isRight) && (
          <button
            className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-neutral-700/60 text-gray-200"
            onClick={() => {
              setPinnedLeft(prev => { const next = new Set(prev); next.delete(k); return next; });
              setPinnedRight(prev => (prev === k ? null : prev));
              setOpenMenu(null);
            }}
          >
            Unpin
          </button>
        )}
      </ColumnMenuPortal>
    )}
  </div>
);



      return {
        ...c,
        frozen: isLeft,                                   // native left pin
        renderHeaderCell:headerRenderer,
        cellClass: isRight ? "pin-right" : c.cellClass,   // right pin for cells
        headerCellClass: isRight ? "pin-right" : c.headerCellClass // right pin for header
      } as Column<AlertRow>;
    });
  }, [BASE_COLUMNS, visible, pinnedLeft, pinnedRight, openMenu, sort]);

  // Reorder columns: left pins first, then middle, right pin last
  const orderedColumns = useMemo(() => {
    const left = columns.filter(c => pinnedLeft.has(c.key as Key));
    const right = columns.filter(c => pinnedRight && c.key === pinnedRight);
    const middle = columns.filter(c => !pinnedLeft.has(c.key as Key) && c.key !== pinnedRight);
    return [...left, ...middle, ...right];
  }, [columns, pinnedLeft, pinnedRight]);

  // Apply filters
  const filteredRows = useMemo(() => {
    const has = <T,>(set: Set<T>, v: T) => set.size === 0 || set.has(v);
    const now = Date.now();
    const cutoff = now - presetToMs(timePreset);

    return rows.filter(r => {
      const t = parseLocalDateTime(r.dateTime).getTime();
      return (
        t >= cutoff &&
        has(fSeverity, r.severity) &&
        has(fType, r.incidentType) &&
        has(fThreat, r.threatType) &&
        has(fSource, r.incidentSource) &&
        has(fStatus, r.incidentStatus) &&
        has(fVerdict, r.finalVerdict) &&
        (fAssigned.size === 0 || fAssigned.has(r.assignedTo))
      );
    });
  }, [rows, fSeverity, fType, fThreat, fSource, fStatus, fVerdict, fAssigned, timePreset]);

  // Apply custom sort
  const sortedRows = useMemo(() => {
    if (!sort.key || !sort.dir) return filteredRows;

    const enumOrder = {
      severity: ["low", "medium", "high"] as const,
      incidentType: ["non escalated", "escalated"] as const,
      finalVerdict: ["fp", "tp", "escalate"] as const,
      incidentStatus: ["in progress", "resolved"] as const
    };
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

    function cmp(a: AlertRow, b: AlertRow) {
      const key = sort.key as Key;
      switch (key) {
        case "dateTime": {
          const da = parseLocalDateTime(a.dateTime).getTime();
          const db = parseLocalDateTime(b.dateTime).getTime();
          return da - db;
        }
        case "aiConfidence":
          return a.aiConfidence - b.aiConfidence;
        case "severity":
        case "incidentType":
        case "finalVerdict":
        case "incidentStatus": {
          const order = enumOrder[key] as readonly string[];
          const ia = order.indexOf(String(a[key]));
          const ib = order.indexOf(String(b[key]));
          return ia - ib;
        }
        default: {
          const va = String(a[key] ?? "");
          const vb = String(b[key] ?? "");
          return collator.compare(va, vb);
        }
      }
    }

    const copy = [...filteredRows];
    copy.sort((a, b) => (sort.dir === "ASC" ? cmp(a, b) : -cmp(a, b)));
    return copy;
  }, [filteredRows, sort]);

  function toggle<T>(set: React.Dispatch<React.SetStateAction<Set<T>>>, v: T) {
    set(prev => {
      const next = new Set(prev);
      next.has(v) ? next.delete(v) : next.add(v);
      return next;
    });
  }
  function resetFilters() {
    setFSeverity(new Set());
    setFType(new Set());
    setFThreat(new Set());
    setFSource(new Set());
    setFStatus(new Set());
    setFVerdict(new Set());
    setFAssigned(new Set());
    setTimePreset("24h");
  }

  // ---- UI (unchanged except grid area is the fixed version) ----
  return (
    <div className="h-full w-full" style={{ fontFamily: "Manrope, ui-sans-serif, system-ui" }}>
      <div className="max-w-[2000px] mx-auto w-full min-w-0">
        {/* Heading */}
        <div className="mb-3 md:mb-4">
          <h1 className="text-[clamp(16px,1.5vw,22px)] font-semibold text-gray-100">
            Smart Alert Management
          </h1>
        </div>

        {/* Card */}
        <div className="rounded-2xl shadow-sm border border-neutral-700 overflow-hidden bg-[#151515CC] min-w-0">
          <div className="px-3 py-2 border-b border-neutral-700/60 flex flex-wrap gap-2 items-center">
            <button className="px-3 py-1.5 rounded-lg bg-neutral-700/60 text-gray-200 text-[13px] hover:bg-neutral-700"
              onClick={() => setShowFilters(s => !s)}>
              {showFilters ? "Hide filters" : "Show filters"}
            </button>

            <button className="px-3 py-1.5 rounded-lg bg-neutral-700/60 text-gray-200 text-[13px] hover:bg-neutral-700"
              onClick={() => setShowColumns(s => !s)}>
              {showColumns ? "Hide columns" : "Columns"}
            </button>

            {/* Time filter (hover dropdown) */}
            <div className="relative group">
              <button className="px-3 py-1.5 rounded-lg bg-neutral-700/60 text-gray-200 text-[13px] hover:bg-neutral-700">
                Time: {TIME_LABELS[timePreset]}
              </button>
              <div className="absolute z-30 mt-1 hidden group-hover:block bg-neutral-800 border border-neutral-700 rounded-lg shadow-lg py-1 w-48">
                {(Object.keys(TIME_LABELS) as TimePreset[]).map(p => (
                  <button
                    key={p}
                    className={`w-full text-left px-3 py-1.5 text-[13px] hover:bg-neutral-700/60 ${p === timePreset ? "text-sky-400" : "text-gray-200"}`}
                    onClick={() => setTimePreset(p)}
                  >
                    {TIME_LABELS[p]}
                  </button>
                ))}
              </div>
            </div>

            <button className="px-3 py-1.5 rounded-lg bg-neutral-700/60 text-gray-200 text-[13px] hover:bg-neutral-700" onClick={resetFilters}>
              Reset
            </button>

            <div className="ml-auto flex items-center gap-2 text-[12px] text-gray-300">
              <Pill>{sortedRows.length}</Pill>
              <span>of</span>
              <Pill>{rows.length}</Pill>
              <span>alerts</span>
            </div>
          </div>

          {/* Filters panel */}
          {showFilters && (
            <div className="px-3 py-3 border-b border-neutral-700/60 grid gap-3 md:grid-cols-3 text-[13px] text-gray-200">
              {/* Severity */}
              <div>
                <div className="mb-1 text-gray-300">Severity</div>
                <div className="flex gap-2 flex-wrap">
                  {(["low","medium","high"] as Severity[]).map(sv => (
                    <label key={sv} className="inline-flex items-center gap-1">
                      <input type="checkbox" className="accent-sky-400" checked={fSeverity.has(sv)} onChange={() => toggle(setFSeverity, sv)} />
                      <span className="capitalize">{sv}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Incident type */}
              <div>
                <div className="mb-1 text-gray-300">Incident type</div>
                <div className="flex gap-2 flex-wrap">
                  {(["escalated","non escalated"] as IncidentType[]).map(t => (
                    <label key={t} className="inline-flex items-center gap-1">
                      <input type="checkbox" className="accent-sky-400" checked={fType.has(t)} onChange={() => toggle(setFType, t)} />
                      <span className="capitalize">{t}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Threat type */}
              <div>
                <div className="mb-1 text-gray-300">Threat type</div>
                <div className="flex gap-2 flex-wrap">
                  {(["phishing","malware"] as ThreatType[]).map(t => (
                    <label key={t} className="inline-flex items-center gap-1">
                      <input type="checkbox" className="accent-sky-400" checked={fThreat.has(t)} onChange={() => toggle(setFThreat, t)} />
                      <span className="capitalize">{t}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Source */}
              <div>
                <div className="mb-1 text-gray-300">Incident source</div>
                <div className="flex gap-2 flex-wrap">
                  {(["EDR","EMAIL","Identity"] as IncidentSource[]).map(src => (
                    <label key={src} className="inline-flex items-center gap-1">
                      <input type="checkbox" className="accent-sky-400" checked={fSource.has(src)} onChange={() => toggle(setFSource, src)} />
                      <span>{src}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Status */}
              <div>
                <div className="mb-1 text-gray-300">Status</div>
                <div className="flex gap-2 flex-wrap">
                  {(["resolved","in progress"] as IncidentStatus[]).map(st => (
                    <label key={st} className="inline-flex items-center gap-1">
                      <input type="checkbox" className="accent-sky-400" checked={fStatus.has(st)} onChange={() => toggle(setFStatus, st)} />
                      <span className="capitalize">{st}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Verdict */}
              <div>
                <div className="mb-1 text-gray-300">Final verdict</div>
                <div className="flex gap-2 flex-wrap">
                  {(["tp","fp","escalate"] as FinalVerdict[]).map(v => (
                    <label key={v} className="inline-flex items-center gap-1">
                      <input type="checkbox" className="accent-sky-400" checked={fVerdict.has(v)} onChange={() => toggle(setFVerdict, v)} />
                      <span className="uppercase">{v}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Assigned to (scrollable) */}
              <div className="md:col-span-2">
                <div className="mb-1 text-gray-300">Assigned to</div>
                <div className="rounded-lg border border-neutral-700/60 bg-neutral-800/60 max-h-40 overflow-y-auto pr-2">
                  <div className="p-2 grid grid-cols-1 gap-2">
                    {assignedNames.map(name => (
                      <label key={name} className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="accent-sky-400"
                          checked={fAssigned.has(name)}
                          onChange={() => {
                            setFAssigned(prev => {
                              const next = new Set(prev);
                              next.has(name) ? next.delete(name) : next.add(name);
                              return next;
                            });
                          }}
                        />
                        <span className="text-gray-200">{name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="mt-1 text-[12px] text-gray-400">Scroll to view more assignees</div>
              </div>
            </div>
          )}

          {/* Columns panel */}
          {showColumns && (
            <div className="px-3 py-3 border-b border-neutral-700/60 grid gap-2 md:grid-cols-3 text-[13px] text-gray-200">
              {ALL_KEYS.map(k => (
                <label key={k} className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="accent-sky-400"
                    checked={visible[k]}
                    onChange={() => setVisible(v => ({ ...v, [k]: !v[k] }))}
                  />
                  <span className="capitalize">{k.replace(/([A-Z])/g, " $1")}</span>
                </label>
              ))}
            </div>
          )}

          {/* Grid area (width/scroll already fixed) */}
          <div className="p-2 md:p-3">
            <div className="h-[min(75vh,900px)] min-h-[420px] w-full min-w-0">
              <DataGrid<AlertRow>
                columns={orderedColumns}
                rows={sortedRows}
                rowKeyGetter={(r: AlertRow) => r.id}
                defaultColumnOptions={{ sortable: false, resizable: true }}  // custom sort via menu
                className="rdg rdg-dark w-full h-full rounded-xl"
                style={{ height: "100%", width: "100%", ...gridThemeVars }}
              />
            </div>
          </div>
        </div>
        {/* /Card */}
      </div>
    </div>
  );
}
