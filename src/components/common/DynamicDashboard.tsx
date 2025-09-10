"use client";

import { useMemo, useEffect, useRef, useState } from "react";
import { MiniFutursiticShield } from "./MiniFuturisticShield";
import {
  ReactFlow,
  ReactFlowProvider,
  Position,
  Handle,
  BaseEdge,
  EdgeLabelRenderer,
  ConnectionMode,
  type Node,
  type Edge,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { SentinelOne } from "@/assets/svg/SentinelOne";
import { CrowdStrike } from "@/assets/svg/CrowdStrike";
import { Checkpoint } from "@/assets/svg/Checkpoint";
import { PaloAlto } from "@/assets/svg/PaloAlto";
import { Fortinet } from "@/assets/svg/Fortinet";
import { Proofpoint } from "@/assets/svg/Proofpoint";
import { Azure } from "@/assets/svg/Azure";
import { Okta } from "@/assets/svg/Okta";
import { Aws } from "@/assets/svg/Aws";
import { Gcp } from "@/assets/svg/Gcp";
import { OtherSource } from "@/assets/svg/OtherSource";
import { RotatingBrain } from "./RotatingBrain";

// ------------------ Constants ------------------
const RED = "#FF2B2B"; // vendor edges
const BLUE = "#00D1FF"; // default non-vendor edge color
const YELLOW = "#FFB000"; // autoresolved brain
const ESC_RED = "#FF2B2B"; // escalate brain
const GREEN = "#22C55E"; // ✅ resolved wire color

// ------------------ Types ------------------
export type KnownVendor =
  | "SentinelOne"
  | "CrowdStrike"
  | "Checkpoint"
  | "PaloAlto"
  | "Fortinet"
  | "Proofpoint"
  | "Azure"
  | "Okta"
  | "Aws"
  | "Gcp";

export type ThreatVizProps = {
  incidents?: number; // total alerts from all sources
  leads?: number; // count to show next to mini brain -> shield
  autoResolved?: number; // count for auto brain
  escalated?: number; // count for escalate brain
  resolved?: number; // count for resolved leaf
  unresolved?: number; // count for unresolved leaf
  edgeColors?: Partial<Record<string, string>>; // per-edge color overrides
};

// ------------------ Node Components ------------------
const SourceIcons = {
  SentinelOne,
  CrowdStrike,
  Checkpoint,
  PaloAlto,
  Fortinet,
  Proofpoint,
  Azure,
  Okta,
  Aws,
  Gcp,
  OtherSource,
};

function SourceNode({ data }: any) {
  const iconKey = (data?.iconKey ?? data?.label) as keyof typeof SourceIcons;
  const Icon = SourceIcons[iconKey] || SentinelOne;
  return (
    <div className="flex items-center gap-2">
      <Icon />
      <div className=" px-3 rounded-2xl flex items-center justify-center">
        <span className="text-white text-base font-roboto ">{data?.displayName ?? data?.label}</span>
      </div>
      <Handle type="source" position={Position.Right} id="out" style={{ opacity: 0, width: 0, height: 0 }} />
    </div>
  );
}

function ShieldNode() {
  return (
    <div className="relative bottom-12 right-5">
      <div className="absolute inset-0 rounded-2xl blur-2xl" />
      <MiniFutursiticShield />
      {/* inputs from mini brain */}
      <Handle key="in-from-mini" type="target" position={Position.Left} id={`in-from-mini`} style={{ opacity: 0, width: 0, height: 0 }} />
      <Handle key="out-main" type="source" position={Position.Right} id="out-main" style={{ opacity: 0, width: 0, height: 0, top: "50%" }} />
    </div>
  );
}

function MiniBrainNode({ data }: any) {
  return (
    <div className="relative">
      <RotatingBrain size={200} value='12'/>
      <Handle type="target" position={Position.Left} id="in" style={{ opacity: 0, width: 0, height: 0 }} />
      <Handle type="source" position={Position.Right} id="out" style={{ opacity: 0, width: 0, height: 0 }} />
      <Handle type="source" position={Position.Bottom} id="out-bottom" style={{ opacity: 0, width: 0, height: 0 }} />
    </div>
  );
}

function AutoBrainNode({ data }: any) {
  return (
    <div className="relative top-8 left-6">
      <RotatingBrain color={YELLOW} size={120} value={data?.value ?? 0} />
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-sm text-yellow-300 font-semibold select-none">
        {data?.label ?? "autoresolved"}
      </div>
      <Handle type="target" position={Position.Left} id="in" style={{ opacity: 0, width: 0, height: 0 }} />
    </div>
  );
}

function EscalateBrainNode({ data }: any) {
  return (
    <div className="relative top-2 left-2">
      <RotatingBrain color={ESC_RED} size={120} value={data?.value ?? 0} />
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-sm text-red-300 font-semibold select-none">
        {data?.label ?? "escalate"}
      </div>
      <Handle type="target" position={Position.Left} id="in" style={{ opacity: 0, width: 0, height: 0 }} />
      <Handle type="source" position={Position.Right} id="out" style={{ opacity: 0, width: 0, height: 0 }} />
    </div>
  );
}

// function LabelNode({ data }: any) {
//   return (
//     <div
//       className={[
//         "select-none border rounded-md px-3 py-1 text-sm",
//         "bg-black/40 text-white border-white/10 shadow-md",
//         data?.className || "",    // 👈 override or extend classes
//       ].join(" ")}
//       style={data?.style}          // 👈 inline CSS support
//     >
//       {data?.text}
//       <Handle
//         type="target"
//         position={Position.Left}
//         id="in"
//         style={{ opacity: 0, width: 0, height: 0 }}
//       />
//     </div>
//   );
// }

function LabelNode({ data }: any) {
  return (
    <div
      className={[
        "select-none flex items-center justify-center",
        "w-20 h-20", // square base for diamond
        data?.className || "",
      ].join(" ")}
      style={{
        transform: "rotate(45deg)",
        ...data?.style, // allow inline overrides
      }}
    >
      {/* Rotate text back so it’s straight */}
      <div
        className="text-sm font-medium"
        style={{ transform: "rotate(-45deg)" }}
      >
        {data?.text}
      </div>

      {/* Keep invisible handle for connections */}
      <Handle
        type="target"
        position={Position.Left}
        id="in"
        style={{ opacity: 0, width: 0, height: 0 }}
      />
    </div>
  );
}



// ------------------ Edge Renderers ------------------
function EdgePulses({ path, pulses }: { path: string; pulses: { id: string; color: string; durationMs: number }[] }) {
  return (
    <EdgeLabelRenderer>
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {pulses.map((p) => (
          <div
            key={p.id}
            style={{
              position: "absolute",
              width: 10,
              height: 10,
              borderRadius: "9999px",
              background: p.color,
              boxShadow: `0 0 10px ${p.color}`,
              offsetPath: `path("${path}")`,
              offsetDistance: "0%",
              animation: `pulse-move ${p.durationMs}ms linear 1`,
            }}
          />
        ))}
      </div>
    </EdgeLabelRenderer>
  );
}

// Red dashed vendor bezier
function VendorPulseEdge(props: any) {
  const { sourceX, sourceY, targetX, targetY, data } = props;
  const color = RED;
  const path = `M ${sourceX},${sourceY} C ${(sourceX + targetX) / 2},${sourceY} ${(sourceX + targetX) / 2},${targetY} ${targetX},${targetY}`;
  return (
    <>
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 0.5 }} />
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 2, strokeDasharray: 12, animation: "dash-move 1.6s linear infinite" }} />
      <EdgePulses path={path} pulses={data?.pulses ?? []} />
    </>
  );
}

