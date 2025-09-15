// src/import AlertDetailModal from "@/components/common/AlertDetailModal";creens/AlertsScreen.tsx
import React, { useMemo, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { DataGrid } from "react-data-grid";
import type { Column } from "react-data-grid";
import { MoreVertical, ChevronsLeftRight } from "lucide-react";
import "react-data-grid/lib/styles.css";
import AlertDetailsModal from "@/components/common/AlertDetailModal";
import { fetchAlerts, type BackendAlert } from "@/lib/alertsApi";
import { transformBackendAlert } from "@/lib/alertTransform";

// ---- Types ----
type Severity = "Low" | "Medium" | "High" | "Critical";
type IncidentType = "escalated" | "non escalated";
type ThreatType = "phishing" | "malware";
type IncidentSource = "EDR" | "EMAIL" | "Identity";
type AssetType = "user" | "machine";
type FinalVerdict = "tp" | "fp" | "escalate" | "malicious" | "benign" | "suspicious";
type IncidentStatus = "resolved" | "in progress" | "unresolved" | "Active";
type TimePreset = "24h" | "48h" | "7d" | "30d" | "2mo" | "3mo" | "1y";

export interface AlertRow {
  alphaId: string;
  dateTime: string;
  severity: Severity;
  incidentType: IncidentType;
  threatType: ThreatType;
  incidentSource: IncidentSource;
  assetType: AssetType;
  description: string;
  aiConfidence: number | null;
  finalVerdict: FinalVerdict;
  incidentStatus: IncidentStatus;
  assignedTo: string;
  _backendData?: BackendAlert; // Store original backend data
}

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

// ---- Portal for column menu (renders above the grid) ----
function ColumnMenuPortal({
  anchorRect,
  onClose,
  children
}: {
  anchorRect: DOMRect;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const width = 192; // w-48
  const pad = 8;
  let left = anchorRect.left;
  if (left + width + pad > window.innerWidth) {
    left = Math.max(pad, window.innerWidth - width - pad);
  }
  const top = Math.min(anchorRect.bottom + 4, window.innerHeight - pad);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      style={{ position: "fixed", top, left, zIndex: 10000 }}
      className="bg-neutral-800 border border-neutral-700 rounded-lg shadow-xl py-1 w-48"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body
  );
}

function SelectOption({
  children,
  active = false,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        // content-hugging + no wrapping
        "font-manrope inline-flex items-center justify-start max-w-fit whitespace-nowrap",
        // box only when selected
        active
          ? "rounded-lg border border-[#8E4FB3]/60 bg-[#8E4FB3]/30 px-3 py-1 text-white"
          : "text-white px-0 py-0", // plain text, no box
        className
      ].join(" ")}
    >
      {children}
    </button>
  );
}



