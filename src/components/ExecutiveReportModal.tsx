import React, { useRef } from 'react';
import {
  X,
  Printer,
  Download,
  Shield,
  FileText,
  AlertTriangle,
  MapPin,
  Clock,
  CheckCircle,
  Building,
} from 'lucide-react';
import { SectorData, AffectedRoad } from '../types';
import { PredictionOutput } from '../utils/aiModelEngine';

interface ExecutiveReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  sector: SectorData;
  prediction: PredictionOutput;
  affectedRoads: AffectedRoad[];
}

export const ExecutiveReportModal: React.FC<ExecutiveReportModalProps> = ({
  isOpen,
  onClose,
  sector,
  prediction,
  affectedRoads,
}) => {
  const reportRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJson = () => {
    const reportData = {
      reportId: `NER-EXEC-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      sector: sector.name,
      state: sector.state,
      corridor: sector.corridor,
      coordinates: { lat: sector.lat, lng: sector.lng },
      geotechnicalEvaluation: {
        riskScore: prediction.riskScore,
        threatLevel: prediction.threatLevel,
        factorOfSafety: prediction.factorOfSafety,
        rainfall24hMm: sector.rainfall24hMm,
        porePressureKPa: sector.porePressureKPa,
        slopeAngleDeg: sector.slopeAngleDeg,
        failureMechanism: prediction.failureMechanism,
      },
      affectedCommunities: {
        villages: sector.affectedVillages,
        population: sector.vulnerablePopulation,
      },
      highways: affectedRoads,
      directives: prediction.recommendedAction,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LandslideGuard_Executive_Report_${sector.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-6">
        {/* Modal Controls Toolbar (Hidden on print) */}
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-semibold text-white">
                Automated Executive Disaster Incident Report (PDF)
              </h3>
              <p className="text-xs text-slate-400 font-mono-tech">
                Formal Geotechnical Assessment & Inter-Agency Evacuation Directive
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadJson}
              className="px-3 py-1.5 rounded-lg text-xs font-mono-tech bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download JSON
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-lg transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Executive Document Canvas */}
        <div
          ref={reportRef}
          className="p-8 max-h-[80vh] overflow-y-auto bg-slate-950 text-slate-100 space-y-6 font-sans"
        >
          {/* Official Letterhead Header */}
          <div className="border-b-2 border-emerald-500/80 pb-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="w-6 h-6 text-emerald-400" />
                <h1 className="text-lg font-black tracking-wider uppercase font-display text-white">
                  NATIONAL DISASTER MANAGEMENT AUTHORITY (NDMA)
                </h1>
              </div>
              <p className="text-xs text-slate-400 font-mono-tech mt-0.5">
                NORTH-EASTERN REGION (NER) EARLY WARNING & LANDSLIDE MONITORING CELL
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tech">
                Operational Directive In Accordance With Disaster Management Act 2005
              </p>
            </div>

            <div className="text-right font-mono-tech text-xs">
              <div className="text-slate-400">DOC REF: <span className="text-white font-bold">NER-EWS-{sector.id.slice(0, 8).toUpperCase()}</span></div>
              <div className="text-slate-400">DATE: <span className="text-white">{new Date().toLocaleDateString('en-GB')}</span></div>
              <div className="text-slate-400">TIME: <span className="text-emerald-400">{new Date().toLocaleTimeString()}</span></div>
            </div>
          </div>

          {/* Incident Priority Banner */}
          <div className={`p-4 rounded-xl border flex items-center justify-between ${
            prediction.threatLevel === 'CRITICAL'
              ? 'bg-rose-950/40 border-rose-600/80 text-rose-200'
              : 'bg-amber-950/40 border-amber-600/80 text-amber-200'
          }`}>
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-7 h-7 text-rose-400 animate-pulse" />
              <div>
                <h2 className="text-base font-bold font-display uppercase tracking-wide">
                  THREAT CLASSIFICATION: {prediction.threatLevel} PRIORITY RED ALERT
                </h2>
                <p className="text-xs opacity-90">
                  Target Sector: <strong>{sector.name}</strong> • Corridor: <strong>{sector.corridor}</strong>
                </p>
              </div>
            </div>

            <div className="text-right font-mono-tech text-xs">
              <div>COMPUTED RISK: <strong className="text-lg font-display">{prediction.riskScore}/100</strong></div>
              <div>FACTOR OF SAFETY: <strong>{prediction.factorOfSafety}</strong></div>
            </div>
          </div>

          {/* Geotechnical Telemetry Grid */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono-tech text-slate-300 border-b border-slate-800 pb-1">
              1. Geotechnical Slope Stability Metrics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-tech text-xs">
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">24-HR PRECIPITATION</span>
                <span className="text-white font-bold text-sm">{sector.rainfall24hMm} mm</span>
                <span className="text-[10px] text-amber-400 block mt-0.5">Threshold: 60mm</span>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">SLOPE GRADIENT</span>
                <span className="text-white font-bold text-sm">{sector.slopeAngleDeg}°</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Steep rock cut</span>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">PORE WATER PRESSURE</span>
                <span className="text-white font-bold text-sm">{sector.porePressureKPa} kPa</span>
                <span className="text-[10px] text-rose-400 block mt-0.5">Hydrostatic surcharge</span>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">DISPLACEMENT VELOCITY</span>
                <span className="text-white font-bold text-sm">{sector.displacementMmDay} mm/day</span>
                <span className="text-[10px] text-rose-400 block mt-0.5">Accelerating creep</span>
              </div>
            </div>
          </div>

          {/* Highway & Transit Network Impact */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono-tech text-slate-300 border-b border-slate-800 pb-1">
              2. Critical Lifeline Transit Impact (National Highway Arteries)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-800 rounded-lg overflow-hidden">
                <thead className="bg-slate-900 text-slate-400 font-mono-tech text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">Corridor Code</th>
                    <th className="p-2.5">Stretch</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Detour Route</th>
                    <th className="p-2.5">Clearance ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {affectedRoads.map((road) => (
                    <tr key={road.id} className="bg-slate-950">
                      <td className="p-2.5 font-bold text-white font-mono-tech">{road.highwayCode}</td>
                      <td className="p-2.5 text-slate-300">{road.stretch}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono-tech font-bold ${
                          road.status === 'BLOCKED' ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-amber-950 text-amber-300'
                        }`}>
                          {road.status}
                        </span>
                      </td>
                      <td className="p-2.5 text-slate-400">{road.alternateRoute}</td>
                      <td className="p-2.5 font-mono-tech text-slate-300">
                        {road.clearanceEtaHours ? `${road.clearanceEtaHours} Hours` : 'TBD'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Downslope Community Evacuation Order */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono-tech text-slate-300 border-b border-slate-800 pb-1">
              3. Downslope Human Habitat Evacuation Manifest
            </h3>
            <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between font-mono-tech">
                <span className="text-slate-400">Total Vulnerable Inhabitants in Debris Runout Zone:</span>
                <span className="text-white font-bold text-sm">{sector.vulnerablePopulation.toLocaleString()} Persons</span>
              </div>
              <div className="text-slate-300 text-[11px]">
                <strong>Designated Habitats:</strong> {sector.affectedVillages.join(', ')}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                District Magistrates and local Village Council Presidents are instructed to activate emergency evacuation transit to reinforced school auditoriums and community centers.
              </p>
            </div>
          </div>

          {/* Inter-Agency Action Directives */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono-tech text-slate-300 border-b border-slate-800 pb-1">
              4. Inter-Agency Operational Directives
            </h3>
            <div className="bg-slate-900/80 p-3.5 rounded-lg border border-emerald-500/30 text-xs space-y-1.5 font-mono-tech text-emerald-200">
              <p className="font-bold text-white uppercase">Primary Mitigation Order:</p>
              <p className="leading-relaxed text-slate-200">{prediction.recommendedAction}</p>
            </div>
          </div>

          {/* Signature Footer */}
          <div className="pt-6 border-t border-slate-800 grid grid-cols-3 gap-4 text-center font-mono-tech text-[10px] text-slate-400">
            <div>
              <p className="font-bold text-white text-xs">Dr. A. K. Barman</p>
              <p>Lead Geotechnical AI Officer</p>
              <p>GSI / NDMA NER Operations</p>
            </div>
            <div>
              <p className="font-bold text-white text-xs">Col. R. S. Negi</p>
              <p>Taskforce Commander, BRO</p>
              <p>Project Swastik / Setu</p>
            </div>
            <div>
              <p className="font-bold text-white text-xs">Commandant 12th BN</p>
              <p>National Disaster Response Force</p>
              <p>DoITC Integrated Grid</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
