import { useEffect, useState } from "react";
import { X, Clock, Shield, Brain, FileText, Zap,ArrowUpRight } from "lucide-react";
import type { AlertRow } from "@/pages/Alerts/AlertsPage";
import { fetchAlertDetails } from "@/lib/alertsApi";
import { useNavigate } from "react-router-dom";

/* ----------------------- Helpers ----------------------- */
function toTwoDecimals(val: any): string {
  if (val === undefined || val === null || val === "") return "N/A";
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (!isFinite(n)) return String(val);
  return n.toFixed(2);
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

type TabKey = "overview" | "scores" | "enrichment" | "investigation";

/* ----------------------- Component ----------------------- */
interface AlertDetailModalProps {
  alert: AlertRow | null;
  open: boolean;
  onClose: () => void;
}

export default function AlertDetailModal({
  alert,
  open,
  onClose,
}: AlertDetailModalProps) {
  const [tab, setTab] = useState<TabKey>("overview");
  const [detailData, setDetailData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

   const navigate = useNavigate();

  // Close on Esc
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  // Fetch detailed data when modal opens
  useEffect(() => {
    if (!open || !alert) return;
    
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const response = await fetchAlertDetails(alert.alphaId);
        if (response.ok) {
          // Temporarily add demo investigation data to show the feature
          const enhancedData = {
            ...response.data,
            investigation: response.data.investigation || [
              {
                question: "What is the nature of this security incident?",
                answer: "This appears to be a sophisticated malware attack targeting system files. The executable shows signs of code obfuscation and attempts to modify critical system processes."
              },
              {
                question: "What attack vectors were identified?",
                answer: "The malware likely arrived via email attachment or drive-by download. It exploits a known vulnerability in the Windows registry to gain persistence."
              },
              {
                question: "What is the potential impact of this threat?",
                answer: "High impact - The malware can steal credentials, exfiltrate sensitive data, and provide backdoor access to attackers. It may also attempt to spread laterally across the network."
              },
              {
                question: "What immediate actions should be taken?",
                answer: "1. Immediately isolate the affected system from the network 2. Preserve forensic evidence 3. Check for indicators of lateral movement 4. Update all security signatures 5. Notify the incident response team"
              },
              {
                question: "Are there any related threats in the environment?",
                answer: "Investigation shows 2 other systems with similar IoCs. These systems should be investigated immediately as they may be part of the same attack campaign."
              }
            ]
          };
          setDetailData(enhancedData);
        }
      } catch (error) {
        console.error('Failed to fetch alert details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [open, alert]);

  if (!open || !alert) return null;

  const backendData = alert._backendData;

  return (
       // Backdrop covers the Outlet area because we’ll render this inside a relative container
    <div
      className="absolute inset-0 z-[9999]  flex items-stretch"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      {/* Panel: 3/4 width */}
      <div
        className="relative h-full w-[75%] max-w-[1600px] bg-[#151515] border border-white/10 rounded-xl shadow-2xl ml-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#151515] ">
          <div>
            <h2 className="text-xl font-semibold text-white mb-1 flex items-center gap-2">
                Alert Details: {alert.alphaId}
                <button
                  onClick={() => {
                    onClose();
                    navigate(`/app/alerts/${alert.alphaId}`);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 text-gray-200 border border-white/10 hover:bg-white/10 text-xs"
                  title="Open full alert page"
                >
                  Open full page
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </h2>
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {alert.dateTime}
              </span>
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                alert.severity === 'High' ? 'bg-red-900/50 text-red-300' :
                alert.severity === 'Medium' ? 'bg-yellow-900/50 text-yellow-300' :
                'bg-green-900/50 text-green-300'
              }`}>
                {alert.severity.toUpperCase()}
              </span>
              <span className="capitalize">{alert.incidentSource}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className=" hover:bg-neutral-800 rounded-lg text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-700">
          {[
            { key: "overview", label: "Overview", icon: Shield },
            { key: "scores", label: "AI Scores", icon: Brain },
            { key: "enrichment", label: "Enrichment", icon: Zap },
            { key: "investigation", label: "Investigation", icon: FileText },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key as TabKey)}
              className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === key
                  ? "border-sky-400 text-sky-400"
                  : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400"></div>
            </div>
          ) : (
            <div>
              {tab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-white mb-3">Basic Information</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Title:</span>
                          <span className="text-white">{alert.description}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Source:</span>
                          <span className="text-white">{alert.incidentSource}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Asset Type:</span>
                          <span className="text-white capitalize">{alert.assetType}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Status:</span>
                          <span className="text-white capitalize">{alert.incidentStatus}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Assigned To:</span>
                          <span className="text-white">{alert.assignedTo}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-white mb-3">Threat Details</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Threat Type:</span>
                          <span className="text-white capitalize">{alert.threatType}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Final Verdict:</span>
                          <span className={`font-medium ${
                            alert.finalVerdict === 'tp' ? 'text-red-400' :
                            alert.finalVerdict === 'fp' ? 'text-green-400' :
                            'text-yellow-400'
                          }`}>
                            {alert.finalVerdict.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">AI Confidence:</span>
                          <span className={`font-medium ${getScoreColor(alert.aiConfidence)}`}>
                            {alert.aiConfidence}%
                          </span>
                        </div>
                        {backendData?.full?.threat_name && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Threat Name:</span>
                            <span className="text-white">{backendData.full.threat_name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {backendData?.recommendation && (
                    <div className="mt-6">
                      <h3 className="text-lg font-medium text-white mb-3">Recommendation</h3>
                      <div className="bg-neutral-800 p-4 rounded-lg">
                        <p className="text-gray-300">{backendData.recommendation}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === "scores" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {backendData?.scores?.rule_confidence !== null && backendData?.scores?.rule_confidence !== undefined && (
                      <div className="bg-neutral-800 p-4 rounded-lg">
                        <div className="text-gray-400 text-sm mb-1">Triage Score</div>
                        <div className={`text-xl font-semibold ${getScoreColor(backendData.scores.rule_confidence)}`}>
                          {toTwoDecimals(backendData.scores.rule_confidence)}
                        </div>
                        {backendData.scores.rule_verdict && (
                          <div className="text-gray-300 text-sm mt-1">
                            Verdict: {backendData.scores.rule_verdict}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {backendData?.scores?.supervisor_score !== null && backendData?.scores?.supervisor_score !== undefined && (
                      <div className="bg-neutral-800 p-4 rounded-lg">
                        <div className="text-gray-400 text-sm mb-1">Supervisor Score</div>
                        <div className={`text-xl font-semibold ${getScoreColor(backendData.scores.supervisor_score)}`}>
                          {toTwoDecimals(backendData.scores.supervisor_score)}
                        </div>
                        {backendData.scores.supervisor_verdict && (
                          <div className="text-gray-300 text-sm mt-1">
                            Verdict: {backendData.scores.supervisor_verdict}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {backendData?.scores?.edr_score !== null && backendData?.scores?.edr_score !== undefined && (
                      <div className="bg-neutral-800 p-4 rounded-lg">
                        <div className="text-gray-400 text-sm mb-1">EDR Score</div>
                        <div className={`text-xl font-semibold ${getScoreColor(backendData.scores.edr_score)}`}>
                          {toTwoDecimals(backendData.scores.edr_score)}
                        </div>
                        {backendData.scores.edr_verdict && (
                          <div className="text-gray-300 text-sm mt-1">
                            Verdict: {backendData.scores.edr_verdict}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {backendData?.scores?.gnn_confidence !== null && backendData?.scores?.gnn_confidence !== undefined && (
                      <div className="bg-neutral-800 p-4 rounded-lg">
                        <div className="text-gray-400 text-sm mb-1">GNN Confidence</div>
                        <div className={`text-xl font-semibold ${getScoreColor(backendData.scores.gnn_confidence)}`}>
                          {toTwoDecimals(backendData.scores.gnn_confidence)}
                        </div>
                        {backendData.scores.gnn_verdict && (
                          <div className="text-gray-300 text-sm mt-1">
                            Verdict: {backendData.scores.gnn_verdict}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {backendData?.scores?.investigate_score !== null && backendData?.scores?.investigate_score !== undefined && (
                      <div className="bg-neutral-800 p-4 rounded-lg">
                        <div className="text-gray-400 text-sm mb-1">Investigation Score</div>
                        <div className={`text-xl font-semibold ${getScoreColor(backendData.scores.investigate_score)}`}>
                          {toTwoDecimals(backendData.scores.investigate_score)}
                        </div>
                        {backendData.scores.investigate_verdict && (
                          <div className="text-gray-300 text-sm mt-1">
                            Verdict: {backendData.scores.investigate_verdict}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {backendData?.scores?.summary && (
                    <div>
                      <h3 className="text-lg font-medium text-white mb-3">Summary</h3>
                      <div className="bg-neutral-800 p-4 rounded-lg">
                        <p className="text-gray-300">{backendData.scores.summary}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === "enrichment" && (
                <div className="space-y-6">
                  {backendData?.full && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* File Information */}
                      {(backendData.full.file_name || backendData.full.file_path || backendData.full.sha256) && (
                        <div>
                          <h3 className="text-lg font-medium text-white mb-3">File Information</h3>
                          <div className="space-y-2">
                            {backendData.full.file_name && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">File Name:</span>
                                <span className="text-white">{backendData.full.file_name}</span>
                              </div>
                            )}
                            {backendData.full.file_path && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">File Path:</span>
                                <span className="text-white text-sm break-all">{backendData.full.file_path}</span>
                              </div>
                            )}
                            {backendData.full.file_size && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">File Size:</span>
                                <span className="text-white">{backendData.full.file_size} bytes</span>
                              </div>
                            )}
                            {backendData.full.sha256 && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">SHA256:</span>
                                <span className="text-white text-xs font-mono break-all">{backendData.full.sha256}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Process Information */}
                      {(backendData.full.process_name || backendData.full.process_user) && (
                        <div>
                          <h3 className="text-lg font-medium text-white mb-3">Process Information</h3>
                          <div className="space-y-2">
                            {backendData.full.process_name && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Process Name:</span>
                                <span className="text-white">{backendData.full.process_name}</span>
                              </div>
                            )}
                            {backendData.full.process_user && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Process User:</span>
                                <span className="text-white">{backendData.full.process_user}</span>
                              </div>
                            )}
                            {backendData.full.process_args && (
                              <div>
                                <div className="text-gray-400 mb-1">Process Arguments:</div>
                                <div className="text-white text-sm break-all bg-neutral-800 p-2 rounded">
                                  {backendData.full.process_args}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Network Information */}
                      {(backendData.full.source_ip || backendData.full.dest_ip) && (
                        <div>
                          <h3 className="text-lg font-medium text-white mb-3">Network Information</h3>
                          <div className="space-y-2">
                            {backendData.full.source_ip && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Source IP:</span>
                                <span className="text-white">{backendData.full.source_ip}</span>
                              </div>
                            )}
                            {backendData.full.dest_ip && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Destination IP:</span>
                                <span className="text-white">{backendData.full.dest_ip}</span>
                              </div>
                            )}
                            {backendData.full.source_port && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Source Port:</span>
                                <span className="text-white">{backendData.full.source_port}</span>
                              </div>
                            )}
                            {backendData.full.dest_port && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Destination Port:</span>
                                <span className="text-white">{backendData.full.dest_port}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Device Information */}
                      {(backendData.full.device_hostname || backendData.full.device_os_name) && (
                        <div>
                          <h3 className="text-lg font-medium text-white mb-3">Device Information</h3>
                          <div className="space-y-2">
                            {backendData.full.device_hostname && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Hostname:</span>
                                <span className="text-white">{backendData.full.device_hostname}</span>
                              </div>
                            )}
                            {backendData.full.device_os_name && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">OS:</span>
                                <span className="text-white">{backendData.full.device_os_name}</span>
                              </div>
                            )}
                            {backendData.full.device_domain && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Domain:</span>
                                <span className="text-white">{backendData.full.device_domain}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {tab === "investigation" && (
                <div className="space-y-6">
                  {detailData?.investigation && detailData.investigation.length > 0 ? (
                    <div className="space-y-4">
                      {detailData.investigation.map((qa: any, index: number) => (
                        <div key={index} className="bg-neutral-800 p-4 rounded-lg">
                          <div className="text-sky-400 font-medium mb-2">
                            Q: {qa.question}
                          </div>
                          <div className="text-gray-300">
                            A: {qa.answer}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-400">
                      No investigation data available
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
