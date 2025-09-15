// API client for dashboard data
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001/api';

export interface DashboardOverview {
  totalAlerts: number;
  alertVolume24h: number;
  mtti: number;
  mttr: number;
  truePositiveRate: number;
  falsePositiveRate: number;
  escalationRate: number;
  autoMitigationSuccess: number;
  severityBreakdown: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  trends: {
    mttiChange: number;
    mttrChange: number;
    tpChange: number;
    fpChange: number;
    escalationChange: number;
    autoMitigationChange: number;
  };
}

export interface SeverityRow {
  agent: string;
  low: number;
  medium: number;
  high: number;
  critical: number;
}

export interface EscalatedRow {
  alertId: string;
  analystAssigned: string;
  incidentSource: string;
  incidentType: string;
  severity: "Low" | "Medium" | "High" | "Critical" | string;
}

export interface AlertSeries {
  source: string;
  data: number[];
}

export interface DashboardResponse<T> {
  ok: boolean;
  data: T;
  error?: string;
}

export async function fetchDashboardOverview(): Promise<DashboardResponse<DashboardOverview>> {
  try {
    const response = await fetch(`${API_BASE}/dashboard/overview`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch dashboard overview:', error);
    return {
      ok: false,
      data: {} as DashboardOverview,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function fetchSeverityBreakdown(): Promise<DashboardResponse<SeverityRow[]>> {
  try {
    const response = await fetch(`${API_BASE}/dashboard/severity`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch severity breakdown:', error);
    return {
      ok: false,
      data: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function fetchEscalatedAlerts(): Promise<DashboardResponse<{resolved: EscalatedRow[], unresolved: EscalatedRow[]}>> {
  try {
    const response = await fetch(`${API_BASE}/dashboard/escalated`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch escalated alerts:', error);
    return {
      ok: false,
      data: { resolved: [], unresolved: [] },
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function fetchAlertTrends(): Promise<DashboardResponse<AlertSeries[]>> {
  try {
    const response = await fetch(`${API_BASE}/dashboard/trends`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch alert trends:', error);
    return {
      ok: false,
      data: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function fetchThreatClassification(): Promise<DashboardResponse<Record<string, number>>> {
  try {
    const response = await fetch(`${API_BASE}/dashboard/threat-classification`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch threat classification:', error);
    return {
      ok: false,
      data: {},
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function fetchSeverityByThreatType(): Promise<DashboardResponse<Record<string, { high: number; critical: number }>>> {
  try {
    const response = await fetch(`${API_BASE}/dashboard/severity-by-threat`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch severity by threat type:', error);
    return {
      ok: false,
      data: {},
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