// Curved edge with label & custom color
function CurvedEdge(props: any) {
  const { sourceX, sourceY, targetX, targetY, data, label } = props;
  const color = data?.color || BLUE;
  const dashed = data?.dashed ?? true;
  const path = `M ${sourceX},${sourceY} C ${(sourceX + targetX) / 2},${sourceY} ${(sourceX + targetX) / 2},${targetY} ${targetX},${targetY}`;
  const labelX = (sourceX + targetX) / 2;
  const labelY = (sourceY + targetY) / 2;
  return (
    <>
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 0.5 }} />
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 2, strokeDasharray: dashed ? 12 : undefined, animation: dashed ? "dash-move 1.6s linear infinite" : undefined }} />
      {label ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
              fontSize: 16,
              fontWeight: 700,
              color,
              padding: "4px 12px",
              borderRadius: 8,
              background: "rgba(0,0,0,0.4)",
              border: `1px solid ${color}33`,
              boxShadow: `0 0 8px ${color}44`,
              userSelect: "none",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
      <EdgePulses path={path} pulses={data?.pulses ?? []} />
    </>
  );
}

// Step (right-then-vertical) edge with label & custom color
function StepEdgeStyled(props: any) {
  const { sourceX, sourceY, targetX, targetY, data, label } = props;
  const color = data?.color || BLUE;
  const dashed = data?.dashed ?? false; // default solid
  const midX = (sourceX + targetX) / 2;
  const path = `M ${sourceX},${sourceY} L ${midX},${sourceY} L ${midX},${targetY} L ${targetX},${targetY}`;
  const labelX = midX;
  const labelY = (sourceY + targetY) / 2;
  return (
    <>
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 0.5 }} />
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 2, strokeDasharray: dashed ? 12 : undefined, animation: dashed ? "dash-move 1.6s linear infinite" : undefined }} />
      {label ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
              fontSize: 16,
              fontWeight: 700,
              color,
              padding: "4px 12px",
              borderRadius: 8,
              background: "rgba(0,0,0,0.4)",
              border: `1px solid ${color}33`,
              boxShadow: `0 0 8px ${color}44`,
              userSelect: "none",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
      <EdgePulses path={path} pulses={data?.pulses ?? []} />
    </>
  );
}

