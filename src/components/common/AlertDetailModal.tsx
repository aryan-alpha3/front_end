import { useEffect, useMemo, useState } from "react";
import { X, Clock, CheckCircle, XCircle } from "lucide-react";
import type { AlertRow } from "@/mock/alerts";

interface AlertDetailModalProps {
  alert: AlertRow | null;
  isOpen: boolean;
  onClose: () => void;
}

/* ----------------------- Helpers ----------------------- */
function toTwoDecimals(val: any): string {
  if (val === undefined || val === null || val === "") return "N/A";
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (!isFinite(n)) return String(val);
  return n.toFixed(2);
}

function pct(val: any): string {
  if (val === undefined || val === null || val === "") return "N/A";
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (!isFinite(n)) return String(val);
  const p = n <= 1 ? n * 100 : n;
  return `${p.toFixed(2)}%`;
}

function getScoreColor(val: any): string {
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (!isFinite(n)) return "text-gray-300";
  const p = n <= 1 ? n * 100 : n;
  if (p > 80) return "text-red-400";
  if (p > 60) return "text-yellow-400";
  if (p > 40) return "text-blue-400";
  return "text-green-400";
}

function safeParse<T = any>(maybeJson: any): T | null {
  if (!maybeJson) return null;
  if (typeof maybeJson === "object") return maybeJson as T;
  try {
    return JSON.parse(maybeJson) as T;
  } catch {
    return null;
  }
}

type TabKey = "gnn" | "supervisor" | "investigation" | "summary";

