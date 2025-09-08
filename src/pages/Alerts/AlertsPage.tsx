import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Search, Eye, Trash2, Loader2 } from "lucide-react";
import { CustomButton } from "@/components/common/CustomButton";
import AlertDetailModal from "@/components/common/AlertDetailModal";
import type { AlertRow } from "@/mock/alerts";

const ENDPOINT = "http://localhost:3001/api/edr/alertslist?limit=10";

type ApiResponse<T> = {
  ok: boolean;
  data: T;
};

function computeDisplayStatus(r: any) {
  // Completed once the summary gets generated, else Pending
  return r?.summary ? "Completed" : "Pending";
}

const getKey = (r: any) => r?.alpha_id || r?.alert_id;

const dedupeByAlpha = (rows: any[]): any[] => {
  const map = new Map<string, any>();
  for (const r of rows) {
    const key = getKey(r);
    if (!key) continue;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, r);
    } else {
      // Prefer the one with summary; tie-break by ingested_at timestamp
      const sNew = r?.summary ? 1 : 0;
      const sOld = existing?.summary ? 1 : 0;
      if (sNew > sOld) {
        map.set(key, r);
      } else if (sNew === sOld) {
        const rt = Date.parse(r?.ingested_at || 0);
        const ct = Date.parse(existing?.ingested_at || 0);
        if (rt > ct) map.set(key, r);
      }
    }
  }
  return Array.from(map.values());
};

