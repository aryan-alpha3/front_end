"use client";

import ThreatVisualizationbeta from "@/components/common/DynamicDashboard";
import { CustomTitleBox } from "@/components/common/CustomTitleBox";
import AlertBySeverity, { type SeverityRow } from "@/components/common/AlertBySeverity";
import type { AlertSeries } from "@/components/common/AlertVolumeGraph";
import LineAlertSource from "@/components/common/AlertVolumeGraph";
import type { EscalatedRow } from "@/components/common/EscalatedAlertsTable";
import EscalatedAlertsTable from "@/components/common/EscalatedAlertsTable";
import type { AgentHours } from "@/components/common/ManHoursSaved";
import ManHoursSaved from "@/components/common/ManHoursSaved";
import { Activity, HandCoinsIcon } from "lucide-react";
import DonutAlertClassification from "@/components/common/DonutAlertClassification";
import SeverityBarChart, { type SeverityData } from "@/components/common/SeverityBarChart";

export default function DashboardPage() {

  const severityData: SeverityRow[] = [
    { agent: "Triage",               low: 42, medium: 18, high: 9,  critical: 3 },
    { agent: "EDR Agent",            low: 58, medium: 22, high: 12, critical: 5 },
    { agent: "Firewall Agent",       low: 17, medium: 11, high: 6,  critical: 1 },
    { agent: "Email Agent",          low: 23, medium: 8,  high: 4,  critical: 2 },
    { agent: "Investigation Agent",  low: 31, medium: 14, high: 7,  critical: 2 },
  ];

  const donutValues = { malware: 58, ransomware: 27,phishing:12 };

  const series: AlertSeries[] = [
  { source: "SentinalOne", data: [45, 25, 60, 71, 46, 35, 30] },
  { source: "Checkpoint",  data: [25, 39, 50, 61, 36, 25, 20] },
  { source: "CrowdStrike", data: [0, 30, 0, 0, 0, 0, 32] },
];

// Dummy data
const rowsResolved: EscalatedRow[] = [
  { alertId: "ALRT-10231", analystAssigned: "A. Kumar", incidentSource: "SentinelOne", incidentType: "Malware", severity: "High" },
  { alertId: "ALRT-10208", analystAssigned: "R. Singh",   incidentSource: "Checkpoint",  incidentType: "Exploit", severity: "Critical" },
  { alertId: "ALRT-10194", analystAssigned: "K. Pandey",  incidentSource: "Email",       incidentType: "Phishing", severity: "Medium" },
  { alertId: "ALRT-10177", analystAssigned: "P. Sharma",  incidentSource: "CrowdStrike", incidentType: "Behavioral", severity: "High" },
  { alertId: "ALRT-10159", analystAssigned: "M. Verma",   incidentSource: "SentinelOne", incidentType: "Malware", severity: "Low" },
];

const rowsUnresolved: EscalatedRow[] = [
  { alertId: "ALRT-10302", analystAssigned: "S. Rao",     incidentSource: "SentinelOne", incidentType: "Malware", severity: "Critical" },
  { alertId: "ALRT-10299", analystAssigned: "D. Gupta",   incidentSource: "Checkpoint",  incidentType: "Lateral Movement", severity: "High" },
  { alertId: "ALRT-10295", analystAssigned: "A. Iyer",    incidentSource: "Okta",       incidentType: "Phishing", severity: "Medium" },
  { alertId: "ALRT-10290", analystAssigned: "B. Khan",    incidentSource: "CrowdStrike", incidentType: "Command & Control", severity: "High" },
  { alertId: "ALRT-10285", analystAssigned: "T. Nair",    incidentSource: "SentinelOne", incidentType: "Malware", severity: "Low" },

];

// currency + formatter (change 'INR' to 'USD'  if needed)
const CURRENCY = 'USD' as const;
const fmtMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(n);

const costSaved = 125000;
const fteSavedCost = '230';

const agentHours: AgentHours[] = [
  { agent: "Triage",        hours: 18 },
  { agent: "Supervisor",    hours: 26 },
  { agent: "Investigation", hours: 12 },
];

const totalSaved = 34;

const sevData: SeverityData = {
  malware:    { high: 42, critical: 19 },
  ransomware: { high: 27, critical: 33 },
};
  
  return (
    <div className="h-full relative z-10 flex flex-col min-h-0">
      {/* Top ~20% (cards), Bottom ~80% (viz). Using 2fr/8fr = 20/80 */}
      <div className="grid grid-rows-[2fr_8fr] gap-2 flex-1 min-h-0 h-full">
        {/* Cards row: always a single row of 7 equal-width columns.
            On narrow viewports, allow horizontal scroll to keep cards readable. */}
        <div className="h-full min-h-0 overflow-x-auto overflow-y-hidden">
          <div className="grid grid-cols-7 gap-2 h-full min-h-0 items-stretch min-w-[980px] ">
            <div className="col-span-3 h-full flex flex-row gap-2 bg-[#151515CC] rounded-2xl p-1">
              <CustomTitleBox title="MTTD" value="7 min" subtext="+18% vs last week" className="flex-1" />
            <CustomTitleBox title="MTTR" value="54 min" subtext="-10% vs last week" className="flex-1"/>
            <CustomTitleBox title="True Positive %" value="72%" subtext="+6%" className="flex-1"/>
            </div>
            <div className="col-span-1 h-full bg-[#151515CC] rounded-2xl  p-1">
              <CustomTitleBox  title="Alert Volume (24h)" value="3,428" subtext="+312 new" 
              />
            </div>
            
            <div className="col-span-3 flex h-full flex-row gap-2 bg-[#151515CC] rounded-2xl p-1 ">
               <CustomTitleBox title="False Positive %" value="11%" subtext="-2%" className="flex-1"/>
            <CustomTitleBox title="Escalation Rate" value="8%" subtext="+1%" className="flex-1"/>
            <CustomTitleBox title="Auto-Mitigation Success" value="87%" subtext="+3%" className="flex-1"/>
            </div>
           
          </div>
        </div>

        {/* Viz fills the remaining ~80% under your sticky header+sidebar layout */}
        <div className="min-h-0 h-full">
          <div className="h-full min-h-0">
            {/* As you requested earlier, call without props */}
            <ThreatVisualizationbeta
              // counts={{ tp: 12, fp: 12, esc: 3 }}
              // resultEvents={[{ alert_id: "1", result: "tp" }, { alert_id: "2", result: "fp" }]}
              // vendorEvents={[{ alert_id: "1", source: "SentinelOne" }, { alert_id: "2", source: "CrowdStrike" }]}
            />
          </div>
        </div>
        {/* First scroll area (below viz) */}
          <div className="min-h-0 overflow-y-auto">
            {/* Responsive grid:
                - base: 1 col
                - sm/md: 2 cols
                - lg+: 4 cols with the exact spanning layout you described
             */}
            <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 [grid-auto-rows:minmax(8rem,auto)]">
              {/* Row 1 */}
              <div className="lg:col-span-2 rounded-2xl bg-[#151515CC] p-2">
                <AlertBySeverity data={severityData} />
              </div>
              {/* <div className="lg:col-span-1 rounded-2xl bg-[hsl(0,0%,8%)]/80 p-2">
               <DonutAlertClassification values={donutValues} />
              </div> */}
              <div className="lg:col-span-2 rounded-2xl bg-[#151515CC] p-2">
                 <EscalatedAlertsTable
                  rowsResolved={rowsResolved}
                  rowsUnresolved={rowsUnresolved}
                  initialFilter="Unresolved"
                  onFilterChange={(f) => console.log("Filter changed to:", f)}
                />
              </div>

              {/* Row 2 */}
              <div className="lg:col-span-1 rounded-2xl bg-[#151515CC] p-2">
                
                <div className="flex h-full flex-col gap-2">
    {/* Cost Saved */}
    <div className="flex-1 rounded-xl border border-white/10 bg-white/5">
      <div className="h-full flex flex-col items-center justify-center text-center px-2 py-3">
        <span className="flex items-center gap-1">
          <HandCoinsIcon className="text-gray-500"/>
        <div className="text-slate-300 font-manrope font-medium leading-snug text-[clamp(0.75rem,1vw,0.95rem)]">
          Cost Saved
        </div>
        </span>
        <div className="mt-1 font-manrope text-white  font-semibold tracking-tight text-[clamp(1.1rem,2.4vw,1.8rem)]">
          {fmtMoney(costSaved)}
        </div>
      </div>
    </div>

    {/* FTE Saved (monetary value) */}
    <div className="flex-1 rounded-xl border border-white/10 bg-white/5">
      <div className="h-full flex flex-col items-center justify-center text-center px-2 py-3">
        <span className="flex items-center gap-1">
          <Activity className="text-gray-500"/>
        <div className="text-slate-300 font-manrope font-medium leading-snug text-[clamp(0.75rem,1vw,0.95rem)]">
          FTE Saved
        </div>
        </span>
        <div className="mt-1 font-manrope text-white text-white font-semibold tracking-tight text-[clamp(1.1rem,2.4vw,1.8rem)]">
          {fteSavedCost}
        </div>
      </div>
    </div>
  </div>

              </div>
              <div className="lg:col-span-3 rounded-2xl">
                 <ManHoursSaved agents={agentHours} savedHours={totalSaved} />
              </div>

              {/* Row 3 */}
              <div className="lg:col-span-2 rounded">
                <LineAlertSource series={series} />
              </div>
               <div className="lg:col-span-1 rounded-2xl ">
               <DonutAlertClassification values={donutValues} />
              </div>
              <div className="lg:col-span-1 rounded-2xl ">
                <SeverityBarChart data={sevData} />
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}


