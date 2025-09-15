// API client for alerts
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000/api';

export interface BackendAlert {
  // Curated fields (existing)
  id: string;
  alpha_id: string;
  source: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  status: string;
  analyst: string;
  recommendation: string;
  triage_score: number | null;
  supervisor_score: number | null;
  investigation_score: number | null; // Added investigation_score field
  ai_confidence: number | null; // Added ai_confidence field
  final_verdict?: string; // Added final_verdict field
  
  // Complete data from backend
  full: {
    // Core identity
    alpha_id: string;
    alert_id?: string;
    threat_id?: string;
    canonical_id?: string;
    
    // Source/Vendor
    source_vendor?: string;
    source_product?: string;
    
    // Time fields
    event_time?: string;
    identified_at?: string;
    ingested_at?: string;
    
    // Process/Actor
    process_name?: string;
    process_args?: string;
    process_user?: string;
    process_user_domain?: string;
    actor_user?: string;
    is_fileless?: boolean;
    
    // File
    file_name?: string;
    file_path?: string;
    file_size?: number;
    file_extension?: string;
    file_extension_type?: string;
    file_uid?: string;
    sha1?: string;
    sha256?: string;
    md5?: string;
    file_depth?: number;
    file_entropy?: number;
    
    // File verification/reputation
    file_verification_type?: string;
    file_signature_certificate_status?: string;
    file_signature_certificate_issuer?: string;
    file_reputation_score?: number;
    
    // Network
    source_ip?: string;
    dest_ip?: string;
    source_port?: number;
    dest_port?: number;
    
    // Device
    device_hostname?: string;
    device_domain?: string;
    device_uuid?: string;
    device_os_type?: string;
    device_os_name?: string;
    device_os_build?: string;
    device_type?: string;
    device_ipv4_addresses?: string[];
    
    // Threat/Detection
    severity_id?: number;
    severity_name?: string;
    confidence_level?: number;
    classification?: string;
    threat_name?: string;
    detection_type?: string;
    analyst_verdict?: string;
    indicators?: any[];
    
    // Email
    email_from?: string;
    email_to?: string;
    email_subject?: string;
    
    // URLs
    url?: string;
    
    // Status
    incident_status?: string;
    mitigation_status?: string;
    
    // Remediation details
    remediation_uid?: string;
    remediation_desc?: string;
    remediation_result?: string;
    remediation_start_time?: string;
    remediation_end_time?: string;
    
    // Malware information
    malware_names?: string[];
    malware_classification_ids?: number[];
    
    // Enrichment data
    enrichments_data_name?: string[];
    enrichments_data_type?: string[];
    enrichments_data_classification?: string[];
    
    // VirusTotal enrichment fields
    enrichments_data_positives?: number;
    enrichments_data_total?: number;
    enrichments_data_malicious?: number;
    enrichments_data_suspicious?: number;
    enrichments_data_stats_malicious?: number;
    enrichments_data_stats_suspicious?: number;
    enrichments_data_stats_undetected?: number;
    enrichments_data_stats_harmless?: number;
    enrichments_data_stats_unsupported?: number;
    enrichments_data_stats_timeout?: number;
    enrichments_data_stats_confirmed_timeout?: number;
    enrichments_data_stats_failure?: number;
    enrichments_data_scan_time?: string;
    
    // Metadata fields
    metadata_product_feature_name?: string;
  };
  
  scores: {
    rule_confidence?: number;
    rule_verdict?: string;
    rule_meta?: string;
    supervisor_score?: number;
    supervisor_verdict?: string;
    supervisor_meta?: string;
    edr_score?: number;
    edr_verdict?: string;
    edr_meta?: string;
    gnn_confidence?: number;
    gnn_verdict?: string;
    gnn_meta?: string;
    investigate_score?: number;
    investigate_verdict?: string;
    question_answer?: string;
    summary?: string;
    final_verdict?: string; // Added final_verdict field
    ts?: string;
  };
}

export interface AlertsResponse {
  ok: boolean;
  data: BackendAlert[];
  error?: string;
}

export async function fetchAlerts(limit?: number): Promise<AlertsResponse> {
  try {
    const url = new URL(`${API_BASE}/alerts`);
    if (limit) {
      url.searchParams.set('limit', limit.toString());
    }
    
    const response = await fetch(url.toString());
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch alerts:', error);
    return {
      ok: false,
      data: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function fetchAlertDetails(id: string) {
  try {
    const response = await fetch(`${API_BASE}/alerts/${id}`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch alert details:', error);
    return {
      ok: false,
      data: null,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
