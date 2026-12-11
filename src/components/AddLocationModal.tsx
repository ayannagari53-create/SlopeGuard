import React, { useState } from 'react';
import {
  MapPin,
  Search,
  Compass,
  Mountain,
  Droplets,
  Gauge,
  Users,
  Brain,
  AlertTriangle,
  CheckCircle2,
  X,
  Sparkles,
  RefreshCw,
  Layers,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { SectorData, ThreatLevel } from '../types';
import {
  INDIAN_STATES,
  INDIA_LOCATION_PRESETS,
  estimateTerrainFromCoordinates,
  IndiaRegionPreset,
} from '../data/indiaLocations';
import { calculateLandslideRisk } from '../utils/aiModelEngine';

interface AddLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSector: (newSector: SectorData) => void;
}

export const AddLocationModal: React.FC<AddLocationModalProps> = ({
  isOpen,
  onClose,
  onAddSector,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<IndiaRegionPreset | null>(null);

  // Form states
  const [locationName, setLocationName] = useState('Wayanad Hills');
  const [stateName, setStateName] = useState('Kerala');
  const [corridor, setCorridor] = useState('NH-766 Ghat Artery');
  const [lat, setLat] = useState<number>(11.536);
  const [lng, setLng] = useState<number>(76.132);
  const [elevationMeters, setElevationMeters] = useState<number>(950);
  const [slopeAngleDeg, setSlopeAngleDeg] = useState<number>(48);
  const [rainfall24hMm, setRainfall24hMm] = useState<number>(120);
  const [rainfall72hMm, setRainfall72hMm] = useState<number>(240);
  const [soilMoisturePercent, setSoilMoisturePercent] = useState<number>(88);
  const [porePressureKPa, setPorePressureKPa] = useState<number>(68);
  const [rockType, setRockType] = useState('Charnockite & Weathered Laterite Regolith');
  const [vulnerablePopulation, setVulnerablePopulation] = useState<number>(18500);

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [activeAnalysisSource, setActiveAnalysisSource] = useState<string>('');
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Filter presets based on user search
  const filteredPresets = INDIA_LOCATION_PRESETS.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.zone.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const applyPreset = (p: IndiaRegionPreset) => {
    setSelectedPreset(p);
    setLocationName(p.name);
    setStateName(p.state);
    setCorridor(p.corridor);
    setLat(p.lat);
    setLng(p.lng);
    setElevationMeters(p.elevationMeters);
    setSlopeAngleDeg(p.slopeAngleDeg);
    setRainfall24hMm(p.typicalRainfall24h);
    setRainfall72hMm(Math.round(p.typicalRainfall24h * 2.2));
    setSoilMoisturePercent(p.typicalSoilMoisture);
    setPorePressureKPa(p.typicalPorePressure);
    setRockType(p.rockType);
    setVulnerablePopulation(p.vulnerablePopulation);
    setAnalysisResult(null);
  };

  const handleGpsDetect = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    setIsDetectingGps(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsDetectingGps(false);
        const userLat = Number(pos.coords.latitude.toFixed(4));
        const userLng = Number(pos.coords.longitude.toFixed(4));
        setLat(userLat);
        setLng(userLng);

        // Estimate terrain based on Indian geocoding
        const terrain = estimateTerrainFromCoordinates(userLat, userLng);
        setStateName(terrain.state);
        setLocationName(`My Location (${terrain.state})`);
        setElevationMeters(terrain.estimatedElevation);
        setSlopeAngleDeg(terrain.estimatedSlope);
        setRockType(terrain.typicalRock);
        setCorridor(`State Highway / Regional Link (${terrain.state})`);
        setAnalysisResult(null);
      },
      (err) => {
        setIsDetectingGps(false);
        setGpsError('Could not access GPS. Please allow location permissions or enter coordinates manually.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Run AI & Physics Analysis
  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const response = await fetch('/api/gemini/analyze-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cityName: locationName,
          stateName,
          coordinates: { lat, lng },
          elevationMeters,
          slopeAngleDeg,
          rainfall24hMm,
          rainfall72hMm,
          soilMoisturePercent,
        }),
      });

      const data = await response.json();
      if (data.success && data.analysis) {
        setAnalysisResult(data.analysis);
        setActiveAnalysisSource(data.source || 'AI Geotechnical Engine');
      } else {
        // Fallback to local physics engine
        runLocalPhysicsAnalysis();
      }
    } catch (err) {
      console.warn('API call failed, running local physics calculation:', err);
      runLocalPhysicsAnalysis();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const runLocalPhysicsAnalysis = () => {
    const physics = calculateLandslideRisk({
      rainfall24h: rainfall24hMm,
      rainfall72h: rainfall72hMm,
      slopeAngleDeg,
      soilMoisture: soilMoisturePercent,
      porePressureKPa,
      historicalIncidents: 30,
    });

    setAnalysisResult({
      threatLevel: physics.threatLevel,
      riskScore: physics.riskScore,
      factorOfSafety: physics.factorOfSafety,
      lithologyRockType: rockType,
      failureMechanism: physics.failureMechanism,
      roadObstructionPercent: physics.roadBlockageProbability,
      criticalCorridor: corridor,
      vulnerableHamlets: [
        `${locationName} Ridge Ward`,
        `${locationName} Downslope Settlement`,
        `${locationName} Highway Approach`,
      ],
      executiveSummary: `Geotechnical stability assessment for ${locationName}, ${stateName}: Evaluated with Factor of Safety ${physics.factorOfSafety} under ${rainfall24hMm}mm rainfall and ${slopeAngleDeg}° slope inclination.`,
      mitigationDirectives: [
        `Issue Level-${physics.threatLevel === 'CRITICAL' ? '3 Evacuation' : '2 Cautionary'} alert across ${corridor}.`,
        'Position SDRF and earthmoving response units at vulnerable choke points.',
        'Continuous automated piezometric telemetry polling recommended.',
      ],
    });
    setActiveAnalysisSource('Local Mohr-Coulomb Geotechnical Engine');
  };

  // Save as a permanent active sector in the app
  const handleSaveAndMonitor = () => {
    const threat: ThreatLevel = analysisResult?.threatLevel || (slopeAngleDeg > 45 && rainfall24hMm > 70 ? 'CRITICAL' : 'HIGH');
    const fos = analysisResult?.factorOfSafety || (slopeAngleDeg > 45 ? 0.92 : 1.25);

    const newSector: SectorData = {
      id: `custom-${locationName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString(36)}`,
      name: locationName,
      state: stateName,
      corridor,
      lat,
      lng,
      elevationMeters,
      slopeAngleDeg,
      rainfall24hMm,
      rainfall72hMm,
      soilMoisturePercent,
      porePressureKPa,
      displacementMmDay: threat === 'CRITICAL' ? 15.4 : threat === 'HIGH' ? 8.2 : 2.1,
      rockType: analysisResult?.lithologyRockType || rockType,
      historicalIncidents: selectedPreset ? selectedPreset.historicalIncidents : 25,
      affectedVillages: analysisResult?.vulnerableHamlets || [
        `${locationName} Upper Ridge`,
        `${locationName} Foothills`,
        `${locationName} Valley Sector`,
      ],
      vulnerablePopulation,
      status: threat,
      factorOfSafety: fos,
      lastUpdated: 'Just now (User Analyzed)',
    };

    onAddSector(newSector);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
                National Hazard Area Analyzer (All India)
                <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  SIH26001 Pan-India Mode
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-mono-tech">
                Input or search any Indian city, district, state, or GPS pinpoint to run AI geotechnical risk prediction
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. Preset Search & Quick Buttons */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono-tech flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-emerald-400" />
                Select Indian Region Preset or Search:
              </label>

              <button
                type="button"
                onClick={handleGpsDetect}
                disabled={isDetectingGps}
                className="text-xs font-medium px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Compass className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-spin' : ''}`} />
                <span>{isDetectingGps ? 'Detecting GPS...' : 'Use My Current Location'}</span>
              </button>
            </div>

            {gpsError && (
              <p className="text-[11px] text-rose-400 font-mono-tech mb-2 bg-rose-950/40 px-3 py-1 rounded border border-rose-800/60">
                {gpsError}
              </p>
            )}

            <div className="relative mb-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Wayanad, Joshimath, Shimla, Munnar, Nainital, Raigad, Kodagu, Darjeeling..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Horizontal Presets Badges */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {filteredPresets.slice(0, 8).map((p) => (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all border flex items-center gap-1.5 cursor-pointer ${
                    selectedPreset?.id === p.id
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <MapPin className="w-3 h-3 text-emerald-400" />
                  <span>{p.name.split(' - ')[0]}</span>
                  <span className="text-[10px] text-slate-400">({p.state.split(' / ')[0]})</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Custom Location & Geo Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
            {/* Area Name */}
            <div>
              <label className="text-[11px] font-mono-tech text-slate-400 block mb-1">
                City / Region / Sector Name
              </label>
              <input
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* State */}
            <div>
              <label className="text-[11px] font-mono-tech text-slate-400 block mb-1">
                State / Union Territory
              </label>
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Arterial Highway / Corridor */}
            <div>
              <label className="text-[11px] font-mono-tech text-slate-400 block mb-1">
                Vital Arterial Highway / Corridor
              </label>
              <input
                type="text"
                value={corridor}
                onChange={(e) => setCorridor(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Coordinates Lat / Lng */}
            <div>
              <label className="text-[11px] font-mono-tech text-slate-400 block mb-1">
                Latitude (°N)
              </label>
              <input
                type="number"
                step="0.001"
                value={lat}
                onChange={(e) => setLat(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono-tech"
              />
            </div>

            <div>
              <label className="text-[11px] font-mono-tech text-slate-400 block mb-1">
                Longitude (°E)
              </label>
              <input
                type="number"
                step="0.001"
                value={lng}
                onChange={(e) => setLng(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono-tech"
              />
            </div>

            {/* Elevation */}
            <div>
              <label className="text-[11px] font-mono-tech text-slate-400 block mb-1">
                Elevation (Meters MSL)
              </label>
              <input
                type="number"
                value={elevationMeters}
                onChange={(e) => setElevationMeters(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono-tech"
              />
            </div>
          </div>

          {/* 3. Sliders for Geotechnical & Rainfall Conditions */}
          <div className="space-y-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono-tech flex items-center gap-1.5">
                <Mountain className="w-4 h-4 text-amber-400" />
                Slope & Meteorological Trigger Parameters
              </h3>
              <span className="text-[10px] text-slate-400 font-mono-tech">Adjust values for simulation</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Slope Angle */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono-tech">
                  <span className="text-slate-400">Slope Gradient:</span>
                  <strong className="text-amber-400">{slopeAngleDeg}°</strong>
                </div>
                <input
                  type="range"
                  min="15"
                  max="68"
                  value={slopeAngleDeg}
                  onChange={(e) => setSlopeAngleDeg(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500">Critical slope threshold &gt;45°</span>
              </div>

              {/* 24h Rain */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono-tech">
                  <span className="text-slate-400">24h Rainfall:</span>
                  <strong className="text-blue-400">{rainfall24hMm} mm</strong>
                </div>
                <input
                  type="range"
                  min="10"
                  max="220"
                  value={rainfall24hMm}
                  onChange={(e) => {
                    const r24 = Number(e.target.value);
                    setRainfall24hMm(r24);
                    setRainfall72hMm(Math.round(r24 * 2.2));
                  }}
                  className="w-full accent-blue-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500">Monsoon red alert &gt;70 mm</span>
              </div>

              {/* Soil Moisture */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono-tech">
                  <span className="text-slate-400">Soil Moisture:</span>
                  <strong className="text-cyan-400">{soilMoisturePercent}%</strong>
                </div>
                <input
                  type="range"
                  min="30"
                  max="98"
                  value={soilMoisturePercent}
                  onChange={(e) => setSoilMoisturePercent(Number(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500">Saturation limit &gt;85%</span>
              </div>

              {/* Vulnerable Population */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono-tech">
                  <span className="text-slate-400">At-Risk Citizens:</span>
                  <strong className="text-emerald-400">{vulnerablePopulation.toLocaleString()}</strong>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="50000"
                  step="500"
                  value={vulnerablePopulation}
                  onChange={(e) => setVulnerablePopulation(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500">Valley and road settlements</span>
              </div>
            </div>

            {/* Geological Rock Formation */}
            <div>
              <label className="text-[11px] font-mono-tech text-slate-400 block mb-1">
                Geological Rock Strata & Regolith Type:
              </label>
              <input
                type="text"
                value={rockType}
                onChange={(e) => setRockType(e.target.value)}
                placeholder="e.g. Daling Phyllite, Charnockite Laterite, Deccan Basalt, Gneissic Moraine..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Action Trigger Button */}
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
              className="flex-1 py-3 px-4 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <Brain className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
              <span>
                {isAnalyzing
                  ? `Analyzing ${locationName} with AI Geotechnical Engine...`
                  : `Run Landslide Risk Analysis for ${locationName}`}
              </span>
            </button>
          </div>

          {/* 4. Analysis Results Card */}
          {analysisResult && (
            <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-5 space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded text-xs font-mono-tech font-black border ${
                      analysisResult.threatLevel === 'CRITICAL'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse'
                        : analysisResult.threatLevel === 'HIGH'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    }`}
                  >
                    STATUS: {analysisResult.threatLevel}
                  </span>
                  <span className="text-xs text-slate-300 font-mono-tech font-bold">
                    Factor of Safety (FoS): {analysisResult.factorOfSafety}
                  </span>
                  <span className="text-xs text-slate-400 font-mono-tech">
                    • Risk Score: <strong>{analysisResult.riskScore || 75}/100</strong>
                  </span>
                </div>

                <span className="text-[10px] font-mono-tech text-emerald-400 px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-800/60">
                  Engine: {activeAnalysisSource}
                </span>
              </div>

              {/* Executive Summary & Failure Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-mono-tech text-slate-400 uppercase">
                    Primary Failure Mechanism:
                  </span>
                  <p className="text-white font-medium mt-0.5">{analysisResult.failureMechanism}</p>
                </div>
                <div>
                  <span className="text-[10px] font-mono-tech text-slate-400 uppercase">
                    Corridor & Road Impact:
                  </span>
                  <p className="text-amber-300 font-medium mt-0.5">
                    {analysisResult.criticalCorridor} ({analysisResult.roadObstructionPercent}% Blockage Risk)
                  </p>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-mono-tech text-slate-400 uppercase">
                  Geotechnical Assessment:
                </span>
                <p className="text-xs text-slate-300 leading-relaxed mt-1">
                  {analysisResult.executiveSummary}
                </p>
              </div>

              {/* Directives */}
              {analysisResult.mitigationDirectives && (
                <div>
                  <span className="text-[10px] font-mono-tech text-emerald-400 uppercase font-semibold">
                    Recommended Disaster Mitigation Directives:
                  </span>
                  <ul className="mt-1.5 space-y-1">
                    {analysisResult.mitigationDirectives.map((d: string, idx: number) => (
                      <li key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Add to Active Monitoring Button */}
              <div className="pt-2 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleSaveAndMonitor}
                  className="px-5 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Add {locationName} to Live Monitored Sectors</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