export default function AlertsScreen() {
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [showColumns, setShowColumns] = useState<boolean>(false);
  
  // API state
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const ALL_KEYS = [
    "alphaId",
    "dateTime", "severity", "incidentType", "threatType", "incidentSource",
    "assetType", "description", "aiConfidence", "finalVerdict", "incidentStatus", "assignedTo"
  ] as const;
  type ColKey = typeof ALL_KEYS[number];

  const [visible, setVisible] = useState<Record<ColKey, boolean>>({
    alphaId: true,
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
  const [pinnedLeft, setPinnedLeft] = useState<Set<ColKey>>(new Set());
  const [pinnedRight, setPinnedRight] = useState<ColKey | null>(null);

  // Column menu state (portal)
  type OpenMenu = { key: ColKey; rect: DOMRect } | null;
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  useEffect(() => {
    const close = () => setOpenMenu(null);
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, []);

  // Modal state (open on cell click)
  const [activeAlphaId, setActiveAlphaId] = useState<string | null>(null);
  const [openDetails, setOpenDetails] = useState<AlertRow | null>(null);

  // Fetch alerts from API
  useEffect(() => {
    const loadAlerts = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetchAlerts(500); // Fetch up to 500 alerts
        
        if (response.ok && response.data) {
          const transformedAlerts = response.data.map(transformBackendAlert);
          setAlerts(transformedAlerts);
        } else {
          setError(response.error || 'Failed to fetch alerts');
          // Use empty array as fallback
          setAlerts([]);
        }
      } catch (err) {
        console.error('Error loading alerts:', err);
        setError('Failed to load alerts');
        setAlerts([]);
      } finally {
        setLoading(false);
      }
    };

    loadAlerts();
  }, []);

  const rows = alerts;

  // Unique assignees
  const assignedNames = useMemo(
    () => Array.from(new Set(rows.map(r => r.assignedTo))).sort((a, b) => a.localeCompare(b)),
    [rows]
  );

  // Base columns
  const BASE_COLUMNS = useMemo<Column<AlertRow>[]>(() => [
    { key: "alphaId",       name: "Alpha ID",            resizable: true, minWidth: 140 },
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
            <div className="h-2 bg-emerald-400 rounded" style={{ width: `${Math.max(0, Math.min(100, row.aiConfidence || 0))}%` }} />
          </div>
          <div className="mt-1 text-[12px] text-gray-300">{row.aiConfidence}%</div>
        </div>
      )
    },
    { key: "finalVerdict",   name: "Final Verdict",       resizable: true, minWidth: 130 },
    { key: "incidentStatus", name: "Incident Status",     resizable: true, minWidth: 150 },
    { key: "assignedTo",     name: "Assigned To",         resizable: true, minWidth: 160 }
  ], []);

  // Build columns with header menu + pinning + CLICKABLE CELLS (open modal)
  const columns = useMemo<Column<AlertRow>[]>(() => {
    const visibleCols = BASE_COLUMNS.filter(c => visible[c.key as ColKey]);

    return visibleCols.map((c) => {
      const k = c.key as ColKey;
      const isLeft = pinnedLeft.has(k);
      const isRight = pinnedRight === k;
      const isSorted = sort.key === k;

      const headerRenderer = (_props: any) => (
        <div className="relative flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
          {/* LEFT: menu + title */}
          <div className="flex items-center gap-1 min-w-0">
            <button
              className="px-1 py-0.5 rounded-md hover:bg-neutral-700/60"
              onClick={(e) => {
                e.stopPropagation();
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                setOpenMenu(prev => (prev && prev.key === k ? null : { key: k, rect }));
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

          {/* RIGHT: resize hint */}
          <ChevronsLeftRight className="w-3.5 h-3.5 text-gray-400/70 pointer-events-none" />

          {/* Top-layer dropdown */}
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

      // Make every cell open the modal (preserving original renderCell if any)
      const wrappedRenderCell = ((args: any) => {
        const orig = (c as any).renderCell as ((a: any) => React.ReactNode) | undefined;
        const content = orig ? orig(args) : <span>{String(args?.row?.[k] ?? "")}</span>;
        return (
          <div
            className="w-full h-full cursor-pointer"
            role="button"
            tabIndex={0}
            onClick={() => {
              const row = args.row as AlertRow;
              setActiveAlphaId(row.alphaId);
              setOpenDetails(row);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                const row = args.row as AlertRow;
                setActiveAlphaId(row.alphaId);
                setOpenDetails(row);
              }
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {content}
          </div>
        );
      }) as any;

       // Compose cell classes for pinning + active row highlight
      const cellClass =
        ((row: AlertRow) =>
          `${isRight ? "pin-right " : ""}${row.alphaId === activeAlphaId ? "row-active " : ""}`.trim()) as any;


      return {
        ...c,
        frozen: isLeft,
        renderHeaderCell: headerRenderer,
        headerRenderer,
        renderCell: wrappedRenderCell,
        cellClass,
        headerCellClass: isRight ? "pin-right" : c.headerCellClass
      } as Column<AlertRow>;
    });
  }, [BASE_COLUMNS, visible, pinnedLeft, pinnedRight, openMenu, sort]);

  // Reorder columns: left pins first, then middle, right pin last
  const orderedColumns = useMemo(() => {
    const left = columns.filter(c => pinnedLeft.has(c.key as ColKey));
    const right = columns.filter(c => pinnedRight && c.key === pinnedRight);
    const middle = columns.filter(c => !pinnedLeft.has(c.key as ColKey) && c.key !== pinnedRight);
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
      incidentStatus: ["in progress", "resolved", "unresolved"] as const
    };
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

    function cmp(a: AlertRow, b: AlertRow) {
      const key = sort.key as ColKey;
      switch (key) {
        case "dateTime": {
          const da = parseLocalDateTime(a.dateTime).getTime();
          const db = parseLocalDateTime(b.dateTime).getTime();
          return da - db;
        }
        case "aiConfidence":
          return (a.aiConfidence || 0) - (b.aiConfidence || 0);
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

  

  return (
    <div className="h-full w-full" style={{ fontFamily: "Manrope, ui-sans-serif, system-ui" }}>
      <div className="relative max-w-[2000px] mx-auto w-full min-w-0">
        {/* Heading */}
        <div className="mb-3 md:mb-4">
          <h1 className="text-[clamp(16px,1.5vw,22px)] font-semibold font-manrope text-gray-100">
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
  <div className="px-3 py-3 border-b border-neutral-700/60 grid gap-4 md:grid-cols-3 text-[13px] text-white font-manrope">
    {/* Severity */}
    <div>
      <div className="mb-1 text-gray-300">Severity</div>
      <div className="flex flex-col gap-1.5">
        {(["Low","Medium","High","Critical"] as Severity[]).map(sv => (
          <SelectOption
            key={sv}
            active={fSeverity.has(sv)}
            onClick={() => toggle(setFSeverity, sv)}
          >
            {sv}
          </SelectOption>
        ))}
      </div>
    </div>

    {/* Incident type */}
    <div>
      <div className="mb-1 text-gray-300">Incident type</div>
      <div className="flex flex-col gap-1.5">
        {(["escalated","non escalated"] as IncidentType[]).map(t => (
          <SelectOption
            key={t}
            active={fType.has(t)}
            onClick={() => toggle(setFType, t)}
          >
            <span className="capitalize">{t}</span>
          </SelectOption>
        ))}
      </div>
    </div>

    {/* Threat type */}
    <div>
      <div className="mb-1 text-gray-300">Threat type</div>
      <div className="flex flex-col gap-1.5">
        {(["phishing","malware"] as ThreatType[]).map(t => (
          <SelectOption
            key={t}
            active={fThreat.has(t)}
            onClick={() => toggle(setFThreat, t)}
          >
            <span className="capitalize">{t}</span>
          </SelectOption>
        ))}
      </div>
    </div>

    {/* Incident source */}
    <div>
      <div className="mb-1 text-gray-300">Incident source</div>
      <div className="flex flex-col gap-1.5">
        {(["EDR","EMAIL","Identity"] as IncidentSource[]).map(src => (
          <SelectOption
            key={src}
            active={fSource.has(src)}
            onClick={() => toggle(setFSource, src)}
          >
            {src}
          </SelectOption>
        ))}
      </div>
    </div>

    {/* Status */}
    <div>
      <div className="mb-1 text-gray-300">Status</div>
      <div className="flex flex-col gap-1.5">
        {(["resolved","in progress","unresolved"] as IncidentStatus[]).map(st => (
          <SelectOption
            key={st}
            active={fStatus.has(st)}
            onClick={() => toggle(setFStatus, st)}
          >
            <span className="capitalize">{st}</span>
          </SelectOption>
        ))}
      </div>
    </div>

    {/* Final verdict */}
    <div>
      <div className="mb-1 text-gray-300">Final verdict</div>
      <div className="flex flex-col gap-1.5">
        {(["tp","fp","escalate"] as FinalVerdict[]).map(v => (
          <SelectOption
            key={v}
            active={fVerdict.has(v)}
            onClick={() => toggle(setFVerdict, v)}
          >
            <span className="uppercase">{v}</span>
          </SelectOption>
        ))}
      </div>
    </div>

    {/* Assigned to (vertical, scrollable) */}
    <div className="md:col-span-2">
      <div className="mb-1 text-gray-300">Assigned to</div>
      <div className="rounded-lg border border-neutral-700/60 bg-neutral-800/60 max-h-40 overflow-y-auto">
        <div className="p-2">
          <div className="flex flex-col gap-1.5">
            {assignedNames.map(name => (
              <SelectOption
                key={name}
                active={fAssigned.has(name)}
                onClick={() => {
                  setFAssigned(prev => {
                    const next = new Set(prev);
                    next.has(name) ? next.delete(name) : next.add(name);
                    return next;
                  });
                }}
              >
                {name}
              </SelectOption>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-1 text-[12px] text-gray-400">Scroll to view more assignees</div>
    </div>
  </div>
)}


          {/* Columns panel */}
          {showColumns && (
  <div className="px-3 py-3 border-b border-neutral-700/60 grid gap-2 md:grid-cols-3 text-[13px] text-white font-manrope">
    {ALL_KEYS.map(k => (
      <SelectOption
        key={k}
        active={visible[k]}
        onClick={() => setVisible(v => ({ ...v, [k]: !v[k] }))}
      >
        <span className="capitalize">{k.replace(/([A-Z])/g, " $1")}</span>
      </SelectOption>
    ))}
  </div>
)}


          {/* Grid area */}
          <div className="p-2 md:p-3">
            {loading ? (
              <div className="h-[min(75vh,900px)] min-h-[420px] w-full min-w-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
                  <p className="text-gray-300">Loading alerts...</p>
                </div>
              </div>
            ) : error ? (
              <div className="h-[min(75vh,900px)] min-h-[420px] w-full min-w-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-red-400 mb-4">⚠️</div>
                  <p className="text-gray-300 mb-2">Failed to load alerts</p>
                  <p className="text-gray-500 text-sm">{error}</p>
                  <button 
                    onClick={() => window.location.reload()} 
                    className="mt-4 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-sm"
                  >
                    Retry
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-[min(75vh,900px)] min-h-[420px] w-full min-w-0">
                <DataGrid<AlertRow>
                  columns={orderedColumns}
                  rows={sortedRows}
                  rowKeyGetter={(r: AlertRow) => r.alphaId}
                  defaultColumnOptions={{ sortable: false, resizable: true }}  // custom sort via menu
                  className="rdg rdg-dark w-full h-full rounded-xl"
                  style={{ height: "100%", width: "100%", ...gridThemeVars }}
                />
              </div>
            )}
          </div>
        </div>
        {/* /Card */}

        {/* Details Modal */}
        <AlertDetailsModal
          open={!!openDetails}
          alert={openDetails}
          onClose={() => setOpenDetails(null)}
        />
      </div>
    </div>
  );
}
