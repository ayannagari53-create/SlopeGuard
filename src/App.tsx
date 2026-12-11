import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  Mountain,
  Radio,
  MapPin,
  Brain,
  Bell,
  Server,
  FileText,
  Camera,
  Activity,
  AlertTriangle,
  ChevronDown,
  Layers,
  Sparkles,
  RefreshCw,
  ExternalLink,
  PhoneCall,
  Volume2,
  Compass,
  PlusCircle,
  CheckCircle2,
} from 'lucide-react';
import { SectorData, AffectedRoad, CitizenReport } from './types';
import {
  INITIAL_SECTORS,
  INITIAL_AFFECTED_ROADS,
  INITIAL_CITIZEN_REPORTS,
} from './data/nerSectors';
import { calculateLandslideRisk, PredictionInput } from './utils/aiModelEngine';
import { Terrain3DViewer } from './components/Terrain3DViewer';
import { WarningRadar } from './components/WarningRadar';
import { InteractiveGisMap } from './components/InteractiveGisMap';
import { AiPredictionDashboard } from './components/AiPredictionDashboard';
import { EmergencyAlertPanel } from './components/EmergencyAlertPanel';
import { CloudSecurityApiSIEM } from './components/CloudSecurityApiSIEM';
import { CitizenReportingModal } from './components/CitizenReportingModal';
import { ExecutiveReportModal } from './components/ExecutiveReportModal';
import { CustomCursor } from './components/CustomCursor';
import { AddLocationModal } from './components/AddLocationModal';

