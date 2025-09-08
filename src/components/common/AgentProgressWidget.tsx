
import React, { useEffect, useState } from 'react';

type Agent = {
  agent: string;
  status: 'completed' | 'failed' | 'running';
  score?: number;
  classification?: string;
  verdict?: string;
  confidence?: number;
  qa_count?: number;
  threat_level?: string;
  timestamp?: string;
};

type AlertProgress = {
  alert_id: string;
  pipeline_status: string;
  agents: Agent[];
  last_updated: string;
  total_agents: number;
};

type ApiResponse = {
  ok: boolean;
  data: AlertProgress[];
};

const AgentProgressWidget: React.FC = () => {
  const [alertProgress, setAlertProgress] = useState<AlertProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const POLL_MS = 2000; // Poll every 2 seconds for real-time updates

    const fetchProgress = async () => {
      try {
        const res = await fetch("http://localhost:3000/api/edr/alerts/agent-progress", {
          method: "GET",
          cache: "no-store",
        });
        const json = (await res.json()) as ApiResponse;

        if (isMounted && json?.ok && Array.isArray(json.data)) {
          setAlertProgress(json.data.slice(0, 5)); // Show latest 5 alerts
        }
      } catch (err) {
        console.error("Failed to fetch agent progress:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProgress();
    const interval = setInterval(fetchProgress, POLL_MS);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const getAgentIcon = (agent: string, status: string) => {
    const baseClasses = "w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold";
    
    if (status === 'completed') {
      return <div className={`${baseClasses} bg-green-500 text-white`}>✓</div>;
    } else if (status === 'failed') {
      return <div className={`${baseClasses} bg-red-500 text-white`}>✗</div>;
    } else {
      return <div className={`${baseClasses} bg-yellow-500 text-white animate-spin`}>⟳</div>;
    }
  };

  const getAgentDisplayName = (agent: string) => {
    const names: Record<string, string> = {
      'triage': 'Triage',
      'supervisor': 'Supervisor',
      'create_graph': 'Graph',
      'investigate': 'Investigate',
      'summary': 'Summary'
    };
    return names[agent] || agent;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'triage_completed': return 'text-blue-400';
      case 'supervisor_completed': return 'text-purple-400'; 
      case 'graph_completed': return 'text-cyan-400';
      case 'investigation_completed': return 'text-orange-400';
      case 'summary_completed': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="text-slate-400 text-sm flex items-center justify-center h-full">
        Loading agent progress...
      </div>
    );
  }

  if (alertProgress.length === 0) {
    return (
      <div className="text-slate-400 text-sm text-center">
        No active ML pipelines
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-full overflow-y-auto">
      {alertProgress.map((progress) => (
        <div key={progress.alert_id} className="bg-white/5 rounded-lg p-3 border border-white/10">
          {/* Alert Header */}
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs font-mono text-slate-300 truncate">
              {progress.alert_id.substring(0, 8)}...
            </div>
            <div className={`text-xs font-medium ${getStatusColor(progress.pipeline_status)}`}>
              {progress.pipeline_status}
            </div>
          </div>

          {/* Agent Progress */}
          <div className="grid grid-cols-5 gap-2">
            {['triage', 'supervisor', 'create_graph', 'investigate', 'summary'].map((agentType) => {
              const agent = progress.agents.find(a => a.agent === agentType);
              const hasAgent = !!agent;
              const status = hasAgent ? agent.status : 'pending';
              
              return (
                <div key={agentType} className="flex flex-col items-center space-y-1">
                  {getAgentIcon(agentType, hasAgent ? status : 'pending')}
                  <span className="text-xs text-slate-400 truncate">
                    {getAgentDisplayName(agentType)}
                  </span>
                  {agent?.score && (
                    <span className="text-xs text-slate-500">
                      {Math.round(agent.score)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Latest Agent Details */}
          {progress.agents.length > 0 && (
            <div className="mt-2 pt-2 border-t border-white/10">
              {(() => {
                const latestAgent = progress.agents[progress.agents.length - 1];
                return (
                  <div className="text-xs text-slate-400">
                    <span className="text-slate-300 font-medium">
                      {getAgentDisplayName(latestAgent.agent)}:
                    </span>
                    {latestAgent.classification && (
                      <span className="ml-1 text-slate-400">
                        {latestAgent.classification}
                      </span>
                    )}
                    {latestAgent.score && (
                      <span className="ml-1 text-slate-400">
                        ({Math.round(latestAgent.score)})
                      </span>
                    )}
                    {latestAgent.qa_count && (
                      <span className="ml-1 text-slate-400">
                        {latestAgent.qa_count} QA
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default AgentProgressWidget;
