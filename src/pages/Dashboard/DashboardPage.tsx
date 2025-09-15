"use client";

import { useState, useEffect } from "react";
import ThreatVisualizationbeta from "@/components/common/DynamicDashboard";
import { CustomTitleBox } from "@/components/common/CustomTitleBox";
import  { type SeverityRow } from "@/components/common/AlertBySeverity";
import type { AlertSeries } from "@/components/common/AlertVolumeGraph";
import LineAlertSource from "@/components/common/AlertVolumeGraph";
import type { EscalatedRow } from "@/components/common/EscalatedAlertsTable";
import EscalatedAlertsTable from "@/components/common/EscalatedAlertsTable";
import DonutAlertClassification from "@/components/common/DonutAlertClassification";
import SeverityBarChart from "@/components/common/SeverityBarChart";
import {
  fetchDashboardOverview,
  fetchSeverityBreakdown,
  fetchEscalatedAlerts,
  fetchAlertTrends,
  fetchThreatClassification,
  fetchSeverityByThreatType,
  type DashboardOverview,
} from "@/lib/dashboardApi";
import SplitMetricCard from "@/components/common/SplitMetricCard";
import AlertSeverityLine from "@/components/common/AlertSeverityLine";
import MitreKillChain from "@/components/common/MitreCards";

export default function DashboardPage() {
  // State for real dashboard data
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [severityData, setSeverityData] = useState<SeverityRow[]>([]);
  const [escalatedAlerts, setEscalatedAlerts] = useState<{resolved: EscalatedRow[], unresolved: EscalatedRow[]}>({
    resolved: [],
    unresolved: []
  });
  const [alertSeries, setAlertSeries] = useState<AlertSeries[]>([]);
  const [threatClassification, setThreatClassification] = useState<Record<string, number>>({});
  const [severityByThreat, setSeverityByThreat] = useState<Record<string, { high: number; critical: number }>>({});
  const [loading, setLoading] = useState(true);

  // Load dashboard data
  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const [overviewRes, severityRes, escalatedRes, trendsRes, threatClassRes, severityThreatRes] = await Promise.all([
          fetchDashboardOverview(),
          fetchSeverityBreakdown(),
          fetchEscalatedAlerts(),
          fetchAlertTrends(),
          fetchThreatClassification(),
          fetchSeverityByThreatType()
        ]);

        if (overviewRes.ok) setOverview(overviewRes.data);
        if (severityRes.ok) setSeverityData(severityRes.data);
        if (escalatedRes.ok) setEscalatedAlerts(escalatedRes.data);
        if (trendsRes.ok) setAlertSeries(trendsRes.data);
        if (threatClassRes.ok) setThreatClassification(threatClassRes.data);
        if (severityThreatRes.ok) setSeverityByThreat(severityThreatRes.data);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  // Fallback/default data while loading or if API fails
  const defaultSeverityData: SeverityRow[] = [
    { agent: "Triage",               low: 42, medium: 18, high: 9,  critical: 3 },
    { agent: "EDR Agent",            low: 58, medium: 22, high: 12, critical: 5 },
    { agent: "Firewall Agent",       low: 17, medium: 11, high: 6,  critical: 1 },
    { agent: "Email Agent",          low: 23, medium: 8,  high: 4,  critical: 2 },
    { agent: "Investigation Agent",  low: 31, medium: 14, high: 7,  critical: 2 },
  ];

  // Use real data if available, fallback to defaults
  const currentSeverityData = severityData.length > 0 ? severityData : defaultSeverityData;
  const currentAlertSeries = alertSeries; // Use real data only, no fallback to mock data
  const currentEscalated = escalatedAlerts.resolved.length > 0 || escalatedAlerts.unresolved.length > 0 
    ? escalatedAlerts 
    : {
        resolved: [
          { alertId: "ALRT-10231", analystAssigned: "A. Kumar", incidentSource: "SentinelOne", incidentType: "Malware", severity: "High" },
          { alertId: "ALRT-10208", analystAssigned: "R. Singh", incidentSource: "Checkpoint", incidentType: "Exploit", severity: "Critical" },
        ],
        unresolved: [
          { alertId: "ALRT-10302", analystAssigned: "S. Rao", incidentSource: "SentinelOne", incidentType: "Malware", severity: "Critical" },
          { alertId: "ALRT-10299", analystAssigned: "D. Gupta", incidentSource: "Checkpoint", incidentType: "Lateral Movement", severity: "High" },
        ]
      };

  // Use real threat classification data or fallback
  const currentThreatClassification = Object.keys(threatClassification).length > 0 
    ? threatClassification 
    : { malware: 58, ransomware: 27, phishing: 12 };

  // Use real severity by threat data or fallback  
  const currentSeverityByThreat = Object.keys(severityByThreat).length > 0 
    ? severityByThreat 
    : { malware: { high: 42, critical: 19 }, ransomware: { high: 27, critical: 33 } };

  // Show loading state
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-white">Loading dashboard data...</div>
      </div>
    );
  }

