// src/pages/Alerts/AlertDetailsPage.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  CheckCircle2,
  MoreVertical,
  Edit3,
  Trash2
} from "lucide-react";
import { useParams } from "react-router-dom";
import { fetchAlertDetails } from "@/lib/alertsApi";

type Severity = "low" | "medium" | "high";
type IncidentSource = "EDR" | "EMAIL" | "Identity";
type AssetType = "user" | "machine";
type FinalVerdict = "tp" | "fp" | "escalate";

type TabKey =
  | "overview"
  | "incidents"
  | "assets"
  | "artifacts"
  | "rule"
  | "supervisor"
  | "investigationAgent";

interface AlertSummary {
  title?: string;
  source?: IncidentSource | string;
  asset_type?: AssetType | string;
  status?: string;
  assigned_to?: string;
  threat_type?: string;
  final_verdict?: FinalVerdict | string;
  ai_confidence?: number;
  threat_name?: string;
}

interface AgentRule {
  weighted_score?: number | string;
  severity?: string;
  file_signing?: string;
  file_path?: string;
  parent_process?: string;
  command_line?: string;
  confidence_level?: number | string;
  detection_engine?: string;
  asset_type?: string;
  process_user?: string;
}

interface SupervisorEngine {
  score?: number | string;
  confidence?: number | string;
  verdict?: FinalVerdict | string;
}

interface SupervisorBlock {
  predicted_verdict?: FinalVerdict | string;
  confidence?: number | string;
  edr?: SupervisorEngine;
  gnn?: SupervisorEngine;
  firewall?: SupervisorEngine;
  email?: SupervisorEngine;
}

interface AgentBlock {
  // Agent 1 (Alert Analysis) - used in Incident Context
  severity?: string;
  file_signing?: string;
  file_path?: string;
  parent_process?: string;
  command_line?: string;
  confidence_level?: string | number;
  detection_engine?: string;
  asset_type?: string;
  process_user?: string;

  // Agent 2 (VirusTotal intelligence)
  malicious_detections?: any;
  threat_severity_medium?: any;
  threat_classification?: any;
  suspicious_sandbox?: any;
  malware_yara?: any;
  negative_reputation?: any;

  // Agent 3 (Cyberint intelligence)
  malicious_score?: any;
  malware_activities?: any;
  payload_activities?: any;
  high_risk?: any;
  suspicious_filenames?: any;
}

interface AssetsBlock {
  // User Cluster
  actor_process_user_name?: string;
  actor_user_name?: string;
  actor_process_user_domain?: string;
  // Machine Cluster
  hostname?: string;
  domain?: string;
  uuid?: string;
  machine_type?: string;
  os?: string;
  os_type?: string;
  status?: string;
  // Network Cluster
  interface_ip?: string;
  interface_name?: string;
  interface_mac?: string;
  local_ipv4?: string;
}

interface ArtifactsBlock {
  // File artifacts
  file_name?: string;
  file_path?: string;
  file_size?: number;
  sha256?: string;
  sha1?: string;
  md5?: string;
  signature?: string;
  reputation?: "black" | "white" | string;
  classification?: string;

  // Process artifacts
  originator_process?: string;
  arguments?: string;
  actor_user?: string;

  // Network artifacts
  ip?: string;
  network_status?: string;
}

interface AlertDetailsData {
  alpha_id: string;
  ingestion_time?: string;
  os_type?: string;
  severity?: Severity | string;
  summary?: AlertSummary;

  // Overall
  predicted_verdict_overall?: string;
  risk_score_overall?: number;

  // Incident Context agents
  agent_alert_analysis?: AgentBlock | null;
  agent_virustotal?: AgentBlock | null;
  agent_cyberint?: AgentBlock | null;

  // Rule Agent
  rule_agent?: AgentRule | null;

  // Supervisor Agent
  supervisor_agent?: SupervisorBlock | null;

  // Investigation Agent (Q&A)
  investigation?: { question: string; answer: string }[];

  // Assets / Artifacts
  assets?: AssetsBlock | null;
  artifacts?: ArtifactsBlock | null;

  // Final verdict + branching
  final_verdict?: FinalVerdict | string;
  has_triage?: boolean;
  has_supervisor?: boolean;
  has_investigation?: boolean;
}

/* ---------------- helpers ------------------ */
const toTitle = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function sevBadgeClass(sev?: string) {
  const s = (sev || "").toLowerCase();
  if (s === "high") return "bg-red-900/40 text-red-300";
  if (s === "medium") return "bg-yellow-900/40 text-yellow-300";
  return "bg-green-900/40 text-green-300";
}

