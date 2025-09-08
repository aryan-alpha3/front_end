import AzureIcon from "./images/Azureicon.png";
import SentinelOneIcon from "./images/SentinelOneicon.png";
import AwsIcon from "./images/Awsicon.png";
import CheckpointIcon from "./images/Checkpointicon.png";
import CrowdStrikeIcon from "./images/CrowdStrikeicon.png";
import FortinetIcon from "./images/Fortineticon.png";
import GcpIcon from "./images/Gcpicon.png";
import OktaIcon from "./images/Oktaicon.png";
import PaloAltoIcon from "./images/PaloAltoicon.png";
import ProofpointIcon from "./images/Proofpointicon.png";

import { AlertTriangle } from "lucide-react"; // fallback if no match

// map regex keywords to logos
const incidentSourceIcons: Record<string, string> = {
  azure: AzureIcon,
  sentinelone: SentinelOneIcon,
  aws: AwsIcon,
  checkpoint: CheckpointIcon,
  crowdstrike: CrowdStrikeIcon,
  fortinet: FortinetIcon,
  gcp: GcpIcon,
  okta: OktaIcon,
  paloalto: PaloAltoIcon,
  proofpoint: ProofpointIcon,
};

// function to get the right image or fallback
export function getIncidentSourceIcon(source: string): string | React.ComponentType<{ className?: string }> {
  const key = Object.keys(incidentSourceIcons).find((k) =>
    new RegExp(k, "i").test(source)
  );
  if (key) return incidentSourceIcons[key];
  return AlertTriangle; // fallback component 
}