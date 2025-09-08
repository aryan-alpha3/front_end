
// mock/alerts.ts
export interface AlertRow {
  id: string;
  alpha_id: string;
  vendor: string;
  source_vendor: string;
  payload: {
    threatInfo: {
      threatName: string;
      confidence: number;
      classification: string;
      verdict?: string;
    };
    agentRealtimeInfo: {
      agentComputerName: string;
      agentVersion: string;
      agentIpV4: string;
      agentOsType?: string;
    };
    receivedAt: string;
    time: string;
    file?: {
      path?: string;
      size?: number;
      hashes?: {
        sha1?: string;
        sha256?: string;
      };
    };
    process?: {
      name?: string;
      cmd?: string;
    };
  };
  ml_result?: {
    triage?: {
      agent?: string;
      prediction?: {
        predicted_verdict?: string;
        risk_score?: number;
      };
    };
    supervisor?: {
      agent?: string;
      prediction?: {
        predicted_verdict?: string;
        final_score?: number;
      };
    };
    investigator?: {
      agent?: string;
      analysis?: string;
    };
    summarizer?: {
      agent?: string;
      summary?: string;
    };
    pipeline_status?: string;
    processing_time?: number;
    alert_id?: string;
  };
  severity: "Critical" | "High" | "Medium" | "Low";
  status: "Active" | "Investigating" | "Resolved" | "Pending Patch" | "Dismissed";
  title: string;
  source: string;
  analyst: string;
  recommendation: string;
  ingested_at?: string;
}

export const MOCK_ALERTS: AlertRow[] = [
  {
    id: "alert-001",
    alpha_id: "alpha-001",
    vendor: "SentinelOne",
    source_vendor: "SentinelOne",
    payload: {
      threatInfo: {
        threatName: "Suspicious Process Execution",
        confidence: 85,
        classification: "Malware",
        verdict: "suspicious"
      },
      agentRealtimeInfo: {
        agentComputerName: "DESKTOP-ABC123",
        agentVersion: "23.4.1",
        agentIpV4: "192.168.1.100",
        agentOsType: "Windows"
      },
      receivedAt: "2024-01-15T10:30:00Z",
      time: "2024-01-15T10:29:45Z",
      file: {
        path: "C:\\Users\\john\\Downloads\\suspicious.exe",
        size: 1024576,
        hashes: {
          sha1: "356bb3a34e5ef3b3fdb4f1e03e44375befa8a3eb",
          sha256: "9d49eb24851eed0d549b23af2e1912bfb8f3c8fa84c52dd0c41724610abcd123"
        }
      },
      process: {
        name: "suspicious.exe",
        cmd: "C:\\Users\\john\\Downloads\\suspicious.exe --install"
      }
    },
    ml_result: {
      triage: {
        agent: "triage_v1",
        prediction: {
          predicted_verdict: "malicious",
          risk_score: 0.85
        }
      },
      supervisor: {
        agent: "supervisor_v1",
        prediction: {
          predicted_verdict: "true_positive",
          final_score: 0.9
        }
      },
      investigate: {
        agent: "investigate",
        success: true,
        qa_history: [
          {
            question: "What are the scoring analysis results for this alert?",
            answer: "The scoring analysis results indicate a true positive verdict for the Rundll32 Proxy Execution alert, with a confidence level of 90%. Both results share identical details regarding the alert, including the same threat ID and classification as a backdoor. The incident status is active and requires immediate attention for containment and remediation."
          }
        ],
        timestamp: "2024-01-15T10:30:15Z"
      },
      summary: {
        agent: "summary",
        success: true,
        result: {
          executive_summary: "On January 15, 2024, alert alpha-001 was triggered and classified as a true positive with a high confidence score of 90%. The alert involved suspicious process execution which is verified as malicious activity requiring immediate containment.",
          key_points: [
            "High confidence malicious verdict (90%)",
            "Suspicious process execution detected",
            "Backdoor classification confirmed",
            "Immediate containment recommended"
          ],
          threat_assessment: {
            level: "Critical",
            reasoning: "High confidence score and backdoor classification",
            threat_indicators: "Malicious process execution, backdoor behavior",
            benign_indicators: "None detected"
          },
          status_information: {
            verdict: "True Positive",
            confidence: "90%",
            recommended_action: "Immediate containment and investigation"
          }
        },
        timestamp: "2024-01-15T10:30:30Z"
      },
      pipeline_status: "completed",
      processing_time: 2500,
      alert_id: "alpha-001"
    },
    severity: "Critical",
    status: "Active",
    title: "Suspicious Process Execution",
    source: "EDR",
    analyst: "AI System",
    recommendation: "High risk - immediate containment",
    ingested_at: "2024-01-15T10:30:05Z"
  }
];