// currency + formatter (change 'INR' to 'USD'  if needed)
const CURRENCY = 'USD' as const;
const fmtMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(n);

const costSaved = 125000;
const fteSavedCost = '230';

  
  return (
  <div className="relative z-10 flex flex-col min-h-dvh">
    {/* HERO: Top cards (20%) + ThreatVisualizationbeta (80%) = exactly one viewport */}
    <section
      // If you have a sticky header, use the variant below this one.
      className="grid grid-rows-[2fr_8fr] gap-2 h-dvh min-h-0 overflow-hidden"
    >
      {/* Cards row */}
      {/* <div className="min-h-0 overflow-x-auto overflow-y-hidden">
        <div className="grid grid-cols-7 gap-2 h-full min-h-0 items-stretch min-w-[980px]">
          <div className="col-span-3 h-full flex flex-row gap-2 bg-[#151515CC] rounded-2xl p-1">
            <CustomTitleBox
              title="MTTI"
              value={`${overview?.mtti || 0} min`}
              subtext={`${(overview?.trends?.mttiChange || 0) >= 0 ? '+' : ''}${overview?.trends?.mttiChange || 0}% vs last week`}
              className="flex-1"
            />
            <CustomTitleBox
              title="MTTR"
              value={`${overview?.mttr || 54} min`}
              subtext={`${(overview?.trends?.mttrChange || 0) >= 0 ? '+' : ''}${overview?.trends?.mttrChange || -10}% vs last week`}
              className="flex-1"
            />
            <CustomTitleBox
              title="Alert Volume (24h)"
              value={`${overview?.alertVolume24h || 3428}`}
              subtext={`+${Math.floor((overview?.alertVolume24h || 3428) * 0.1)} new`}
              className="flex-1"
            />
          </div>

          <div className="col-span-1 h-full bg-[#151515CC] rounded-2xl p-1">
            <CustomTitleBox
              title="True Positive %"
              value={`${overview?.truePositiveRate || 72}%`}
              subtext={`${(overview?.trends?.tpChange || 0) >= 0 ? '+' : ''}${overview?.trends?.tpChange || 6}%`}
            />
          </div>

          <div className="col-span-3 flex h-full flex-row gap-2 bg-[#151515CC] rounded-2xl p-1">
            <CustomTitleBox
              title="False Positive %"
              value={`${overview?.falsePositiveRate ?? 0}%`}
              subtext={`${(overview?.trends?.fpChange || 0) >= 0 ? '+' : ''}${overview?.trends?.fpChange || 0}%`}
              className="flex-1"
            />
            <CustomTitleBox
              title="Escalation Rate"
              value={`${overview?.escalationRate || 8}%`}
              subtext={`${(overview?.trends?.escalationChange || 0) >= 0 ? '+' : ''}${overview?.trends?.escalationChange || 1}%`}
              className="flex-1"
            />
            <CustomTitleBox
              title="MTTE"
              value={`${overview?.autoMitigationSuccess || 87}%`}
              subtext={`${(overview?.trends?.autoMitigationChange || 0) >= 0 ? '+' : ''}${overview?.trends?.autoMitigationChange || 3}%`}
              className="flex-1"
            />
          </div>
        </div>
      </div> */}

      <div className="min-h-0 overflow-x-auto overflow-y-hidden">
  <div className="grid grid-cols-6 gap-4 h-full min-h-0 items-stretch min-w-[980px]">
    {/* 1) Split Metric Cards (x3) */}
    {/* <SplitMetricCard
      top={{ title: "MTTI", value: "44 min", subtext: "+3% vs last week" }}
      bottom={{ title: "MTTR", value: "58 min", subtext: "-5% vs last week" }}
      className=""
    />
    <SplitMetricCard
      top={{ title: "Detections (24h)", value: "3,842", subtext: "+412 new" }}
      bottom={{ title: "Escalations", value: "8%", subtext: "+1% change" }}
    />
    <SplitMetricCard
      top={{ title: "Auto-Mitigation", value: "87%", subtext: "+2% vs last week" }}
      bottom={{ title: "Containment Success", value: "92%", subtext: "+1%" }}
    /> */}
       <div className="col-span-3 rounded-2xl border-1  border-[#8E4FB3]/30 bg-[#151515CC]  h-full min-h-0 overflow-hidden">
      <div className="h-full flex flex-col sm:flex-row items-stretch gap-0">
        {/* Card 1 */}
        <div className="flex-1 min-w-0">
          <SplitMetricCard
            top={{ title: "True Positive %", value: "72%", subtext: "+3% vs last week" }}
            bottom={{ title: "False Positive %", value: "58 min", subtext: "-5% vs last week" }}
          />
        </div>

        {/* Short centered divider (vertical on sm+, horizontal on xs) */}
        <div className="hidden sm:flex items-center justify-center px-1">
          <div className="w-px h-12 bg-white/15 rounded-full" />
        </div>
        <div className="sm:hidden my-1 flex items-center justify-center">
          <div className="h-px w-12 bg-white/15 rounded-full" />
        </div>

        {/* Card 2 */}
        <div className="flex-1 min-w-0">
          <SplitMetricCard
            top={{ title: "Escalation Rate", value: "32%", subtext: "-2%" }}
            bottom={{ title: "MTTE", value: "5min", subtext: "-12% vs last week" }}
          />
        </div>

        {/* Divider */}
        <div className="hidden sm:flex items-center justify-center px-1">
          <div className="w-px h-12 bg-white/15 rounded-full" />
        </div>
        <div className="sm:hidden my-1 flex items-center justify-center">
          <div className="h-px w-12 bg-white/15 rounded-full" />
        </div>

        {/* Card 3 */}
        <div className="flex-1 min-w-0">
          <SplitMetricCard
            top={{ title: "Alert Volume", value: "2,200", subtext: "+2% vs last week" }}
            bottom={{ title: "6th Metric", value: "value", subtext: "sub value" }}
          />
        </div>
      </div>
    </div>

    {/* 2) Compact CustomTitleBox (x2) */}
    <CustomTitleBox
      title="MTTI"
      value="15min"
      subtext="+4% vs last week"
    />
    <CustomTitleBox
      title="MTTR"
      value="20min"
      subtext="-2% vs last week"
    />

    {/* Inline Side-by-Side 2-metric card */}
<div className="rounded-2xl bg-[#151515CC] text-slate-200 border-1 border-[#8E4FB3]/30 px-1.5 py-1.5 h-full min-h-0 overflow-hidden">
  <div className="h-full w-full grid grid-cols-[1fr_auto_1fr] items-center justify-items-center">
    {/* Left metric */}
    <div className="flex flex-col items-center justify-center text-center">
      <div className="font-light text-slate-400 font-manrope leading-tight text-[clamp(0.6rem,0.85vw,0.8rem)]">
        Cost Saved
      </div>
      <div className="font-normal text-white tracking-tight font-manrope leading-tight text-[clamp(0.9rem,1.6vw,1.2rem)]">
        {fmtMoney(costSaved)}
      </div>
    </div>

    {/* Center divider (short, centered) */}
    <div className="flex items-center justify-center">
      <div className="w-px h-8 bg-white/15 rounded-full" />
    </div>

    {/* Right metric */}
    <div className="flex flex-col items-center justify-center text-center">
      <div className="font-light text-slate-400 font-manrope leading-tight text-[clamp(0.6rem,0.85vw,0.8rem)]">
        FTE Saved
      </div>
      <div className="font-normal text-white tracking-tight font-manrope leading-tight text-[clamp(0.9rem,1.6vw,1.2rem)]">
        {fteSavedCost}
      </div>
    </div>
  </div>
</div>

  </div>
</div>

      {/* Viz row */}
      <div className="min-h-0 h-full overflow-hidden">
        <div className="h-full min-h-0">
          <ThreatVisualizationbeta />
        </div>
      </div>
    </section>

    {/* BELOW THE FOLD: Tables & charts (moved out of the 2-row grid) */}
    <section className="mt-2">
      <div className="min-h-0">
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 [grid-auto-rows:minmax(8rem,auto)]">
          <div className="lg:col-span-2 rounded-2xl  p-2 border-1 border-neutral-800 bg-gradient-to-t  from-[#0a0a0a] via-[#241629] to-[#8E4FB3]/30">
             <AlertSeverityLine
              data={{
                low:      [18, 22, 20, 19, 14, 21, 23],
                medium:   [12, 14, 13, 15, 16, 14, 15],
                high:     [6,  26,  5,  8,  7,  6,  7 ],
                critical: [2,  1,  3,  2,  2,  19,  2 ],
              }}
            />
          </div>
          <div className="lg:col-span-2 rounded-2xl bg-[#151515CC] bg-gradient-to-tr  hover:from-[#0a0a0a] hover:via-[#241629] hover:to-[#8E4FB3]/10  p-2 border-1 border-neutral-800">
            <EscalatedAlertsTable
              rowsResolved={currentEscalated.resolved}
              rowsUnresolved={currentEscalated.unresolved}
              initialFilter="Unresolved"
              onFilterChange={(f) => console.log("Filter changed to:", f)}
            />
          </div>
{/* 
          <div className="lg:col-span-1 rounded-2xl bg-[#151515CC] p-2">
            <div className="flex h-full flex-col gap-2">
              <div className="flex-1 rounded-xl border border-white/10 bg-white/5">
                <div className="h-full flex flex-col items-center justify-center text-center px-2 py-3">
                  <span className="flex items-center gap-1">
                    <HandCoinsIcon className="text-gray-500" />
                    <div className="text-slate-300 font-manrope font-medium leading-snug text-[clamp(0.75rem,1vw,0.95rem)]">
                      Cost Saved
                    </div>
                  </span>
                  <div className="mt-1 font-manrope text-white font-semibold tracking-tight text-[clamp(1.1rem,2.4vw,1.8rem)]">
                    {fmtMoney(costSaved)}
                  </div>
                </div>
              </div>

              <div className="flex-1 rounded-xl border border-white/10 bg-white/5">
                <div className="h-full flex flex-col items-center justify-center text-center px-2 py-3">
                  <span className="flex items-center gap-1">
                    <Activity className="text-gray-500" />
                    <div className="text-slate-300 font-manrope font-medium leading-snug text-[clamp(0.75rem,1vw,0.95rem)]">
                      FTE Saved
                    </div>
                  </span>
                  <div className="mt-1 font-manrope text-white font-semibold tracking-tight text-[clamp(1.1rem,2.4vw,1.8rem)]">
                    {fteSavedCost}
                  </div>
                </div>
              </div>
            </div>
          </div> */}

          {/* <div className="lg:col-span-3 rounded-2xl border-1 border-neutral-700">
            <ManHoursSaved agents={agentHours} savedHours={totalSaved} />
          </div> */}

          <div className="lg:col-span-4 bg-[#151515CC]">
  <MitreKillChain
    stages={[
      { title: "Reconnaissance",       value: 5  },
      { title: "Resource Dev",         value: 18 },
      { title: "Initial Access",       value: 25 },
      { title: "Execution",            value: 10 },
      { title: "Persistence",          value: 22 },
      { title: "Privilege Escalation", value: 11 },
      { title: "Defense Evasion",      value: 21 },
      { title: "Credential Access",    value: 9  },
      { title: "Discovery",            value: 19 },
      { title: "Lateral Movement",     value: 26 }, // highest → full bar
      { title: "C2",                   value: 16 },
      { title: "Exfiltration",         value: 11 },
      { title: "Impact",               value: 19 },
    ]}
    onStageClick={(title) => console.log("Clicked:", title)}
  />
</div>

          <div className="lg:col-span-2 rounded-2xl border-1 border-neutral-800">
            {/* <LineAlertSource series={currentAlertSeries} /> */}
            <LineAlertSource
  series={[
    {
      source: "SentinelOne",
      data: [0, 12, 4, 3, 2, 5, 6],
    },
    {
      source: "Okta",
      data: [1, 3, 2, 7, 4, 6, 2],
    },
    {
      source: "CrowdStrike",
      data: [2, 4, 1, 0, 3, 5, 7],
    },
  ]}
/>
          </div>
          <div className="lg:col-span-1 rounded-2xl border-1 border-neutral-800">
            <DonutAlertClassification values={currentThreatClassification} />
          </div>
          <div className="lg:col-span-1 rounded-2xl border-1 border-neutral-800">
            <SeverityBarChart data={currentSeverityByThreat} />
          </div>
        </div>
      </div>
    </section>
  </div>
);

}