export default function App() {
  const [sectors, setSectors] = useState<SectorData[]>(INITIAL_SECTORS);
  const [selectedSectorId, setSelectedSectorId] = useState<string>(INITIAL_SECTORS[0].id);
  const [affectedRoads, setAffectedRoads] = useState<AffectedRoad[]>(INITIAL_AFFECTED_ROADS);
  const [citizenReports, setCitizenReports] = useState<CitizenReport[]>(INITIAL_CITIZEN_REPORTS);

  const [activeTab, setActiveTab] = useState<
    '3d_terrain' | 'warning_radar' | 'gis_map' | 'ai_engine' | 'alerts' | 'cloud_siem'
  >('3d_terrain');

  const [isCitizenModalOpen, setIsCitizenModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isAddLocationModalOpen, setIsAddLocationModalOpen] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null);

  // Active sector
  const currentSector = useMemo(() => {
    return sectors.find((s) => s.id === selectedSectorId) || sectors[0];
  }, [sectors, selectedSectorId]);

  // Dynamic simulation input parameters state
  const [customParams, setCustomParams] = useState<PredictionInput>({
    rainfall24h: currentSector.rainfall24hMm,
    rainfall72h: currentSector.rainfall72hMm,
    slopeAngleDeg: currentSector.slopeAngleDeg,
    soilMoisture: currentSector.soilMoisturePercent,
    porePressureKPa: currentSector.porePressureKPa,
    historicalIncidents: currentSector.historicalIncidents,
  });

  // When selected sector changes, sync params
  const handleSelectSector = (sector: SectorData) => {
    setSelectedSectorId(sector.id);
    setCustomParams({
      rainfall24h: sector.rainfall24hMm,
      rainfall72h: sector.rainfall72hMm,
      slopeAngleDeg: sector.slopeAngleDeg,
      soilMoisture: sector.soilMoisturePercent,
      porePressureKPa: sector.porePressureKPa,
      historicalIncidents: sector.historicalIncidents,
    });
  };

  const handleResetParams = () => {
    setCustomParams({
      rainfall24h: currentSector.rainfall24hMm,
      rainfall72h: currentSector.rainfall72hMm,
      slopeAngleDeg: currentSector.slopeAngleDeg,
      soilMoisture: currentSector.soilMoisturePercent,
      porePressureKPa: currentSector.porePressureKPa,
      historicalIncidents: currentSector.historicalIncidents,
    });
  };

  // Run AI Risk Engine calculation
  const prediction = useMemo(() => {
    return calculateLandslideRisk(customParams);
  }, [customParams]);

  // Handle citizen report submission
  const handleAddCitizenReport = (report: CitizenReport) => {
    setCitizenReports((prev) => [report, ...prev]);

    // If critical, escalate sector risk
    if (report.severity === 'CRITICAL') {
      setSectors((prev) =>
        prev.map((s) =>
          s.id === report.sectorId
            ? { ...s, status: 'CRITICAL', displacementMmDay: Math.max(s.displacementMmDay, 16.5) }
            : s
        )
      );
    }
  };

  // Add new sector analyzed by user
  const handleAddSector = (newSector: SectorData) => {
    setSectors((prev) => [newSector, ...prev]);
    setSelectedSectorId(newSector.id);
    setCustomParams({
      rainfall24h: newSector.rainfall24hMm,
      rainfall72h: newSector.rainfall72hMm,
      slopeAngleDeg: newSector.slopeAngleDeg,
      soilMoisture: newSector.soilMoisturePercent,
      porePressureKPa: newSector.porePressureKPa,
      historicalIncidents: newSector.historicalIncidents,
    });
    setNotificationMessage(`Successfully analyzed and added ${newSector.name} (${newSector.state}) to monitoring grid!`);
    setTimeout(() => setNotificationMessage(null), 5000);
  };

  const criticalCount = sectors.filter((s) => s.status === 'CRITICAL').length;
  const highCount = sectors.filter((s) => s.status === 'HIGH').length;

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* Animated Tactical Crosshair Cursor */}
      <CustomCursor />

      {/* Top Application Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/90 border-b border-slate-800/80 backdrop-blur-md px-4 py-2.5">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand & Project Metadata */}
          <div className="flex items-center gap-3">
            <div className="relative p-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-slate-950 font-black shadow-lg shadow-emerald-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white font-display">
                  LandslideGuard India (SIH26001)
                </h1>
                <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                  All-India Disaster AI
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono-tech">
                National Early Warning & Landslide Risk Monitoring Command Center
              </p>
            </div>
          </div>

          {/* Quick Critical Summary Pills */}
          <div className="hidden xl:flex items-center gap-2 text-xs font-mono-tech">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Sectors Monitored: <strong>{sectors.length} Areas</strong></span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/50 border border-rose-800/60 text-rose-300">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              <span><strong>{criticalCount}</strong> Critical</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-800/60 text-amber-300">
              <span><strong>{highCount}</strong> High Risk</span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Add & Analyse Any Area Button */}
            <button
              onClick={() => setIsAddLocationModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>+ Add & Analyse Area (All India)</span>
            </button>

            <button
              onClick={() => setIsCitizenModalOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-400" />
              <span>Citizen Report (AI Vision)</span>
            </button>

            <button
              onClick={() => setIsReportModalOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>Executive PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Optional Notification Toast */}
      {notificationMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-500/50 px-4 py-2 text-xs font-mono-tech text-emerald-200 flex items-center justify-between">
          <div className="max-w-[1600px] mx-auto flex items-center gap-2 w-full">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{notificationMessage}</span>
          </div>
        </div>
      )}

      {/* Sector Selection Bar & Quick Telemetry HUD */}
      <section className="bg-slate-900/50 border-b border-slate-800/80 px-4 py-2">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Sector Selector Dropdown */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-400 font-mono-tech uppercase font-semibold text-[11px]">
              Active Sector:
            </span>
            <div className="relative">
              <select
                value={selectedSectorId}
                onChange={(e) => {
                  const sec = sectors.find((s) => s.id === e.target.value);
                  if (sec) handleSelectSector(sec);
                }}
                className="appearance-none bg-slate-950 border border-slate-700 hover:border-slate-600 text-white font-semibold rounded-lg pl-3 pr-8 py-1.5 text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.state}) - {s.corridor}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <span
              className={`px-2 py-0.5 rounded font-mono-tech text-[10px] font-bold border ${
                prediction.threatLevel === 'CRITICAL'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                  : prediction.threatLevel === 'HIGH'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}
            >
              STATUS: {prediction.threatLevel}
            </span>

            <button
              onClick={() => setIsAddLocationModalOpen(true)}
              className="text-[11px] font-mono-tech text-emerald-400 hover:text-emerald-300 flex items-center gap-1 ml-1 cursor-pointer"
            >
              <PlusCircle className="w-3 h-3" />
              <span>Add Another City</span>
            </button>
          </div>

          {/* Micro Telemetry Readout */}
          <div className="flex items-center gap-4 text-[11px] font-mono-tech text-slate-400 flex-wrap">
            <div>
              <span>24H RAIN: </span>
              <strong className="text-blue-400 font-bold">{customParams.rainfall24h} mm</strong>
            </div>
            <div>
              <span>SLOPE: </span>
              <strong className="text-slate-200">{customParams.slopeAngleDeg}°</strong>
            </div>
            <div>
              <span>FACTOR OF SAFETY: </span>
              <strong
                className={
                  prediction.factorOfSafety < 1.0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'
                }
              >
                {prediction.factorOfSafety}
              </strong>
            </div>
            <div>
              <span>AT-RISK POPULATION: </span>
              <strong className="text-cyan-300">
                {currentSector.vulnerablePopulation.toLocaleString()}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Navigation Tabs */}
      <nav className="bg-slate-950 px-4 border-b border-slate-800/80">
        <div className="max-w-[1600px] mx-auto flex items-center gap-1 overflow-x-auto py-1.5 scrollbar-none">
          <button
            onClick={() => setActiveTab('3d_terrain')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === '3d_terrain'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Mountain className="w-4 h-4 text-emerald-400" />
            <span>3D Mountain Terrain</span>
          </button>

          <button
            onClick={() => setActiveTab('warning_radar')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'warning_radar'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Radio className="w-4 h-4 text-rose-400" />
            <span>Predictive Warning Radar</span>
          </button>

          <button
            onClick={() => setActiveTab('gis_map')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'gis_map'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/50 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <MapPin className="w-4 h-4 text-blue-400" />
            <span>GIS Danger Zones Map (All India)</span>
          </button>

          <button
            onClick={() => setActiveTab('ai_engine')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'ai_engine'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/50 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Brain className="w-4 h-4 text-purple-400" />
            <span>AI Risk Model & Simulator</span>
          </button>

          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'alerts'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Bell className="w-4 h-4 text-amber-400" />
            <span>Multilingual Broadcast Panel</span>
          </button>

          <button
            onClick={() => setActiveTab('cloud_siem')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'cloud_siem'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Server className="w-4 h-4 text-cyan-400" />
            <span>Cloud Security API & SIEM</span>
          </button>
        </div>
      </nav>

      {/* Main Active Tab Body */}
      <main className="flex-1 p-4 max-w-[1600px] w-full mx-auto flex flex-col min-h-[580px]">
        {activeTab === '3d_terrain' && (
          <div className="flex-1 flex flex-col h-full">
            <Terrain3DViewer
              sector={currentSector}
              riskScore={prediction.riskScore}
              threatLevel={prediction.threatLevel}
              isSimulatingFailure={prediction.threatLevel === 'CRITICAL'}
            />
          </div>
        )}

        {activeTab === 'warning_radar' && (
          <div className="flex-1 flex flex-col h-full">
            <WarningRadar
              sectors={sectors}
              selectedSector={currentSector}
              onSelectSector={handleSelectSector}
            />
          </div>
        )}

        {activeTab === 'gis_map' && (
          <div className="flex-1 flex flex-col h-full">
            <InteractiveGisMap
              sectors={sectors}
              selectedSector={currentSector}
              onSelectSector={handleSelectSector}
              affectedRoads={affectedRoads}
              citizenReports={citizenReports}
              onOpenReportModal={() => setIsCitizenModalOpen(true)}
              onOpenAddLocationModal={() => setIsAddLocationModalOpen(true)}
            />
          </div>
        )}

        {activeTab === 'ai_engine' && (
          <div className="flex-1 flex flex-col h-full">
            <AiPredictionDashboard
              sector={currentSector}
              prediction={prediction}
              customParams={customParams}
              onChangeParams={setCustomParams}
              onResetParams={handleResetParams}
            />
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="flex-1 flex flex-col h-full">
            <EmergencyAlertPanel
              sector={currentSector}
              riskScore={prediction.riskScore}
              threatLevel={prediction.threatLevel}
            />
          </div>
        )}

        {activeTab === 'cloud_siem' && (
          <div className="flex-1 flex flex-col h-full">
            <CloudSecurityApiSIEM sector={currentSector} riskScore={prediction.riskScore} />
          </div>
        )}
      </main>

      {/* Modals */}
      <AddLocationModal
        isOpen={isAddLocationModalOpen}
        onClose={() => setIsAddLocationModalOpen(false)}
        onAddSector={handleAddSector}
      />

      <CitizenReportingModal
        isOpen={isCitizenModalOpen}
        onClose={() => setIsCitizenModalOpen(false)}
        sectors={sectors}
        selectedSector={currentSector}
        onSubmitReport={handleAddCitizenReport}
      />

      <ExecutiveReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        sector={currentSector}
        prediction={prediction}
        affectedRoads={affectedRoads}
      />

      {/* Footer Bar */}
      <footer className="no-print bg-slate-950 border-t border-slate-900 px-4 py-3 text-xs text-slate-500 font-mono-tech">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span>LandslideGuard India • Problem Statement SIH26001</span>
            <span>•</span>
            <span className="text-emerald-400">Gemini 2.5 Flash Geotechnical Engine</span>
          </div>
          <div>
            <span>Inter-Agency Grid: NDMA • SDMAs (NER, Kerala, Uttarakhand, HP, MH) • BRO • NDRF</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