function verdictLabel(v?: string | null) {
  const x = (v || "").toLowerCase();
  if (x === "tp") return "True Positive";
  if (x === "fp") return "False Positive";
  if (x === "escalate" || x === "escalated") return "Escalated";
  return v || "—";
}

function verdictPillClass(v?: string | null) {
  const x = (v || "").toLowerCase();
  if (x === "tp") return "bg-red-900/40 text-red-300 border-red-700/40";
  if (x === "fp") return "bg-yellow-900/40 text-yellow-300 border-yellow-700/40";
  if (x === "escalate" || x === "escalated")
    return "bg-blue-900/40 text-blue-300 border-blue-700/40";
  return "bg-white/5 text-gray-300 border-white/10";
}
const scoreText = "text-purple-400";
const confText = "text-purple-400";

/* --------- timeline logic --------- */
type StageKey = "ingested" | "triage" | "supervisor" | "investigation" | "final";
const STAGES: StageKey[] = ["ingested", "triage", "supervisor", "investigation", "final"];
const STAGE_LABEL: Record<StageKey, string> = {
  ingested: "Alert Ingested",
  triage: "Triage Agent",
  supervisor: "Supervisor Agent",
  investigation: "Investigation Agent",
  final: "Final Verdict",
};
interface StageView {
  key: StageKey;
  label: string;
  completed: boolean;
  skipped?: boolean;
  resultText?: string;
}
function buildTimeline(d: AlertDetailsData | null): StageView[] {
  if (!d) {
    return STAGES.map((k, i) => ({
      key: k,
      label: STAGE_LABEL[k],
      completed: i === 0
    }));
  }

  const triage = !!d.has_triage || true;
  const supervisor = !!d.has_supervisor;
  const investigate = !!d.has_investigation;
  const haveFinal = !!d.final_verdict;

  let flow: "triageToFinal" | "triageSupervisorFinal" | "full" | "partial" = "partial";
  if (haveFinal && triage && !supervisor && !investigate) flow = "triageToFinal";
  else if (haveFinal && triage && supervisor && !investigate) flow = "triageSupervisorFinal";
  else if (haveFinal && triage && supervisor && investigate) flow = "full";
  else flow = "partial";

  const resultFinal = verdictLabel(d.final_verdict);

  const stages: StageView[] = [
    { key: "ingested", label: STAGE_LABEL.ingested, completed: true, resultText: "Ingested" },
    { key: "triage", label: STAGE_LABEL.triage, completed: triage, resultText: triage ? "Processed" : undefined },
    { key: "supervisor", label: STAGE_LABEL.supervisor, completed: false },
    { key: "investigation", label: STAGE_LABEL.investigation, completed: false },
    { key: "final", label: STAGE_LABEL.final, completed: false }
  ];

  if (flow === "triageToFinal") {
    stages[2].completed = true; stages[2].skipped = true;
    stages[3].completed = true; stages[3].skipped = true;
    stages[4].completed = true; stages[4].resultText = resultFinal;
  } else if (flow === "triageSupervisorFinal") {
    stages[2].completed = true;
    stages[3].completed = true; stages[3].skipped = true;
    stages[4].completed = true; stages[4].resultText = resultFinal;
  } else if (flow === "full") {
    stages[2].completed = true;
    stages[3].completed = true;
    stages[4].completed = true; stages[4].resultText = resultFinal;
  } else {
    if (haveFinal) { stages[4].completed = true; stages[4].resultText = resultFinal; }
  }

  return stages;
}