function MiniToAutoEdge(props: any) {
  const { sourceX, sourceY, targetX, targetY, data, label } = props;
  const color = data?.color || "yellow";
  const dashed = data?.dashed ?? true;

  // how far down the curve should dip
  const verticalOffset = data?.offset ?? 100;

  // control points pulled down to create a quarter-arc
  const cp1x = sourceX;
  const cp1y = sourceY + verticalOffset;
  const cp2x = targetX;
  const cp2y = sourceY + verticalOffset;

  const path = `M ${sourceX},${sourceY} 
                C ${cp1x},${cp1y} ${cp2x},${cp2y} ${targetX},${targetY}`;

  const labelX = (sourceX + targetX) / 2;
  const labelY = sourceY + verticalOffset / 2;

  return (
    <>
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 0.5 }} />
      <BaseEdge
        path={path}
        style={{
          stroke: color,
          strokeWidth: 2,
          strokeDasharray: dashed ? 12 : undefined,
          animation: dashed ? "dash-move 1.6s linear infinite" : undefined,
        }}
      />
      {label ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
              fontSize: 16,
              fontWeight: 700,
              color,
              padding: "4px 12px",
              borderRadius: 8,
              background: "rgba(0,0,0,0.4)",
              border: `1px solid ${color}33`,
              boxShadow: `0 0 8px ${color}44`,
              userSelect: "none",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
}

const edgeTypes = {
  vendorBeam: VendorPulseEdge,
  curvedBeam: CurvedEdge,
  stepBeam: StepEdgeStyled,
  miniAutoBeam: MiniToAutoEdge,
} as const;

const nodeTypes = {
  sourceNode: SourceNode,        
  shieldNode: ShieldNode,        // Id-13
  miniBrainNode: MiniBrainNode,  // Id-12 (MiniFutursiticShield)
  autoBrainNode: AutoBrainNode,  // Id-14
  escalateBrainNode: EscalateBrainNode, // Id-15
  labelNode: LabelNode,          // Id-16/17 text and Incidents label
} as const;