/* ----------------------- Component ----------------------- */
export default function AlertDetailModal({
  alert,
  isOpen,
  onClose,
}: AlertDetailModalProps) {
  const [tab, setTab] = useState<TabKey>("gnn");

  // Close on Esc for finishing touches
  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !alert) return null;

  // Parse new-API fields
  const gnnMeta = useMemo(() => safeParse<any>((alert as any).gnn_meta), [alert]);
  const supervisorMeta = useMemo(
    () => safeParse<any>((alert as any).supervisor_meta),
    [alert]
  );
  const qaArray = useMemo(
    () => safeParse<any[]>((alert as any).question_answer) || [],
    [alert]
  );

  const status = (alert as any).summary ? "Completed" : "Pending";
  const rule_confidence = (alert as any).rule_confidence;
  const rule_verdict = (alert as any).rule_verdict;

  /* ----------------------- Renderers ----------------------- */
  const renderGNN = () => {
    if (!gnnMeta) {
      return (
        <div className="bg-white/5 p-[clamp(0.75rem,2cqi,1.25rem)] rounded-xl border border-white/10">
          <div className="text-gray-400 font-roboto [font-size:clamp(0.8rem,1.6cqi,0.95rem)]">
            No GNN data available
          </div>
        </div>
      );
    }

    const success = gnnMeta?.success === true;
    const score = gnnMeta?.score;
    const verdict = gnnMeta?.verdict;
    const confidence = gnnMeta?.confidence;
    const probabilities = gnnMeta?.probabilities || {};

    return (
      <div className="space-y-[clamp(0.75rem,2cqi,1.2rem)]">
        {/* Status */}
        <div className="flex items-center gap-[clamp(0.4rem,1.2cqi,0.6rem)]">
          <div className="text-gray-400 font-roboto [font-size:clamp(0.75rem,1.5cqi,0.9rem)]">
            Status:
          </div>
          <div className="flex items-center gap-[clamp(0.35rem,1.2cqi,0.5rem)]">
            {success ? (
              <CheckCircle className="w-[clamp(14px,1.8cqi,18px)] h-[clamp(14px,1.8cqi,18px)] text-green-400" />
            ) : (
              <XCircle className="w-[clamp(14px,1.8cqi,18px)] h-[clamp(14px,1.8cqi,18px)] text-red-400" />
            )}
            <span className="text-white font-roboto [font-size:clamp(0.8rem,1.6cqi,0.95rem)]">
              {success ? "Success" : "Failed"}
            </span>
          </div>
        </div>

        {/* Score & Verdict */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[clamp(0.6rem,1.8cqi,1rem)]">
          <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
            <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
              Score
            </div>
            <div className={`font-roboto [font-size:clamp(0.9rem,1.8cqi,1rem)] font-medium ${getScoreColor(score)}`}>
              {toTwoDecimals(score)}
            </div>
          </div>
          <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
            <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
              Verdict
            </div>
            <div className="text-white font-roboto capitalize [font-size:clamp(0.9rem,1.8cqi,1rem)]">
              {String(verdict || "N/A")}
            </div>
          </div>
        </div>

        {/* Confidence */}
        <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
          <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
            Confidence
          </div>
          <div className={`font-roboto [font-size:clamp(0.9rem,1.8cqi,1rem)] font-medium ${getScoreColor(confidence)}`}>
            {toTwoDecimals(confidence)}
          </div>
        </div>

        {/* Probabilities */}
        <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
          <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)] mb-[clamp(0.35rem,1cqi,0.5rem)]">
            Probabilities
          </div>
          <div className="text-white font-roboto [font-size:clamp(0.75rem,1.6cqi,0.9rem)] leading-relaxed">
            {Object.keys(probabilities).length === 0
              ? "N/A"
              : Object.entries(probabilities)
                  .map(([k, v]) => `${k}: ${pct(v)}`)
                  .join(" | ")}
          </div>
        </div>
      </div>
    );
  };

  const renderSupervisor = () => {
    const prediction = supervisorMeta?.prediction;
    const agentResults =
      supervisorMeta?.metadata?.agent_results ??
      supervisorMeta?.agent_results ??
      [];

    const statusText = prediction ? "Success" : "Empty";

    return (
      <div className="space-y-[clamp(0.75rem,2cqi,1.2rem)]">
        {/* Status */}
        <div className="flex items-center gap-[clamp(0.4rem,1.2cqi,0.6rem)]">
          <div className="text-gray-400 font-roboto [font-size:clamp(0.75rem,1.5cqi,0.9rem)]">
            Status:
          </div>
          <div className="flex items-center gap-[clamp(0.35rem,1.2cqi,0.5rem)]">
            {prediction ? (
              <CheckCircle className="w-[clamp(14px,1.8cqi,18px)] h-[clamp(14px,1.8cqi,18px)] text-green-400" />
            ) : (
              <XCircle className="w-[clamp(14px,1.8cqi,18px)] h-[clamp(14px,1.8cqi,18px)] text-gray-400" />
            )}
            <span className="text-white font-roboto [font-size:clamp(0.8rem,1.6cqi,0.95rem)]">
              {statusText}
            </span>
          </div>
        </div>

        {/* Prediction & Confidence */}
        {prediction && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[clamp(0.6rem,1.8cqi,1rem)]">
            <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
              <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
                Predicted Verdict
              </div>
              <div className="text-white font-roboto capitalize [font-size:clamp(0.9rem,1.8cqi,1rem)]">
                {String(prediction?.predicted_verdict || "N/A")}
              </div>
            </div>
            <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
              <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
                Confidence
              </div>
              <div
                className={`font-roboto [font-size:clamp(0.9rem,1.8cqi,1rem)] font-medium ${getScoreColor(
                  prediction?.confidence
                )}`}
              >
                {toTwoDecimals(prediction?.confidence)}
              </div>
            </div>
          </div>
        )}

        {/* Supervisor Probabilities */}
        {prediction?.probabilities && (
          <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
            <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)] mb-[clamp(0.35rem,1cqi,0.5rem)]">
              Supervisor Probabilities
            </div>
            <div className="text-white font-roboto [font-size:clamp(0.75rem,1.6cqi,0.9rem)] leading-relaxed">
              {Object.entries(prediction.probabilities)
                .map(([k, v]) => `${k}: ${pct(v)}`)
                .join(" | ")}
            </div>
          </div>
        )}

        {/* Agent Results box (EDR & GNN only) */}
        {Array.isArray(agentResults) && agentResults.length > 0 && (
          <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
            <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)] mb-[clamp(0.35rem,1cqi,0.5rem)]">
              Agent Results
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[clamp(0.5rem,1.6cqi,0.9rem)]">
              {agentResults
                .filter((ar: any) =>
                  ["EDR", "GNN"].includes(String(ar?.agent || "").toUpperCase())
                )
                .map((ar: any, idx: number) => (
                  <div key={idx} className="bg-white/5 p-[clamp(0.55rem,1.6cqi,0.85rem)] rounded-lg border border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-roboto [font-size:clamp(0.8rem,1.6cqi,0.95rem)]">
                        {ar?.agent || "Unknown"}
                      </span>
                      <span
                        className={`font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)] ${getScoreColor(ar?.score)}`}
                      >
                        Score: {toTwoDecimals(ar?.score)}
                      </span>
                    </div>
                    <div className="text-gray-300 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)] mt-[clamp(0.25rem,1cqi,0.5rem)]">
                      Verdict:{" "}
                      <span className="capitalize text-white">
                        {ar?.verdict || "N/A"}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderInvestigation = () => {
    const hasAny =
      (alert as any).investigate_score !== undefined ||
      (alert as any).investigate_verdict !== undefined ||
      (Array.isArray(qaArray) && qaArray.length > 0);

    const score = (alert as any).investigate_score;
    const verdict = (alert as any).investigate_verdict;

    return (
      <div className="space-y-[clamp(0.75rem,2cqi,1.2rem)]">
        {/* Status */}
        <div className="flex items-center gap-[clamp(0.4rem,1.2cqi,0.6rem)]">
          <div className="text-gray-400 font-roboto [font-size:clamp(0.75rem,1.5cqi,0.9rem)]">
            Status:
          </div>
          <div className="flex items-center gap-[clamp(0.35rem,1.2cqi,0.5rem)]">
            {hasAny ? (
              <CheckCircle className="w-[clamp(14px,1.8cqi,18px)] h-[clamp(14px,1.8cqi,18px)] text-green-400" />
            ) : (
              <XCircle className="w-[clamp(14px,1.8cqi,18px)] h-[clamp(14px,1.8cqi,18px)] text-gray-400" />
            )}
            <span className="text-white font-roboto [font-size:clamp(0.8rem,1.6cqi,0.95rem)]">
              {hasAny ? "Success" : "Empty"}
            </span>
          </div>
        </div>

        {/* Score & Verdict */}
        {hasAny && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[clamp(0.6rem,1.8cqi,1rem)]">
            <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
              <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
                Investigation Score
              </div>
              <div className={`font-roboto [font-size:clamp(0.9rem,1.8cqi,1rem)] font-medium ${getScoreColor(score)}`}>
                {toTwoDecimals(score)}
              </div>
            </div>
            <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10">
              <div className="text-gray-400 font-roboto [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
                Investigation Verdict
              </div>
              <div className="text-white font-roboto capitalize [font-size:clamp(0.9rem,1.8cqi,1rem)]">
                {String(verdict || "N/A")}
              </div>
            </div>
          </div>
        )}

        {/* Q&A */}
        {Array.isArray(qaArray) && qaArray.length > 0 && (
          <div className="space-y-[clamp(0.5rem,1.6cqi,0.9rem)]">
            {qaArray.map((qa: any, i: number) => (
              <div
                key={i}
                className="bg-blue-500/10 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-blue-500/20"
              >
                <div className="text-blue-300 font-roboto font-medium [font-size:clamp(0.7rem,1.5cqi,0.9rem)] mb-[clamp(0.35rem,1cqi,0.5rem)]">
                  ❓ {qa?.question || `Question ${i + 1}`}
                </div>
                <div className="text-white font-roboto [font-size:clamp(0.75rem,1.6cqi,0.9rem)] leading-relaxed whitespace-pre-wrap">
                  💡 {qa?.answer || "No answer"}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSummary = () => {
    const summary = (alert as any).summary;
    if (!summary)
      return (
        <div className="text-gray-400 font-roboto [font-size:clamp(0.8rem,1.6cqi,0.95rem)]">
          No summary data available
        </div>
      );
    return (
      <div className="space-y-[clamp(0.5rem,1.6cqi,0.9rem)]">
        <div className="bg-white/5 p-[clamp(0.7rem,2cqi,1.1rem)] rounded-xl border border-white/10 leading-relaxed text-white font-roboto whitespace-pre-wrap [font-size:clamp(0.8rem,1.6cqi,0.95rem)]">
          {summary}
        </div>
      </div>
    );
  };

  /* ----------------------- Layout ----------------------- */
  const tabBtn = (key: TabKey, label: string) => (
    <button
      key={key}
      onClick={() => setTab(key)}
      className={`px-[clamp(0.6rem,1.6cqi,0.9rem)] py-[clamp(0.4rem,1.4cqi,0.7rem)] border-b-2 transition-colors font-roboto
        ${
          tab === key
            ? "border-teal-600 text-white"
            : "border-transparent text-gray-400 hover:text-gray-200 hover:border-white/40"
        }`}
    >
      <span className="[font-size:clamp(0.8rem,1.8cqi,1rem)]">{label}</span>
    </button>
  );

  const renderTabs = () => (
    <div className="flex items-center gap-[clamp(0.5rem,1.6cqi,0.9rem)] border-b border-white/10 bg-white/5 px-[clamp(0.75rem,2cqi,1.25rem)]">
      {tabBtn("gnn", "GNN")}
      {tabBtn("supervisor", "Supervisor Agent")}
      {tabBtn("investigation", "Investigation Agent")}
      {tabBtn("summary", "Summary")}
    </div>
  );

  const renderTabContent = () => (
    <div className="flex-1 overflow-y-auto p-[clamp(0.8rem,2cqi,1.25rem)] space-y-[clamp(0.6rem,1.8cqi,1rem)]">
      {tab === "gnn" && renderGNN()}
      {tab === "supervisor" && renderSupervisor()}
      {tab === "investigation" && renderInvestigation()}
      {tab === "summary" && renderSummary()}
    </div>
  );

  // Backdrop click closes panel if clicked outside drawer
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).dataset?.backdrop === "true") onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex font-roboto"
      data-backdrop="true"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="alert-details-title"
    >
      {/* Non-blurred dim backdrop */}
      <div className="flex-1 bg-black/40" />

      {/* Right Drawer: responsive width, full height */}
      <div className="w-full md:w-[72%] xl:w-1/2 h-screen bg-[#05090d] border-l border-white/10 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-[clamp(0.75rem,2cqi,1.25rem)] py-[clamp(0.6rem,1.8cqi,1rem)] border-b border-white/10">
          <div>
            <h2
              id="alert-details-title"
              className="font-bebas tracking-wide text-white [font-size:clamp(1.2rem,3cqi,1.8rem)]"
            >
              Alert Details
            </h2>
            <p className="text-teal-600 mt-[clamp(0.2rem,1cqi,0.35rem)] [font-size:clamp(0.75rem,1.6cqi,0.95rem)]">
              {(alert as any).alpha_id || (alert as any).alert_id || "Unknown ID"}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close details"
            className="text-gray-400 hover:text-white p-[clamp(0.35rem,1.2cqi,0.6rem)] rounded-lg hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-white/30"
          >
            <X className="w-[clamp(18px,2.1cqi,22px)] h-[clamp(18px,2.1cqi,22px)]" />
          </button>
        </div>

        {/* Top Info */}
        <div className="px-[clamp(0.75rem,2cqi,1.25rem)] py-[clamp(0.6rem,1.8cqi,1rem)] border-b border-white/10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[clamp(0.6rem,1.8cqi,1rem)]">
            {/* Left */}
            <div className="space-y-[clamp(0.35rem,1.2cqi,0.6rem)]">
              <div>
                <label className="text-gray-400 [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">Alert ID</label>
                <div className="text-white mt-[clamp(0.15rem,0.7cqi,0.3rem)] [font-size:clamp(0.85rem,1.7cqi,1rem)]">
                  {(alert as any).alert_id || "Unknown"}
                </div>
              </div>
              <div>
                <label className="text-gray-400 [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">Alpha ID</label>
                <div className="text-white mt-[clamp(0.15rem,0.7cqi,0.3rem)] [font-size:clamp(0.85rem,1.7cqi,1rem)]">
                  {(alert as any).alpha_id || "Unknown"}
                </div>
              </div>
              <div>
                <label className="text-gray-400 [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">Status</label>
                <div className="mt-[clamp(0.15rem,0.7cqi,0.3rem)]">
                  <span className="inline-flex px-[clamp(0.35rem,1.2cqi,0.55rem)] py-[clamp(0.15rem,0.8cqi,0.3rem)] rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30 [font-size:clamp(0.65rem,1.3cqi,0.8rem)]">
                    {status}
                  </span>
                </div>
              </div>
            </div>

            {/* Right */}
            <div className="space-y-[clamp(0.35rem,1.2cqi,0.6rem)]">
              <div>
                <label className="text-gray-400 [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">File Name</label>
                <div className="text-white mt-[clamp(0.15rem,0.7cqi,0.3rem)] [font-size:clamp(0.85rem,1.7cqi,1rem)]">
                  {(alert as any).file_name || "N/A"}
                </div>
              </div>
              <div>
                <label className="text-gray-400 [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">Timestamp</label>
                <div className="text-white mt-[clamp(0.15rem,0.7cqi,0.3rem)] flex items-center gap-[clamp(0.3rem,1cqi,0.5rem)] [font-size:clamp(0.85rem,1.7cqi,1rem)]">
                  <Clock className="w-[clamp(14px,1.8cqi,18px)] h-[clamp(14px,1.8cqi,18px)] text-gray-400" />
                  {(alert as any).ingested_at || new Date().toLocaleString()}
                </div>
              </div>

              {/* Triage */}
              <div className="bg-white/5 p-[clamp(0.6rem,1.8cqi,0.9rem)] rounded-xl border border-white/10">
                <div className="text-gray-400 mb-[clamp(0.3rem,1cqi,0.5rem)] [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
                  Triage
                </div>
                <div className="grid grid-cols-2 gap-[clamp(0.5rem,1.6cqi,0.8rem)]">
                  <div>
                    <div className="text-gray-400 [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
                      Rule Confidence
                    </div>
                    <div
                      className={`text-white [font-size:clamp(0.85rem,1.7cqi,1rem)] ${getScoreColor(
                        rule_confidence
                      )}`}
                    >
                      {toTwoDecimals(rule_confidence)}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-400 [font-size:clamp(0.7rem,1.4cqi,0.85rem)]">
                      Rule Verdict
                    </div>
                    <div className="text-white capitalize [font-size:clamp(0.85rem,1.7cqi,1rem)]">
                      {String(rule_verdict || "N/A")}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs header */}
        {renderTabs()}

        {/* Tab content */}
        {renderTabContent()}
      </div>
    </div>
  );
}