/* ---------------- page ------------------ */
export default function AlertDetailsPage() {
  const { alphaId } = useParams();
  const [data, setData] = useState<AlertDetailsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  // Override dropdown
  const [overrideOpen, setOverrideOpen] = useState(false);
  const overrideRef = useRef<HTMLDivElement>(null);

  // Comments
  const [comments, setComments] = useState<{ id: string; text: string }[]>([]);
  const [commentText, setCommentText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (!alphaId) return;
    setLoading(true);
    (async () => {
      try {
        const res = await fetchAlertDetails(alphaId);
        if (res?.ok) {
          const full = res.data?.full || {};
          const normalized: AlertDetailsData = {
            alpha_id: alphaId,
            ingestion_time: res.data?.ingestion_time || res.data?.dateTime,
            os_type: full?.device_os_name || full?.device_os_family || "windows",
            severity: (res.data?.severity || "low") as Severity,
            final_verdict: res.data?.final_verdict || res.data?.finalVerdict,

            summary: {
              title: res.data?.description,
              source: res.data?.incidentSource,
              asset_type: res.data?.assetType,
              status: res.data?.incidentStatus,
              assigned_to: res.data?.assignedTo,
              threat_type: res.data?.threatType,
              final_verdict: res.data?.final_verdict || res.data?.finalVerdict,
              ai_confidence: res.data?.aiConfidence,
              threat_name: full?.threat_name
            },

            predicted_verdict_overall: res.data?.predicted_verdict_overall,
            risk_score_overall: res.data?.risk_score_overall,

            // Branching hints
            has_triage: res.data?.has_triage ?? true,
            has_supervisor: res.data?.has_supervisor ?? !!res.data?.scores?.supervisor_score,
            has_investigation: res.data?.has_investigation ?? !!res.data?.scores?.investigate_score,

            // Incident Context agents (if present)
            agent_alert_analysis: res.data?.agent_alert_analysis ?? null,
            agent_virustotal: res.data?.agent_virustotal ?? null,
            agent_cyberint: res.data?.agent_cyberint ?? null,

            // Rule Agent normalized (map from your available keys if needed)
            rule_agent: {
              weighted_score: res.data?.scores?.rule_confidence ?? res.data?.rule_agent?.weighted_score,
              severity: res.data?.rule_agent?.severity ?? res.data?.severity,
              file_signing: full?.file_signature,
              file_path: full?.file_path,
              parent_process: full?.parent_process,
              command_line: full?.process_args,
              confidence_level: res.data?.rule_agent?.confidence_level ?? res.data?.scores?.rule_confidence,
              detection_engine: res.data?.rule_agent?.detection_engine,
              asset_type: res.data?.assetType,
              process_user: full?.process_user
            },

            // Supervisor Agent block
            supervisor_agent: {
              predicted_verdict: res.data?.scores?.supervisor_verdict || res.data?.supervisor_agent?.predicted_verdict,
              confidence: res.data?.scores?.supervisor_score || res.data?.supervisor_agent?.confidence,
              edr: {
                score: res.data?.scores?.edr_score,
                confidence: res.data?.scores?.edr_confidence,
                verdict: res.data?.scores?.edr_verdict
              },
              gnn: {
                score: res.data?.scores?.gnn_confidence,
                confidence: res.data?.scores?.gnn_confidence, // you may have a dedicated field
                verdict: res.data?.scores?.gnn_verdict
              },
              firewall: {
                score: res.data?.scores?.fw_score,
                confidence: res.data?.scores?.fw_confidence,
                verdict: res.data?.scores?.fw_verdict
              },
              email: {
                score: res.data?.scores?.email_score,
                confidence: res.data?.scores?.email_confidence,
                verdict: res.data?.scores?.email_verdict
              }
            },

            // Investigation Agent Q&A
            investigation:
              res.data?.investigation ||
              [
                {
                  question: "What is the nature of this security incident?",
                  answer:
                    "This appears to be a sophisticated malware attack targeting system files."
                },
                {
                  question: "What are the likely attack vectors?",
                  answer:
                    "Email attachment or drive-by download exploiting a registry vulnerability."
                }
              ],

            assets: res.data?.assets ?? null,
            artifacts: {
              file_name: full.file_name,
              file_path: full.file_path,
              file_size: full.file_size,
              sha256: full.sha256,
              sha1: full.sha1,
              md5: full.md5,
              signature: full.file_signature,
              reputation: full.reputation,
              classification: full.classification,
              originator_process: full.process_name,
              arguments: full.process_args,
              actor_user: full.process_user,
              ip: full.dest_ip || full.source_ip,
              network_status: full.network_status
            }
          };
          setData(normalized);
        } else {
          setData({ alpha_id: alphaId, os_type: "windows", severity: "low" });
        }
      } catch {
        setData({ alpha_id: alphaId, os_type: "windows", severity: "low" });
      } finally {
        setLoading(false);
      }
    })();
  }, [alphaId]);

  // Close override on outside click
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!overrideRef.current) return;
      if (!overrideRef.current.contains(e.target as Node)) setOverrideOpen(false);
    }
    if (overrideOpen) document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [overrideRef, overrideOpen]);

  const timeline = useMemo(() => buildTimeline(data), [data]);

  function setOverride(v: FinalVerdict) {
    setData((prev) =>
      prev
        ? { ...prev, final_verdict: v, summary: { ...(prev.summary || {}), final_verdict: v } }
        : prev
    );
    setOverrideOpen(false);
    // TODO: persist to API
  }

  function addComment() {
    const text = commentText.trim();
    if (!text) return;
    const id = Math.random().toString(36).slice(2);
    setComments((c) => [{ id, text }, ...c]);
    setCommentText("");
  }
  function startEdit(id: string) {
    const c = comments.find((x) => x.id === id);
    if (!c) return;
    setEditingId(id);
    setCommentText(c.text);
  }
  function saveEdit() {
    if (!editingId) return;
    setComments((c) =>
      c.map((x) => (x.id === editingId ? { ...x, text: commentText.trim() } : x))
    );
    setEditingId(null);
    setCommentText("");
  }
  function deleteComment(id: string) {
    setComments((c) => c.filter((x) => x.id !== id));
  }

  return (
    <div
      className="h-full flex flex-col min-h-0 bg-[#151515]"
      style={{ fontFamily: "Manrope, ui-sans-serif, system-ui" }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
        {/* Centered timeline */}
        <div className="mb-4 flex justify-center">
          <div className="w-full max-w-[min(1100px,94vw)]">
            <Timeline stages={timeline} />
          </div>
        </div>

        {/* Header: ID, time, severity, OS + override */}
        <div className="flex flex-wrap items-center gap-3 justify-between mb-4">
          <div className="min-w-0">
            <div className="text-[clamp(18px,2vw,28px)] font-semibold text-white truncate">
              Alert ID: {alphaId}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[clamp(12px,1vw,14px)] text-gray-300">
              <span>Ingested: {data?.ingestion_time || "—"}</span>
              <span className="opacity-40">|</span>
              <span className={`px-2 py-0.5 rounded ${sevBadgeClass(String(data?.severity))}`}>
                {String(data?.severity || "").toUpperCase() || "—"}
              </span>
              <span className="opacity-40">|</span>
              <span>OS: {toTitle(data?.os_type || "windows")}</span>
            </div>
          </div>

          <div className="relative" ref={overrideRef}>
            <button
              onClick={() => setOverrideOpen((s) => !s)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 text-gray-200 border border-white/10 hover:bg-white/10"
            >
              Override action
              <MoreVertical className="w-4 h-4" />
            </button>
            {overrideOpen && (
              <div className="absolute right-0 mt-2 z-50 w-48 bg-neutral-900 border border-neutral-700 rounded-lg shadow-xl">
                <button
                  onClick={() => setOverride("tp")}
                  className="w-full text-left px-3 py-2 text-sm text-white hover:bg-neutral-800"
                >
                  True Positive
                </button>
                <button
                  onClick={() => setOverride("fp")}
                  className="w-full text-left px-3 py-2 text-sm text-white hover:bg-neutral-800"
                >
                  False Positive
                </button>
                <button
                  onClick={() => setOverride("escalate")}
                  className="w-full text-left px-3 py-2 text-sm text-white hover:bg-neutral-800"
                >
                  Escalate
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-neutral-700 mb-4 overflow-x-auto no-scrollbar">
          {[
            { key: "overview", label: "Overview" },
            { key: "incidents", label: "Incident Context" },
            { key: "assets", label: "Affected Assets" },
            { key: "artifacts", label: "Incident Artifacts" },
            { key: "rule", label: "Rule Agent" },
            { key: "supervisor", label: "Supervisor Agent" },
            { key: "investigationAgent", label: "Investigation Agent" }
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key as TabKey)}
              className={`px-4 py-2 text-[clamp(12px,1vw,14px)] font-medium border-b-2 -mb-[1px] mr-2 transition-colors ${
                activeTab === t.key
                  ? "border-sky-400 text-sky-400"
                  : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading…</div>
        ) : (
          <>
            {activeTab === "overview" && (
              <div className="space-y-4">
                {/* Two-column info box */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <InfoBox
                    title="Basic Information"
                    items={[
                      { label: "Title", value: data?.summary?.title },
                      { label: "Source", value: data?.summary?.source },
                      { label: "Asset Type", value: data?.summary?.asset_type },
                      { label: "Status", value: data?.summary?.status },
                      { label: "Assigned To", value: data?.summary?.assigned_to }
                    ]}
                  />
                  <InfoBox
                    title="Threat Details"
                    items={[
                      { label: "Threat Type", value: data?.summary?.threat_type },
                      {
                        label: "Final Verdict",
                        value: (
                          <span className={`px-2 py-0.5 rounded border ${verdictPillClass(
                            data?.summary?.final_verdict
                          )}`}>
                            {verdictLabel(data?.summary?.final_verdict)}
                          </span>
                        )
                      },
                      {
                        label: "AI Confidence",
                        value:
                          data?.summary?.ai_confidence != null ? (
                            <span className={confText}>{data?.summary?.ai_confidence}%</span>
                          ) : (
                            "—"
                          )
                      },
                      { label: "Threat Name", value: data?.summary?.threat_name }
                    ]}
                  />
                </div>

                {/* Alert Summary */}
                <div className="bg-[#111214] border border-white/10 rounded-lg p-4">
                  <div className="text-white font-medium mb-2">Alert Summary</div>
                  <div className="text-gray-300 text-[clamp(12px,1vw,14px)]">
                    {data?.summary?.title || "No summary provided."}
                  </div>
                </div>

                {/* Comments */}
                <div className="bg-[#111214] border border-white/10 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-white font-medium">Incident Comments</div>
                    {editingId ? (
                      <div className="flex gap-2">
                        <button
                          onClick={saveEdit}
                          className="px-3 py-1.5 rounded bg-sky-600 text-white text-sm hover:bg-sky-500"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingId(null);
                            setCommentText("");
                          }}
                          className="px-3 py-1.5 rounded bg-white/10 text-gray-200 text-sm hover:bg-white/20"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={addComment}
                        className="px-3 py-1.5 rounded bg-sky-600 text-white text-sm hover:bg-sky-500"
                      >
                        Save
                      </button>
                    )}
                  </div>
                  <textarea
                    className="w-full bg-black/20 border border-white/10 rounded p-2 text-sm text-gray-200 mb-3 outline-none focus:ring-2 focus:ring-sky-500/50"
                    rows={3}
                    placeholder="Add a comment…"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <div className="space-y-2">
                    {comments.length === 0 ? (
                      <div className="text-gray-500 text-sm">No comments yet.</div>
                    ) : (
                      comments.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-start justify-between bg-black/20 border border-white/10 rounded p-2"
                        >
                          <div className="text-gray-200 text-sm whitespace-pre-wrap">{c.text}</div>
                          <div className="flex items-center gap-2 ml-3">
                            <button
                              onClick={() => startEdit(c.id)}
                              className="p-2 hover:bg-white/10 rounded text-gray-300"
                              title="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteComment(c.id)}
                              className="p-2 hover:bg-white/10 rounded text-red-300"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "incidents" && (
              <div className="space-y-4 text-[clamp(12px,0.95vw,14px)]">
                {/* overall */}
                <div className="bg-[#111214] border border-white/10 rounded-lg p-4">
                  <div className="text-white font-medium mb-2">Incident Context</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-gray-300">
                    <L
                      label="Predicted verdict (overall)"
                      value={
                        <span className={`px-2 py-0.5 rounded border ${verdictPillClass(
                          data?.predicted_verdict_overall
                        )}`}>
                          {verdictLabel(data?.predicted_verdict_overall)}
                        </span>
                      }
                    />
                    <L
                      label="Risk score (overall)"
                      value={
                        data?.risk_score_overall != null ? (
                          <span className={scoreText}>{String(data?.risk_score_overall)}</span>
                        ) : (
                          "—"
                        )
                      }
                    />
                  </div>
                </div>

                {/* Agent 1 */}
                <AgentBox
                  title="Alert Analysis (Agent 1)"
                  emptyText="Alert details not found in this agent"
                  data={{
                    severity: data?.agent_alert_analysis?.severity,
                    file_signing: data?.agent_alert_analysis?.file_signing,
                    file_path: data?.agent_alert_analysis?.file_path,
                    parent_process: data?.agent_alert_analysis?.parent_process,
                    command_line: data?.agent_alert_analysis?.command_line,
                    confidence_level: data?.agent_alert_analysis?.confidence_level,
                    detection_engine: data?.agent_alert_analysis?.detection_engine,
                    asset_type: data?.agent_alert_analysis?.asset_type,
                    process_user: data?.agent_alert_analysis?.process_user
                  }}
                />

                {/* Agent 2 */}
                <AgentBox
                  title="VirusTotal intelligence (Agent 2)"
                  emptyText="Alert details not found in this agent"
                  data={{
                    malicious_detections: data?.agent_virustotal?.malicious_detections,
                    threat_severity_medium: data?.agent_virustotal?.threat_severity_medium,
                    threat_classification: data?.agent_virustotal?.threat_classification,
                    suspicious_sandbox: data?.agent_virustotal?.suspicious_sandbox,
                    malware_yara: data?.agent_virustotal?.malware_yara,
                    negative_reputation: data?.agent_virustotal?.negative_reputation
                  }}
                />

                {/* Agent 3 */}
                <AgentBox
                  title="Cyberint intelligence (Agent 3)"
                  emptyText="Alert details not found in this agent"
                  data={{
                    malicious_score: data?.agent_cyberint?.malicious_score,
                    malware_activities: data?.agent_cyberint?.malware_activities,
                    payload_activities: data?.agent_cyberint?.payload_activities,
                    high_risk: data?.agent_cyberint?.high_risk,
                    suspicious_filenames: data?.agent_cyberint?.suspicious_filenames
                  }}
                />
              </div>
            )}

            {activeTab === "assets" && (
              <div className="space-y-4 text-[clamp(12px,0.95vw,14px)]">
                <SectionBox title="User Cluster">
                  <TwoCol>
                    <L label="actor_process_user_name" value={data?.assets?.actor_process_user_name} />
                    <L label="actor_user_name" value={data?.assets?.actor_user_name} />
                    <L label="actor_process_user_domain" value={data?.assets?.actor_process_user_domain} />
                  </TwoCol>
                </SectionBox>

                <SectionBox title="Machine Cluster">
                  <TwoCol>
                    <L label="Hostname" value={data?.assets?.hostname} />
                    <L label="Domain" value={data?.assets?.domain} />
                    <L label="UUID" value={data?.assets?.uuid} />
                    <L label="Machine Type" value={data?.assets?.machine_type} />
                    <L label="OS" value={data?.assets?.os} />
                    <L label="OS Type" value={data?.assets?.os_type} />
                    <L label="Status" value={data?.assets?.status} />
                  </TwoCol>
                </SectionBox>

                <SectionBox title="Network Cluster">
                  <TwoCol>
                    <L label="Interface IP" value={data?.assets?.interface_ip} />
                    <L label="Interface Name" value={data?.assets?.interface_name} />
                    <L label="Interface MAC" value={data?.assets?.interface_mac} />
                    <L label="Local IPv4 address" value={data?.assets?.local_ipv4} />
                  </TwoCol>
                </SectionBox>
              </div>
            )}

            {activeTab === "artifacts" && (
              <div className="space-y-4 text-[clamp(12px,0.95vw,14px)]">
                <SectionBox title="File Artifacts">
                  <TwoCol>
                    <L label="File Name" value={data?.artifacts?.file_name} />
                    <L label="File Path" value={data?.artifacts?.file_path} />
                    <L
                      label="File Size"
                      value={
                        data?.artifacts?.file_size != null
                          ? String(data?.artifacts?.file_size)
                          : "—"
                      }
                    />
                  </TwoCol>
                  <div className="mt-3 text-gray-300 space-y-1">
                    <div className="font-medium">Hashes</div>
                    <div className="text-xs md:text-sm break-all">
                      <div>SHA256: {data?.artifacts?.sha256 || "—"}</div>
                      <div>SHA1: {data?.artifacts?.sha1 || "—"}</div>
                      <div>MD5: {data?.artifacts?.md5 || "—"}</div>
                    </div>
                  </div>
                  <TwoCol className="mt-3">
                    <L label="Signature" value={data?.artifacts?.signature} />
                    <L label="Reputation" value={data?.artifacts?.reputation || "—"} />
                    <L label="Classification" value={data?.artifacts?.classification} />
                  </TwoCol>
                </SectionBox>

                <SectionBox title="Process Artifacts">
                  <TwoCol>
                    <L label="Originator Process" value={data?.artifacts?.originator_process} />
                    <L label="Arguments" value={data?.artifacts?.arguments} />
                    <L label="Actor User" value={data?.artifacts?.actor_user} />
                  </TwoCol>
                </SectionBox>

                <SectionBox title="Network Artifacts">
                  <TwoCol>
                    <L label="IP" value={data?.artifacts?.ip} />
                    <L label="Network Status" value={data?.artifacts?.network_status} />
                  </TwoCol>
                </SectionBox>
              </div>
            )}

            {/* NEW: Rule Agent */}
            {activeTab === "rule" && (
              <div className="space-y-4 text-[clamp(12px,0.95vw,14px)]">
                <SectionBox title="Rule Agent">
                  <TwoCol>
                    <L
                      label="Weighted score"
                      value={
                        data?.rule_agent?.weighted_score != null ? (
                          <span className={scoreText}>{String(data.rule_agent.weighted_score)}</span>
                        ) : (
                          "—"
                        )
                      }
                    />
                    <L label="Severity" value={data?.rule_agent?.severity} />
                    <L label="file_signing" value={data?.rule_agent?.file_signing} />
                    <L label="file_path" value={data?.rule_agent?.file_path} />
                    <L label="parent_process" value={data?.rule_agent?.parent_process} />
                    <L label="command_line" value={data?.rule_agent?.command_line} />
                    <L
                      label="confidence_level"
                      value={
                        data?.rule_agent?.confidence_level != null ? (
                          <span className={confText}>{String(data.rule_agent.confidence_level)}</span>
                        ) : (
                          "—"
                        )
                      }
                    />
                    <L label="detection_engine" value={data?.rule_agent?.detection_engine} />
                    <L label="asset_type" value={data?.rule_agent?.asset_type} />
                    <L label="process_user" value={data?.rule_agent?.process_user} />
                  </TwoCol>
                </SectionBox>
              </div>
            )}

            {/* NEW: Supervisor Agent */}
            {activeTab === "supervisor" && (
              <div className="space-y-4 text-[clamp(12px,0.95vw,14px)]">
                <SectionBox title="Supervisor Agent (Overall)">
                  <TwoCol>
                    <L
                      label="Predicted Verdict"
                      value={
                        <span className={`px-2 py-0.5 rounded border ${verdictPillClass(
                          data?.supervisor_agent?.predicted_verdict
                        )}`}>
                          {verdictLabel(data?.supervisor_agent?.predicted_verdict)}
                        </span>
                      }
                    />
                    <L
                      label="Confidence"
                      value={
                        data?.supervisor_agent?.confidence != null ? (
                          <span className={confText}>{String(data.supervisor_agent.confidence)}</span>
                        ) : (
                          "—"
                        )
                      }
                    />
                  </TwoCol>
                </SectionBox>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SectionBox title="EDR">
                    <TwoCol>
                      <L
                        label="score"
                        value={
                          data?.supervisor_agent?.edr?.score != null ? (
                            <span className={scoreText}>{String(data.supervisor_agent.edr?.score)}</span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="confidence"
                        value={
                          data?.supervisor_agent?.edr?.confidence != null ? (
                            <span className={confText}>
                              {String(data.supervisor_agent.edr?.confidence)}
                            </span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="verdict"
                        value={
                          <span className={`px-2 py-0.5 rounded border ${verdictPillClass(
                            data?.supervisor_agent?.edr?.verdict
                          )}`}>
                            {verdictLabel(data?.supervisor_agent?.edr?.verdict)}
                          </span>
                        }
                      />
                    </TwoCol>
                  </SectionBox>

                  <SectionBox title="GNN">
                    <TwoCol>
                      <L
                        label="score"
                        value={
                          data?.supervisor_agent?.gnn?.score != null ? (
                            <span className={scoreText}>{String(data.supervisor_agent.gnn?.score)}</span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="confidence"
                        value={
                          data?.supervisor_agent?.gnn?.confidence != null ? (
                            <span className={confText}>
                              {String(data.supervisor_agent.gnn?.confidence)}
                            </span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="verdict"
                        value={
                          <span className={`px-2 py-0.5 rounded border ${verdictPillClass(
                            data?.supervisor_agent?.gnn?.verdict
                          )}`}>
                            {verdictLabel(data?.supervisor_agent?.gnn?.verdict)}
                          </span>
                        }
                      />
                    </TwoCol>
                  </SectionBox>

                  <SectionBox title="Firewall">
                    <TwoCol>
                      <L
                        label="score"
                        value={
                          data?.supervisor_agent?.firewall?.score != null ? (
                            <span className={scoreText}>
                              {String(data.supervisor_agent.firewall?.score)}
                            </span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="confidence"
                        value={
                          data?.supervisor_agent?.firewall?.confidence != null ? (
                            <span className={confText}>
                              {String(data.supervisor_agent.firewall?.confidence)}
                            </span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="verdict"
                        value={
                          <span className={`px-2 py-0.5 rounded border ${verdictPillClass(
                            data?.supervisor_agent?.firewall?.verdict
                          )}`}>
                            {verdictLabel(data?.supervisor_agent?.firewall?.verdict)}
                          </span>
                        }
                      />
                    </TwoCol>
                  </SectionBox>

                  <SectionBox title="Email">
                    <TwoCol>
                      <L
                        label="score"
                        value={
                          data?.supervisor_agent?.email?.score != null ? (
                            <span className={scoreText}>
                              {String(data.supervisor_agent.email?.score)}
                            </span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="confidence"
                        value={
                          data?.supervisor_agent?.email?.confidence != null ? (
                            <span className={confText}>
                              {String(data.supervisor_agent.email?.confidence)}
                            </span>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <L
                        label="verdict"
                        value={
                          <span className={`px-2 py-0.5 rounded border ${verdictPillClass(
                            data?.supervisor_agent?.email?.verdict
                          )}`}>
                            {verdictLabel(data?.supervisor_agent?.email?.verdict)}
                          </span>
                        }
                      />
                    </TwoCol>
                  </SectionBox>
                </div>
              </div>
            )}

            {/* NEW: Investigation Agent (Q&A) */}
            {activeTab === "investigationAgent" && (
              <div className="space-y-4">
                {(!data?.investigation || data.investigation.length === 0) && (
                  <div className="text-center text-gray-400">No investigation data available.</div>
                )}
                {data?.investigation?.map((qa, i) => (
                  <div key={i} className="bg-[#111214] border border-white/10 rounded-lg p-4">
                    <div className="text-sky-400 font-medium text-[clamp(13px,1vw,15px)] mb-2">
                      Q: {qa.question}
                    </div>
                    <div className="text-gray-300 text-[clamp(12px,1vw,14px)] leading-relaxed">
                      A: {qa.answer}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- subcomponents ------------------ */
function Timeline({ stages }: { stages: StageView[] }) {
  const active = "bg-sky-500 border-sky-500 text-white";
  const activeLine = "bg-sky-500";
  const inactive = "bg-neutral-700 border-neutral-600 text-gray-300";
  const inactiveLine = "bg-neutral-700";

  return (
    <div className="w-full">
      <div className="relative flex items-center justify-between gap-2">
        {stages.map((s, idx) => {
          const isLast = idx === stages.length - 1;
          return (
            <div key={s.key} className="flex-1 flex items-center">
              <div className="flex flex-col items-center gap-1 min-w-0">
                <div
                  className={`flex items-center justify-center w-[clamp(24px,2.2vw,28px)] h-[clamp(24px,2.2vw,28px)] rounded-full border text-[11px] font-semibold ${
                    s.completed ? active : inactive
                  }`}
                  title={s.label}
                >
                  {s.completed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>
                <div className="text-[clamp(9px,0.9vw,12px)] text-gray-300 text-center truncate max-w-[18ch]">
                  {s.label}
                </div>
                {s.completed && (
                  <div
                    className={`text-[clamp(9px,0.9vw,12px)] mt-0.5 ${
                      s.skipped ? "text-sky-400" : "text-sky-300"
                    }`}
                  >
                    {s.skipped ? "Skipped" : s.resultText || ""}
                  </div>
                )}
              </div>
              {!isLast && (
                <div
                  className={`flex-1 h-[3px] mx-2 rounded ${
                    stages[idx + 1]?.completed || s.completed ? activeLine : inactiveLine
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InfoBox({
  title,
  items
}: {
  title: string;
  items: { label: string; value?: React.ReactNode }[];
}) {
  return (
    <div className="bg-[#111214] border border-white/10 rounded-lg p-4">
      <div className="text-white font-medium mb-3">{title}</div>
      <TwoCol>
        {items.map((it) => (
          <L key={it.label} label={it.label} value={it.value} />
        ))}
      </TwoCol>
    </div>
  );
}

function SectionBox({
  title,
  children
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[#111214] border border-white/10 rounded-lg p-4">
      <div className="flex items-center gap-2 text-white font-medium mb-3">
        <ChevronRight className="w-4 h-4 text-sky-400" />
        {title}
      </div>
      {children}
    </div>
  );
}

function AgentBox({
  title,
  data,
  emptyText
}: {
  title: string;
  data: Record<string, any> | null | undefined;
  emptyText: string;
}) {
  const entries = Object.entries(data || {}).filter(
    ([_, v]) => v !== undefined && v !== null && v !== ""
  );
  return (
    <SectionBox title={title}>
      {entries.length === 0 ? (
        <div className="text-gray-500">{emptyText}</div>
      ) : (
        <TwoCol>
          {entries.map(([k, v]) => (
            <L key={k} label={k.replace(/_/g, " ")} value={String(v)} />
          ))}
        </TwoCol>
      )}
    </SectionBox>
  );
}

function L({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <div className="text-gray-400">{label}:</div>
      <div className="text-gray-200 text-right break-all">{value ?? "—"}</div>
    </div>
  );
}

function TwoCol({
  children,
  className = ""
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-gray-300 text-[clamp(12px,0.95vw,14px)] ${className}`}
    >
      {children}
    </div>
  );
}
