import type { BackendAlert } from './alertsApi';

// Transform backend alert data to frontend AlertRow format
export function transformBackendAlert(backendAlert: BackendAlert): any {
  // Map backend severity to frontend severity
  const severityMap: Record<string, "low" | "medium" | "high"> = {
    'Low': 'low',
    'Medium': 'medium',
    'High': 'high',
    'Critical': 'high' // Map Critical to high since frontend only has low/medium/high
  };

  // Determine incident type based on final verdict
  // If final_verdict is 'tp' or 'fp' -> non escalated
  // If final_verdict is 'escalate' or null/empty -> escalated
  let isEscalated = true; // default to escalated
  
  if (backendAlert.final_verdict) {
    const verdict = backendAlert.final_verdict.toLowerCase();
    if (verdict.includes('true positive') || verdict.includes('false positive') || 
        verdict === 'tp' || verdict === 'fp') {
      isEscalated = false; // non escalated for tp/fp
    } else if (verdict === 'escalate') {
      isEscalated = true; // escalated
    }
  } else if (backendAlert.scores?.final_verdict) {
    const verdict = backendAlert.scores.final_verdict.toLowerCase();
    if (verdict.includes('true positive') || verdict.includes('false positive') || 
        verdict === 'tp' || verdict === 'fp') {
      isEscalated = false; // non escalated for tp/fp
    } else if (verdict === 'escalate') {
      isEscalated = true; // escalated
    }
  }
  // If no final verdict available, keep default escalated=true
  
  // Map source to incident source
  const sourceMap: Record<string, "EDR" | "EMAIL" | "Identity"> = {
    'SentinelOne': 'EDR',
    'CrowdStrike': 'EDR',
    'Checkpoint': 'EDR',
    'PaloAlto': 'EDR',
    'Fortinet': 'EDR',
    'Proofpoint': 'EMAIL',
    'Azure': 'Identity',
    'Okta': 'Identity',
    'Email': 'EMAIL',
    'email': 'EMAIL',
    'edr': 'EDR',
    'identity': 'Identity'
  };

  // Determine threat type from backend data
  let threatType: "phishing" | "malware" = "malware"; // default
  if (backendAlert.full?.threat_name?.toLowerCase().includes('phish') ||
      backendAlert.full?.email_from ||
      backendAlert.full?.email_subject ||
      backendAlert.title?.toLowerCase().includes('phish')) {
    threatType = "phishing";
  }

  // Map verdict
  const verdictMap: Record<string, "tp" | "fp" | "escalate"> = {
    'true_positive': 'tp',
    'true positive': 'tp',
    'false_positive': 'fp',
    'false positive': 'fp',
    'escalate': 'escalate',
    'tp': 'tp',
    'fp': 'fp'
  };

    // Determine final verdict - prioritize actual final_verdict from database
  let finalVerdict: "tp" | "fp" | "escalate" = "escalate"; // default
  if (backendAlert.final_verdict) {
    // Use the actual final_verdict from the database
    finalVerdict = verdictMap[backendAlert.final_verdict.toLowerCase()] || "escalate";
  } else if (backendAlert.scores?.final_verdict) {
    // Fallback to scores.final_verdict
    finalVerdict = verdictMap[backendAlert.scores.final_verdict.toLowerCase()] || "escalate";
  } else if (backendAlert.scores?.investigate_verdict) {
    // Then investigate verdict (highest priority)
    finalVerdict = verdictMap[backendAlert.scores.investigate_verdict] || "escalate";
  } else if (backendAlert.scores?.supervisor_verdict) {
    // Then supervisor verdict
    finalVerdict = verdictMap[backendAlert.scores.supervisor_verdict] || "escalate";
  } else if (backendAlert.scores?.rule_verdict) {
    // Finally rule verdict
    finalVerdict = verdictMap[backendAlert.scores.rule_verdict] || "escalate";
  }

  // Map status based on final verdict and backend status
  const statusMap: Record<string, "resolved" | "in progress" | "unresolved"> = {
    'resolved': 'resolved',
    'closed': 'resolved',
    'complete': 'resolved',
    'active': 'in progress',
    'open': 'in progress',
    'pending': 'in progress',
    'investigating': 'in progress'
  };

  // Determine incident status based on final verdict first, then backend status
  let incidentStatus: "resolved" | "in progress" | "unresolved" = "in progress"; // default
  
  // If final verdict is "escalate", set status to "unresolved"
  if (finalVerdict === "escalate") {
    incidentStatus = "unresolved";
  }
  // If final verdict is tp/fp, set status to "resolved"
  else if (finalVerdict === "tp" || finalVerdict === "fp") {
    incidentStatus = "resolved";
  }
  // Otherwise use backend status with mapping
  else {
    incidentStatus = statusMap[backendAlert.status?.toLowerCase()] || "in progress";
  }

  // Determine asset type
  let assetType: "user" | "machine" = "machine"; // default
  if (backendAlert.full?.device_type === 'user' ||
      backendAlert.full?.actor_user ||
      backendAlert.full?.email_from ||
      threatType === "phishing") {
    assetType = "user";
  }

  // Create description from available data
  let description = backendAlert.title || "Unknown Alert";
  if (backendAlert.recommendation && backendAlert.recommendation !== "Processing...") {
    description = backendAlert.recommendation;
  } else if (backendAlert.full?.threat_name) {
    description = backendAlert.full.threat_name;
  }

  // Calculate AI confidence with priority: investigation_score > supervisor_score > triage_score
  let aiConfidence = 50; // default
  
  // Check investigation_score first (highest priority)
  if (backendAlert.investigation_score !== null && backendAlert.investigation_score !== undefined) {
    aiConfidence = Math.round(backendAlert.investigation_score); // Use as-is (already percentage)
  }
  // Then supervisor_score
  else if (backendAlert.supervisor_score !== null && backendAlert.supervisor_score !== undefined) {
    aiConfidence = Math.round(backendAlert.supervisor_score); // Use as-is (already percentage)
  }
  // Finally triage_score
  else if (backendAlert.triage_score !== null && backendAlert.triage_score !== undefined) {
    aiConfidence = Math.round(backendAlert.triage_score); // Use as-is (already percentage)
  }
  // Fallback to backend ai_confidence if available (but convert from backend's percentage*100 format)
  else if (backendAlert.ai_confidence !== null && backendAlert.ai_confidence !== undefined) {
    aiConfidence = Math.round(backendAlert.ai_confidence / 100); // Convert 9000 -> 90
  }
  // Final fallback to confidence_level from full data
  else if (backendAlert.full?.confidence_level) {
    aiConfidence = backendAlert.full.confidence_level;
  }

  // Format date/time
  let dateTime = new Date().toISOString().replace('T', ' ').slice(0, 19);
  if (backendAlert.full?.event_time) {
    dateTime = new Date(backendAlert.full.event_time).toISOString().replace('T', ' ').slice(0, 19);
  } else if (backendAlert.full?.ingested_at) {
    dateTime = new Date(backendAlert.full.ingested_at).toISOString().replace('T', ' ').slice(0, 19);
  }

  return {
    alphaId: backendAlert.alpha_id || backendAlert.id,
    dateTime,
    severity: severityMap[backendAlert.severity] || "medium",
    incidentType: (isEscalated ? "escalated" : "non escalated") as "escalated" | "non escalated",
    threatType,
    incidentSource: sourceMap[backendAlert.source] || "EDR",
    assetType,
    description,
    aiConfidence,
    finalVerdict,
    incidentStatus,
    assignedTo: backendAlert.analyst || "AI-SecOps-01",
    
    // Store original backend data for detail modal
    _backendData: backendAlert
  };
}