// ------------------ Main ------------------
export default function ThreatVisualizationbeta({
  incidents,
  leads,
  autoResolved = 0,
  escalated = 0,
  resolved = 0,
  unresolved = 0,
  edgeColors = {},
}: ThreatVizProps) {
  // ---------------- Explicit Layout (absolute numbers) ----------------
  // Vendors: keep as-is
  const vendorX = -700;
  const vendorYs = [30, 93.333, 156.667, 220, 283.333, 346.667, 410, 473.333, 536.667, 600, 663.333];

  // Core nodes explicit positions
  const miniPos = { x: 1, y: 240 };         // Id-12
  const incidentsPos = { x: -100, y: 300 };    // label before Id-12
  const shieldPos = { x: 400, y: 188 };       // Id-13
  const autoPos = { x: 950, y: 450 };        // Id-14 (yellow)
  const escalPos = { x: 970, y: 50 };        // Id-15 (red)
  const resolvedPos = { x: 1250, y: 20 };     // Id-16 (text)
  const unresolvedPos = { x: 1250, y: 200 };  // Id-17 (text)

  // NEW: label positions (tweak to taste)
const leadsLabelPos = { x: 250, y: 350 };
// const autoLabelPos  = { x: 270, y: 540 };
const caseLabelPos  = { x: 840, y: 300 };

  // ---------------- Nodes ----------------
  const [nodes, setNodes] = useState<Node[]>([
    // Id-1..Id-11: Vendors (unchanged positions)
    { id: "SentinelOne", type: "sourceNode", position: { x: vendorX, y: vendorYs[0] }, data: { label: "SentinelOne" } },
    { id: "CrowdStrike", type: "sourceNode", position: { x: vendorX, y: vendorYs[1] }, data: { label: "CrowdStrike" } },
    { id: "Checkpoint", type: "sourceNode", position: { x: vendorX, y: vendorYs[2] }, data: { label: "Checkpoint" } },
    { id: "PaloAlto", type: "sourceNode", position: { x: vendorX, y: vendorYs[3] }, data: { label: "PaloAlto" } },
    { id: "Fortinet", type: "sourceNode", position: { x: vendorX, y: vendorYs[4] }, data: { label: "Fortinet" } },
    { id: "Proofpoint", type: "sourceNode", position: { x: vendorX, y: vendorYs[5] }, data: { label: "Proofpoint" } },
    { id: "Azure", type: "sourceNode", position: { x: vendorX, y: vendorYs[6] }, data: { label: "Azure" } },
    { id: "Okta", type: "sourceNode", position: { x: vendorX, y: vendorYs[7] }, data: { label: "Okta" } },
    { id: "Aws", type: "sourceNode", position: { x: vendorX, y: vendorYs[8] }, data: { label: "Aws" } },
    { id: "Gcp", type: "sourceNode", position: { x: vendorX, y: vendorYs[9] }, data: { label: "Gcp" } },
    { id: "OtherSource", type: "sourceNode", position: { x: vendorX, y: vendorYs[10] }, data: { label: "OtherSource", displayName: "Other Sources" } },

    // Id-12: Triage Brain (blue)
    { id: "mini", type: "miniBrainNode", position: miniPos, data: { value: leads } },

    // Incidents label just before mini brain
    { id: "incidentsLabel", type: "labelNode", position: incidentsPos, data: { text: `Incidents (${incidents})`, className: "bg-red-600/20 text-red-200" } },

    // Id-13: FuturisticShield
    { id: "shield", type: "shieldNode", position: shieldPos, data: {} },

    // Id-14: AutoResolved brain (yellow)
    { id: "auto", type: "autoBrainNode", position: autoPos, data: { value: autoResolved, label: `autoresolved${autoResolved ? ` (${autoResolved})` : ""}` } },

    // Id-15: Escalate brain (red)
    { id: "escalate", type: "escalateBrainNode", position: escalPos, data: { value: escalated, label: `escalate${escalated ? ` (${escalated})` : ""}` } },

    // Id-16 & Id-17: simple text nodes
    { id: "resolvedLabel", type: "labelNode", position: resolvedPos, data: { text: `Resolved${resolved ? ` (${resolved})` : ""}` } },
    { id: "unresolvedLabel", type: "labelNode", position: unresolvedPos, data: { text: `Unresolved${unresolved ? ` (${unresolved})` : ""}` } },

    // NEW: free labels
  { id: "leadsLabel", type: "labelNode", position: leadsLabelPos, data: { text: `Leads (${leads ?? 0})`,className: "bg-blue-600/20 text-blue-300 border-blue-400/40 shadow-lg rounded-full uppercase",
    style: { fontSize: "14px", letterSpacing: "0.05em" } } },
  // { id: "autoFreeLabel", type: "labelNode", position: autoLabelPos, data: { text: autoResolved ? `Autoresolved (${autoResolved})` : "Autoresolved",className: "bg-blue-500/10 text-blue-200 border-blue-300/40 italic tracking-wide", } },
  { id: "caseFreeLabel", type: "labelNode", position: caseLabelPos, data: { text: "Case",className: "bg-yellow-500/20 text-yellow-300 border-yellow-400/40 font-bold", } },
  ]);

  // Update dynamic labels when counts change
  // useEffect(() => {
  //   setNodes((nds) =>
  //     nds.map((n) =>
  //       n.id === "incidentsLabel"
  //         ? { ...n, data: { ...n.data, text: `Incidents (${incidents})` } }
  //         : n.id === "auto"
  //         ? { ...n, data: { ...n.data, value: autoResolved, label: `Autoresolved${autoResolved ? ` (${autoResolved})` : ""}` } }
  //         : n.id === "escalate"
  //         ? { ...n, data: { ...n.data, value: escalated, label: `Escalate${escalated ? ` (${escalated})` : ""}` } }
  //         : n.id === "resolvedLabel"
  //         ? { ...n, data: { ...n.data, text: `Resolved${resolved ? ` (${resolved})` : ""}` } }
  //         : n.id === "unresolvedLabel"
  //         ? { ...n, data: { ...n.data, text: `Unresolved${unresolved ? ` (${unresolved})` : ""}` } }
  //         : n.id === "mini"
  //         ? { ...n, data: { ...n.data, value: leads } }
  //         : n
  //     )
  //   );
  // }, [incidents, leads, autoResolved, escalated, resolved, unresolved]);

  useEffect(() => {
  setNodes((nds) =>
    nds.map((n) =>
      n.id === "incidentsLabel"
        ? { ...n, data: { ...n.data, text: `Incidents (${incidents ?? 0})` } }
      : n.id === "auto"
        ? { ...n, data: { ...n.data, value: autoResolved, label: `Autoresolved${autoResolved ? ` (${autoResolved})` : ""}` } }
      : n.id === "escalate"
        ? { ...n, data: { ...n.data, value: escalated, label: `Escalate${escalated ? ` (${escalated})` : ""}` } }
      : n.id === "resolvedLabel"
        ? { ...n, data: { ...n.data, text: `Resolved${resolved ? ` (${resolved})` : ""}` } }
      : n.id === "unresolvedLabel"
        ? { ...n, data: { ...n.data, text: `Unresolved${unresolved ? ` (${unresolved})` : ""}` } }
      : n.id === "mini"
        ? { ...n, data: { ...n.data, value: leads } }
      // NEW: update free labels
      : n.id === "leadsLabel"
        ? { ...n, data: { ...n.data, text: `Leads (${leads ?? 0})` } }
      : n.id === "autoFreeLabel"
        ? { ...n, data: { ...n.data, text: autoResolved ? `Autoresolved (${autoResolved})` : "Autoresolved" } }
      : n
    )
  );
}, [incidents, leads, autoResolved, escalated, resolved, unresolved]);




  // Pulses kept for visuals; empty by default
  const [edgePulses] = useState<Record<string, { id: string; color: string; durationMs: number }[]>>({});

  // ---------------- Edges ----------------
  const edges: Edge[] = useMemo(() => {
    // Vendors to Mini (red curved)
    const vendorToMini: Edge[] = [
      { id: "e-sentinel-mini", source: "SentinelOne", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-sentinel-mini"] ?? [] } },
      { id: "e-crowdstrike-mini", source: "CrowdStrike", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-crowdstrike-mini"] ?? [] } },
      { id: "e-checkpoint-mini", source: "Checkpoint", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-checkpoint-mini"] ?? [] } },
      { id: "e-paloalto-mini", source: "PaloAlto", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-paloalto-mini"] ?? [] } },
      { id: "e-fortinet-mini", source: "Fortinet", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-fortinet-mini"] ?? [] } },
      { id: "e-proofpoint-mini", source: "Proofpoint", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-proofpoint-mini"] ?? [] } },
      { id: "e-azure-mini", source: "Azure", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-azure-mini"] ?? [] } },
      { id: "e-okta-mini", source: "Okta", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-okta-mini"] ?? [] } },
      { id: "e-aws-mini", source: "Aws", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-aws-mini"] ?? [] } },
      { id: "e-gcp-mini", source: "Gcp", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-gcp-mini"] ?? [] } },
      { id: "e-othersource-mini", source: "OtherSource", sourceHandle: "out", target: "mini", targetHandle: "in", type: "vendorBeam", data: { pulses: edgePulses["e-othersource-mini"] ?? [] } },
    ];

    // Mini -> Shield (step, straight)
    const miniToShield: Edge = {
      id: "e-mini-shield",
      source: "mini",
      sourceHandle: "out",
      target: "shield",
      targetHandle: "in-from-mini",
      type: "stepBeam",
      // label: `Leads (${leads})`,
      data: { pulses: edgePulses["e-mini-shield"] ?? [], color: edgeColors["e-mini-shield"] || BLUE, dashed: true },
    };

    // Mini -> Auto (curved)
    // const miniToAuto: Edge = {
    //   id: "e-mini-auto",
    //   source: "mini",
    //   sourceHandle: "out-bottom",
    //   target: "auto",
    //   targetHandle: "in",
    //   type:"miniAutoBeam",
    //   // label: autoResolved ? `autoresolved (${autoResolved})` : "autoresolved",
    //   data: { pulses: edgePulses["e-mini-auto"] ?? [], color: edgeColors["e-mini-auto"] || BLUE, dashed: true, offset: 120, },
    //   style: {
    //     strokeWidth: 2,
    //     stroke: edgeColors["e-mini-auto"] || YELLOW,
    //   },
    // };

    // Shield -> Escalate (curvy, label Case)
    const shieldToEscalate: Edge = {
      id: "e-shield-escalate",
      source: "shield",
      sourceHandle: "out-main",
      target: "escalate",
      targetHandle: "in",
      type: "curvedBeam",
      // label: "Case",
      data: { pulses: edgePulses["e-shield-escalate"] ?? [], color: edgeColors["e-shield-escalate"] || YELLOW, dashed: true },
    };

    // Shield -> Auto (curvy)
    const shieldToAuto: Edge = {
      id: "e-shield-auto",
      source: "shield",
      sourceHandle: "out-main",
      target: "auto",
      targetHandle: "in",
      type: "curvedBeam",
      // label: autoResolved ? `autoresolved (${autoResolved})` : "autoresolved",
      data: { pulses: edgePulses["e-shield-auto"] ?? [], color: edgeColors["e-shield-auto"] || BLUE, dashed: true },
    };

    // ✅ Escalate -> Resolved / Unresolved (curvy)
    const escToResolved: Edge = {
      id: "e-escalate-resolved",
      source: "escalate",
      sourceHandle: "out",
      target: "resolvedLabel",
      targetHandle: "in", // attach to hidden handle
      type: "curvedBeam",
      data: { pulses: edgePulses["e-escalate-resolved"] ?? [], color: edgeColors["e-escalate-resolved"] || GREEN, dashed: true },
    };

    const escToUnresolved: Edge = {
      id: "e-escalate-unresolved",
      source: "escalate",
      sourceHandle: "out",
      target: "unresolvedLabel",
      targetHandle: "in", // attach to hidden handle
      type: "curvedBeam",
      data: { pulses: edgePulses["e-escalate-unresolved"] ?? [], color: edgeColors["e-escalate-unresolved"] || ESC_RED, dashed: true },
    };

    return [
      ...vendorToMini,
      miniToShield,
      // miniToAuto,
      shieldToEscalate,
      shieldToAuto,
      escToResolved,
      escToUnresolved,
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidents, leads, autoResolved, escalated, resolved, unresolved, edgeColors]);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const rfRef = useRef<ReactFlowInstance | null>(null);
  const PADDING_FRAC = 0.18;

  // Resize: refit on container size changes
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      const inst = rfRef.current;
      if (!inst) return;
      inst.fitView({ padding: PADDING_FRAC, duration: 0 });
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const inst = rfRef.current;
    if (!inst) return;
    const id = requestAnimationFrame(() => inst.fitView({ padding: PADDING_FRAC }));
    return () => cancelAnimationFrame(id);
  }, [incidents, leads, autoResolved, escalated, resolved, unresolved]);

  useEffect(() => {
    const onResize = () => rfRef.current?.fitView({ padding: PADDING_FRAC, duration: 0 });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <ReactFlowProvider>
      <div ref={wrapperRef} className="relative rounded-2xl overflow-hidden  bg-gradient-to-r from-[#0A0A0A] to-[#202020] h-full w-full">
        <style>{`
          @keyframes dash-move { to { stroke-dashoffset: -24; } }
          @keyframes pulse-move { to { offset-distance: 100%; } }
        `}</style>

        <ReactFlow
          className="h-full w-full"
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onInit={(inst) => {
            rfRef.current = inst;
            requestAnimationFrame(() => inst.fitView({ padding: PADDING_FRAC, duration: 0 }));
          }}
          fitView
          fitViewOptions={{ padding: PADDING_FRAC }}
          proOptions={{ hideAttribution: true }}
          connectionMode={ConnectionMode.Loose}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          panOnScroll={false}
          selectionOnDrag={false}
          nodesDraggable={false}
          nodesConnectable={false}
        />
      </div>
    </ReactFlowProvider>
  );
}