export default function AlertsPage() {
  const [q, setQ] = useState("");
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [selectedAlert, setSelectedAlert] = useState<AlertRow | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // background auto-refresh
  const [isAutoRefreshOn, setIsAutoRefreshOn] = useState(true);
  const [autoRefreshMs, setAutoRefreshMs] = useState(5000);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const [ingestStatusMessage, setIngestStatusMessage] = useState("");
  const [isIngesting, setIsIngesting] = useState(false);

  // keep a ref to abort overlapping fetches
  const currentControllerRef = useRef<AbortController | null>(null);

  const fetchAlerts = useCallback(
    async (opts?: { signal?: AbortSignal; background?: boolean }) => {
      const background = !!opts?.background;
      const signal = opts?.signal;

      try {
        if (!background) setLoading(true);
        setError(null);

        const url = `${ENDPOINT}?_ts=${Date.now()}`;
        const response = await fetch(url, {
          signal,
          // Bypass any HTTP caches and intermediate proxies
          cache: "no-store",
          headers: { Accept: "application/json", "Pragma": "no-cache", "Cache-Control": "no-store" },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);

        const result: ApiResponse<any> = await response.json();

        // API may return a single object or an array at data
        let rows: any[] = [];
        if (result?.ok) {
          if (Array.isArray(result.data)) {
            rows = result.data;
          } else if (result?.data && typeof result.data === "object") {
            rows = [result.data];
          }
        }

        const deduped = dedupeByAlpha(rows);
        setAlerts(deduped as AlertRow[]);
        setLastUpdated(new Date().toLocaleString());
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setError(`Failed to fetch alerts: ${err.message}`);
          setAlerts([]);
        }
      } finally {
        if (!background) setLoading(false);
      }
    },
    []
  );

  // initial load & manual refresh
  useEffect(() => {
    const controller = new AbortController();
    fetchAlerts({ signal: controller.signal, background: false });
    return () => controller.abort();
  }, [fetchAlerts, reloadToken]);

  // AUTO-POLLING
  useEffect(() => {
    if (!isAutoRefreshOn) return;

    let timer: number | undefined;
    let stopped = false;

    const tick = async () => {
      if (currentControllerRef.current) {
        currentControllerRef.current.abort();
      }
      const controller = new AbortController();
      currentControllerRef.current = controller;

      await fetchAlerts({ signal: controller.signal, background: true });

      if (!stopped) {
        timer = window.setTimeout(tick, autoRefreshMs);
      }
    };

    const visibilityHandler = () => {
      if (document.visibilityState === "visible") {
        tick();
      } else {
        stopped = true;
        if (currentControllerRef.current) currentControllerRef.current.abort();
        if (timer) window.clearTimeout(timer);
      }
    };

    if (document.visibilityState === "visible") tick();
    document.addEventListener("visibilitychange", visibilityHandler);

    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", visibilityHandler);
      if (currentControllerRef.current) currentControllerRef.current.abort();
      if (timer) window.clearTimeout(timer);
    };
  }, [isAutoRefreshOn, autoRefreshMs, fetchAlerts]);

  const filtered: AlertRow[] = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return alerts;
    return alerts.filter((a: any) =>
      [
        a.alert_id,
        a.alpha_id,
        computeDisplayStatus(a),
        a.file_name,
        a.ingested_at,
        a.severity && String(a.severity).trim() ? a.severity : "N/A",
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle))
    );
  }, [q, alerts]);

  const handleView = (alert: AlertRow) => {
    setSelectedAlert(alert);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedAlert(null);
  };

  const handleDelete = (id: string) => {
    console.log("delete", id);
  };

  // (Optional) test-creation actions kept as-is; adjust/remove if your backend changes
  const createSingleTestAlert = async () => {
    try {
      setIsIngesting(true);
      setIngestStatusMessage("Creating single test alert...");
      const response = await fetch("http://localhost:3000/api/ingestion/test-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      if (response.ok && data.ok) {
        setIngestStatusMessage(`Test alert created with ID: ${data.alpha_id}`);
      } else {
        setIngestStatusMessage(`Failed to create test alert: ${data.error || response.statusText}`);
      }
    } catch (error: any) {
      setIngestStatusMessage(`Error creating test alert: ${error.message}`);
    } finally {
      setIsIngesting(false);
    }
  };

  const createMultipleTestAlerts = async () => {
    try {
      setIsIngesting(true);
      setIngestStatusMessage("Creating 5 test alerts...");
      const response = await fetch("http://localhost:3000/api/ingestion/test-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 5 }),
      });
      const data = await response.json();
      if (response.ok && data.ok) {
        setIngestStatusMessage(`Successfully created ${data.created || 0} test alerts`);
      } else {
        setIngestStatusMessage(`Failed to create test alerts: ${data.error || response.statusText}`);
      }
    } catch (error: any) {
      setIngestStatusMessage(`Error creating test alerts: ${error.message}`);
    } finally {
      setIsIngesting(false);
    }
  };

  const saveInvestigationResponse = async () => {
    try {
      setIsIngesting(true);
      setIngestStatusMessage("Saving investigation response...");
      const investigationData = {
        alert_id: "2287008238580863601",
        qa_history: [
          {
            question: "What are the scoring analysis results for this alert?",
            answer:
              "The scoring analysis results indicate a true positive verdict for the Rundll32 Proxy Execution alert, with a confidence level of 90%. Both results share identical details regarding the alert, including the same threat ID and classification as a backdoor. The incident status is active and requires immediate attention for containment and remediation.",
          },
        ],
      };
      const response = await fetch("http://localhost:3000/api/ingestion/save-investigation-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(investigationData),
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        setIngestStatusMessage(`Investigation response saved successfully for alert: ${investigationData.alert_id}`);
      } else {
        setIngestStatusMessage(`Failed to save investigation response: ${result.error || response.statusText}`);
      }
    } catch (error: any) {
      setIngestStatusMessage(`Error saving investigation response: ${error.message}`);
    } finally {
      setIsIngesting(false);
    }
  };

  const saveSummaryResponse = async () => {
    try {
      setIsIngesting(true);
      setIngestStatusMessage("Saving summary response...");
      const summaryData = {
        success: true,
        alert_id: "3129152689000001234",
        summary: {
          executive_summary:
            "On August 10, 2025, alert 3129152689000001234 was triggered but classified as a false positive with a low confidence score of 12. The alert involved the OneDrive Setup executable, which is verified by a valid Microsoft certificate, indicating benign installer activity.",
          key_points: [
            "Alert triggered for OneDrive Setup executable",
            "Low confidence score of 12% indicates false positive",
            "Valid Microsoft certificate confirms legitimate software",
            "No malicious indicators detected in the analysis",
          ],
          threat_assessment: {
            level: "Low",
            reasoning: "Valid Microsoft certificate and low confidence score",
            threat_indicators: "None detected",
            benign_indicators: "Microsoft certificate, legitimate installer",
          },
          status_information: {
            verdict: "False Positive",
            confidence: "88%",
            recommended_action: "Dismiss alert",
          },
        },
        metadata: {
          generation_time_ms: 1250,
          analyst_notes: "Automated analysis confirmed benign activity",
        },
      };

      const response = await fetch("http://localhost:3000/api/ingestion/save-summary-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(summaryData),
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        setIngestStatusMessage(`Summary response saved successfully for alert: ${summaryData.alert_id}`);
      } else {
        setIngestStatusMessage(`Failed to save summary response: ${result.error || response.statusText}`);
      }
    } catch (error: any) {
      setIngestStatusMessage(`Error saving summary response: ${error.message}`);
    } finally {
      setIsIngesting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="sticky z-10 bg-transparent pt-1 pb-2">
        <div className="w-full py-2 flex items-center gap-6 backdrop-blur-md">
          <h3 className="text-3xl font-roboto font-semibold text-white whitespace-nowrap">
            Smart Alert Management
          </h3>

          {/* Search */}
          <div className="flex items-center gap-2 flex-1 max-w-xl ml-2">
            <div className="relative w-full">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search alerts…"
                className="w-full pl-9 pr-3 h-9 text-sm rounded-md bg-white/5 text-gray-200 placeholder:text-gray-400 border border-white/10 focus:outline-none focus:ring-2 focus:ring-white/20"
              />
            </div>
          </div>

          {/* Live indicator & controls */}
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  isAutoRefreshOn ? "bg-green-400 animate-pulse" : "bg-gray-500"
                }`}
                title={isAutoRefreshOn ? "Auto-refresh ON" : "Auto-refresh OFF"}
              />
              <button
                onClick={() => setIsAutoRefreshOn((v) => v!)}
                className="px-2 py-1 rounded-md border border-white/10 text-gray-200 hover:bg-white/10"
                title="Toggle auto-refresh"
              >
                {isAutoRefreshOn ? "Auto: On" : "Auto: Off"}
              </button>
              <select
                value={autoRefreshMs}
                onChange={(e) => setAutoRefreshMs(Number(e.target.value))}
                className="bg-white/5 border border-white/10 rounded-md px-2 py-1 text-gray-200"
                title="Auto-refresh interval"
              >
                <option value={3000}>3s</option>
                <option value={5000}>5s</option>
                <option value={10000}>10s</option>
                <option value={30000}>30s</option>
              </select>
            </div>

            <div className="text-gray-400 hidden sm:block">Last updated: {lastUpdated || "—"}</div>

            <CustomButton
              title="Refresh"
              onClick={() => setReloadToken((v) => v + 1)}
              className="px-3 py-1 rounded-xl text-white border font-roboto text-sm border-white/10 bg-white/5 hover:bg-white/10 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Ingestion controls (optional) */}
      <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
        <h2 className="text-xl font-semibold text-white mb-4">Test Alert Ingestion & ML Pipeline</h2>
        <div className="flex flex-wrap gap-3 mb-4">
          <button
            onClick={createSingleTestAlert}
            disabled={isIngesting}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            {isIngesting ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : null}
            Create Single Alert
          </button>
          <button
            onClick={createMultipleTestAlerts}
            disabled={isIngesting}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            {isIngesting ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : null}
            Create 5 Alerts
          </button>
          <button
            onClick={saveInvestigationResponse}
            disabled={isIngesting}
            className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            {isIngesting ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : null}
            Save Investigation
          </button>
          <button
            onClick={saveSummaryResponse}
            disabled={isIngesting}
            className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            {isIngesting ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : null}
            Save Summary
          </button>
        </div>

        {ingestStatusMessage && (
          <div
            className={`p-3 rounded-md text-sm ${
              ingestStatusMessage.includes("Error") || ingestStatusMessage.includes("Failed")
                ? "bg-red-100 text-red-800 border border-red-300"
                : "bg-green-100 text-green-800 border border-green-300"
            }`}
            role="alert"
          >
            {ingestStatusMessage}
          </div>
        )}
      </div>

      {/* Main Table */}
      <div className="rounded-xl border border-white/10 bg-white/5 min-h-screen overflow-auto no-scrollbar">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-white" />
            <span className="ml-2 text-white">Loading alerts...</span>
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-400">
            <p>{error}</p>
            <button
              onClick={() => setReloadToken((v) => v + 1)}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10">
              <thead className="bg-white/10">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Alert ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Alpha ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">File Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Severity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-transparent divide-y divide-white/10">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                      {alerts.length === 0
                        ? "No alerts found."
                        : "No alerts match your search."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((alert: any) => {
                    const alertId = alert.alert_id || alert.alpha_id || "Unknown";
                    const alphaId = alert.alpha_id || alert.alert_id || "Unknown";
                    const status = computeDisplayStatus(alert);
                    const fileName = alert.file_name || "N/A";
                    const ts = alert.ingested_at || "N/A";
                    const severity = alert.severity && String(alert.severity).trim() ? alert.severity : "N/A";

                    return (
                      <tr key={`${alertId}-${alphaId}`} className="hover:bg-white/5">
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-white">{alertId}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-white">{alphaId}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-white">{status}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-white">{fileName}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-300">{ts}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-white">{severity}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleView(alert)}
                              className="text-indigo-400 hover:text-indigo-300 p-1 rounded hover:bg-white/10"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(alertId)}
                              className="text-red-400 hover:text-red-300 p-1 rounded hover:bg-white/10"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {selectedAlert && (
        <AlertDetailModal alert={selectedAlert} isOpen={isModalOpen} onClose={handleCloseModal} />
      )}
    </div>
  );
}