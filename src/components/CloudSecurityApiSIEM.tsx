import React, { useState } from 'react';
import {
  Shield,
  Server,
  Cloud,
  Terminal,
  CheckCircle2,
  AlertOctagon,
  Copy,
  ExternalLink,
  Send,
  Workflow,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import { CloudSiemEvent, SectorData } from '../types';

interface CloudSecurityApiSIEMProps {
  sector: SectorData;
  riskScore: number;
}

const INITIAL_SIEM_EVENTS: CloudSiemEvent[] = [
  {
    id: 'EVT-9042',
    timestamp: '2 mins ago',
    sector: 'Teesta Basin - 29th Mile',
    source: 'InSAR_Telemetry_Daemon',
    eventType: 'GROUND_SHEAR_THRESHOLD_EXCEEDED',
    severity: 'CRITICAL',
    status: 'ANALYZED',
    payloadSummary: 'Continuous creep rate > 14mm/day across 80m lineament.',
  },
  {
    id: 'EVT-9041',
    timestamp: '7 mins ago',
    sector: 'Sonapur Tunnel & Jaintia',
    source: 'Piezometer_Sensor_Mesh',
    eventType: 'PORE_PRESSURE_CRITICAL_SPIKE',
    severity: 'CRITICAL',
    status: 'TRIAGED',
    payloadSummary: 'Piezometric pressure rose to 76.5 kPa under 125mm deluge.',
  },
  {
    id: 'EVT-9039',
    timestamp: '19 mins ago',
    sector: 'Pagla Pahar / Phesama',
    source: 'Citizen_Vision_Ingress',
    eventType: 'CROWDSOURCED_CRACK_VERIFIED',
    severity: 'HIGH',
    status: 'ESCALATED_NDRF',
    payloadSummary: 'Gemini 3.8 confirmed tension crack and retaining wall bulge.',
  },
  {
    id: 'EVT-9035',
    timestamp: '32 mins ago',
    sector: 'Mao - Maram Sinking Zone',
    source: 'BRO_Corridor_Telemetry',
    eventType: 'HIGHWAY_SUBSIDENCE_DETECTED',
    severity: 'HIGH',
    status: 'QUEUED',
    payloadSummary: 'Single lane sinking by 12cm; speed limit reduced to 15km/h.',
  },
];

export const CloudSecurityApiSIEM: React.FC<CloudSecurityApiSIEMProps> = ({
  sector,
  riskScore,
}) => {
  const [events, setEvents] = useState<CloudSiemEvent[]>(INITIAL_SIEM_EVENTS);
  const [selectedEvent, setSelectedEvent] = useState<CloudSiemEvent>(INITIAL_SIEM_EVENTS[0]);
  const [isDispatching, setIsDispatching] = useState(false);
  const [lastWebhookResponse, setLastWebhookResponse] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const handleUpdateStatus = (
    eventId: string,
    newStatus: CloudSiemEvent['status']
  ) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, status: newStatus } : e))
    );
    if (selectedEvent.id === eventId) {
      setSelectedEvent((prev) => ({ ...prev, status: newStatus }));
    }
  };

  const handleDispatchWebhook = async () => {
    setIsDispatching(true);
    try {
      const res = await fetch('/api/security-webhook/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertId: selectedEvent.id,
          sectorId: sector.id,
          severity: selectedEvent.severity,
          protocol: 'CAP-v1.2 / STIX-2.1',
          recipientUnits: ['12th NDRF Itanagar', 'BRO Project Swastik Sikkim', 'SDRF Taskforce Aizawl'],
          notes: selectedEvent.payloadSummary,
        }),
      });
      const data = await res.json();
      setLastWebhookResponse(data);
      handleUpdateStatus(selectedEvent.id, 'ESCALATED_NDRF');
    } catch (err) {
      console.error('Webhook dispatch error:', err);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleCopyPayload = () => {
    const payload = JSON.stringify(
      {
        incidentId: selectedEvent.id,
        sector: selectedEvent.sector,
        threatIndex: riskScore,
        eventType: selectedEvent.eventType,
        severity: selectedEvent.severity,
        status: selectedEvent.status,
        telemetry: {
          rainfall24h: sector.rainfall24hMm,
          factorOfSafety: sector.factorOfSafety,
          displacementRate: sector.displacementMmDay,
        },
      },
      null,
      2
    );
    navigator.clipboard.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-900/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              Enterprise Cloud Security & SIEM Event Bus
            </h3>
            <p className="text-[11px] font-mono-tech text-slate-400">
              Splunk / Google Cloud SCC / AWS Security Hub Ingestion API & Automated Triage Pipeline
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono-tech px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-cyan-400" />
            STIX / TAXII 2.1 & CAP-1.2
          </span>
        </div>
      </div>

      <div className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto">
        {/* Left Column: Event Stream & Triage Pipeline (col-span-7) */}
        <div className="lg:col-span-7 flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tech uppercase text-slate-400 font-semibold">
              Live Ingested Threat Incidents ({events.length})
            </span>
            <span className="text-[10px] font-mono-tech text-emerald-400">
              ● API Stream Active
            </span>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[360px]">
            {events.map((evt) => {
              const isSelected = evt.id === selectedEvent.id;
              return (
                <div
                  key={evt.id}
                  onClick={() => setSelectedEvent(evt)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800/90 border-cyan-500/70 shadow-lg ring-1 ring-cyan-500/30'
                      : 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono-tech font-bold text-white flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                      {evt.id} • {evt.eventType}
                    </span>
                    <span
                      className={`text-[10px] font-mono-tech px-2 py-0.5 rounded font-bold ${
                        evt.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {evt.severity}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-1 mb-1.5">
                    {evt.payloadSummary}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-mono-tech text-slate-400">
                    <span>
                      {evt.sector} • {evt.timestamp}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        evt.status === 'ESCALATED_NDRF'
                          ? 'bg-purple-950/60 text-purple-300 border-purple-700/60 font-bold'
                          : evt.status === 'TRIAGED'
                          ? 'bg-cyan-950/60 text-cyan-300 border-cyan-700/60 font-bold'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {evt.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Security Analyst Triage & Webhook Dispatch (col-span-5) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 space-y-4">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-3">
              <span className="text-xs font-mono-tech uppercase font-bold text-slate-200 flex items-center gap-1.5">
                <Workflow className="w-4 h-4 text-cyan-400" />
                Security Analyst Triage Console
              </span>
              <button
                onClick={handleCopyPayload}
                className="text-[11px] font-mono-tech text-slate-400 hover:text-white flex items-center gap-1"
                title="Copy SIEM Incident JSON"
              >
                <Copy className="w-3 h-3" />
                {copied ? 'Copied' : 'JSON'}
              </button>
            </div>

            {/* Selected Incident Telemetry Specs */}
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 font-mono-tech space-y-1">
                <div className="text-slate-400 flex justify-between">
                  <span>INCIDENT REF:</span>
                  <span className="text-white font-bold">{selectedEvent.id}</span>
                </div>
                <div className="text-slate-400 flex justify-between">
                  <span>SOURCE TELEMETRY:</span>
                  <span className="text-cyan-300">{selectedEvent.source}</span>
                </div>
                <div className="text-slate-400 flex justify-between">
                  <span>STATUS:</span>
                  <span className="text-emerald-400 font-bold">{selectedEvent.status}</span>
                </div>
              </div>

              {/* Triage Actions */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-mono-tech uppercase text-slate-400 font-semibold block">
                  Workflow Progression:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleUpdateStatus(selectedEvent.id, 'ANALYZED')}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 text-center transition-colors"
                  >
                    Mark Analyzed
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(selectedEvent.id, 'TRIAGED')}
                    className="px-2 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 text-cyan-200 text-xs font-medium border border-cyan-700 text-center transition-colors"
                  >
                    Confirm Triage
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Webhook Response Log (if dispatched) */}
          {lastWebhookResponse && (
            <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-[11px] font-mono-tech text-emerald-300 space-y-1">
              <div className="flex items-center justify-between text-emerald-400 font-bold">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> SIEM ACK RECEIVED
                </span>
                <span>200 OK</span>
              </div>
              <p className="text-slate-400">Incident: {lastWebhookResponse.data.incidentId}</p>
              <p className="text-slate-400">
                Dispatched to {lastWebhookResponse.data.allocatedBattalions.length} NDRF/BRO Units
              </p>
            </div>
          )}

          {/* Cloud Security Webhook Dispatch Button */}
          <button
            onClick={handleDispatchWebhook}
            disabled={isDispatching}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Send className={`w-3.5 h-3.5 ${isDispatching ? 'animate-spin' : ''}`} />
            {isDispatching ? 'Transmitting to Cloud SIEM...' : 'Escalate via Cloud Security API'}
          </button>
        </div>
      </div>
    </div>
  );
};
