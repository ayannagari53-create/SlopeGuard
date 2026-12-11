import React, { useState } from 'react';
import {
  MapPin,
  Layers,
  AlertTriangle,
  Route,
  Radio,
  Eye,
  CheckCircle2,
  Shield,
  Maximize2,
  Minimize2,
  ExternalLink,
  Flame,
  Globe,
  Compass,
  Sparkles,
  Search,
} from 'lucide-react';
import { SectorData, AffectedRoad, CitizenReport } from '../types';

export type GisRegionView = 'ALL_INDIA' | 'NORTH_HIMALAYAS' | 'WESTERN_GHATS' | 'NORTH_EAST' | 'SECTOR_FOCUS';

interface InteractiveGisMapProps {
  sectors: SectorData[];
  selectedSector: SectorData;
  onSelectSector: (sector: SectorData) => void;
  affectedRoads: AffectedRoad[];
  citizenReports: CitizenReport[];
  onOpenReportModal: () => void;
  onOpenAddLocationModal?: () => void;
  onSampleCoordinatesForAnalysis?: (coords: { lat: number; lng: number }) => void;
}

export const InteractiveGisMap: React.FC<InteractiveGisMapProps> = ({
  sectors,
  selectedSector,
  onSelectSector,
  affectedRoads,
  citizenReports,
  onOpenReportModal,
  onOpenAddLocationModal,
  onSampleCoordinatesForAnalysis,
}) => {
  const [regionView, setRegionView] = useState<GisRegionView>('ALL_INDIA');
  const [activeLayers, setActiveLayers] = useState({
    dangerZones: true,
    highways: true,
    sensors: true,
    citizenReports: true,
    stateBoundaries: true,
  });

  const [hoveredRoad, setHoveredRoad] = useState<AffectedRoad | null>(null);
  const [clickedCoord, setClickedCoord] = useState<{ lat: number; lng: number } | null>(null);

  // Compute projection bounding box based on selected region
  const getBounds = () => {
    switch (regionView) {
      case 'NORTH_HIMALAYAS':
        return { minLat: 28.5, maxLat: 36.4, minLng: 73.2, maxLng: 81.5 };
      case 'WESTERN_GHATS':
        return { minLat: 8.0, maxLat: 20.8, minLng: 72.5, maxLng: 78.5 };
      case 'NORTH_EAST':
        return { minLat: 22.0, maxLat: 29.0, minLng: 88.0, maxLng: 96.5 };
      case 'SECTOR_FOCUS':
        return {
          minLat: Math.max(7.5, selectedSector.lat - 2.5),
          maxLat: Math.min(37.0, selectedSector.lat + 2.5),
          minLng: Math.max(67.5, selectedSector.lng - 3.2),
          maxLng: Math.min(98.0, selectedSector.lng + 3.2),
        };
      case 'ALL_INDIA':
      default:
        return { minLat: 7.8, maxLat: 36.8, minLng: 68.0, maxLng: 97.5 };
    }
  };

  const { minLat, maxLat, minLng, maxLng } = getBounds();

  const latToY = (lat: number) => {
    const clamped = Math.max(minLat, Math.min(maxLat, lat));
    return 100 - ((clamped - minLat) / (maxLat - minLat)) * 100;
  };

  const lngToX = (lng: number) => {
    const clamped = Math.max(minLng, Math.min(maxLng, lng));
    return ((clamped - minLng) / (maxLng - minLng)) * 100;
  };

  // Convert SVG click to geographic coordinates
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const percentX = clickX / rect.width;
    const percentY = clickY / rect.height;

    const sampledLng = Number((minLng + percentX * (maxLng - minLng)).toFixed(3));
    const sampledLat = Number((maxLat - percentY * (maxLat - minLat)).toFixed(3));

    setClickedCoord({ lat: sampledLat, lng: sampledLng });
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Map Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 border-b border-slate-800/80 bg-slate-900/60 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Globe className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono-tech uppercase font-semibold text-slate-200">
            GIS National Hazard Spatial Engine (All India)
          </span>
          <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
            WGS84 • EPSG:4326
          </span>
        </div>

        {/* Region Presets Selector */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => { setRegionView('ALL_INDIA'); setClickedCoord(null); }}
            className={`text-[11px] px-2.5 py-1 rounded font-medium transition-all ${
              regionView === 'ALL_INDIA'
                ? 'bg-emerald-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🇮🇳 All India
          </button>
          <button
            onClick={() => { setRegionView('NORTH_HIMALAYAS'); setClickedCoord(null); }}
            className={`text-[11px] px-2 py-1 rounded font-medium transition-all ${
              regionView === 'NORTH_HIMALAYAS'
                ? 'bg-emerald-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🏔️ Himalayas
          </button>
          <button
            onClick={() => { setRegionView('WESTERN_GHATS'); setClickedCoord(null); }}
            className={`text-[11px] px-2 py-1 rounded font-medium transition-all ${
              regionView === 'WESTERN_GHATS'
                ? 'bg-emerald-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🌴 Western Ghats
          </button>
          <button
            onClick={() => { setRegionView('NORTH_EAST'); setClickedCoord(null); }}
            className={`text-[11px] px-2 py-1 rounded font-medium transition-all ${
              regionView === 'NORTH_EAST'
                ? 'bg-emerald-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🌿 North-East (NER)
          </button>
          <button
            onClick={() => { setRegionView('SECTOR_FOCUS'); setClickedCoord(null); }}
            className={`text-[11px] px-2 py-1 rounded font-medium transition-all ${
              regionView === 'SECTOR_FOCUS'
                ? 'bg-cyan-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🎯 Focus Sector
          </button>
        </div>

        {/* Action Controls & Layer Toggles */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveLayers((p) => ({ ...p, dangerZones: !p.dangerZones }))}
            className={`text-[11px] px-2 py-1 rounded font-medium transition-all flex items-center gap-1 border ${
              activeLayers.dangerZones
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            <AlertTriangle className="w-3 h-3" /> Danger Zones
          </button>
          <button
            onClick={() => setActiveLayers((p) => ({ ...p, highways: !p.highways }))}
            className={`text-[11px] px-2 py-1 rounded font-medium transition-all flex items-center gap-1 border ${
              activeLayers.highways
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            <Route className="w-3 h-3" /> NH Corridors
          </button>

          {onOpenAddLocationModal && (
            <button
              onClick={onOpenAddLocationModal}
              className="text-[11px] px-2.5 py-1 rounded font-medium bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white transition-all shadow flex items-center gap-1 cursor-pointer"
            >
              <Compass className="w-3 h-3" /> + Analyze Any City
            </button>
          )}

          <button
            onClick={onOpenReportModal}
            className="text-[11px] px-2.5 py-1 rounded font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow flex items-center gap-1 cursor-pointer"
          >
            + Report Hazard
          </button>
        </div>
      </div>

      {/* SVG GIS Map Canvas */}
      <div className="relative flex-1 min-h-[440px] bg-[#070b12] overflow-hidden select-none gis-map-canvas">
        {/* Subtle Geo Contour Grid Lines */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(#10b981 1px, transparent 1px), linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)',
            backgroundSize: '24px 24px, 48px 48px, 48px 48px',
          }}
        />

        {/* Map Click Instructions Hint */}
        <div className="absolute top-3 left-4 z-20 pointer-events-none text-[10px] font-mono-tech text-slate-400 bg-slate-950/80 px-2.5 py-1 rounded-md border border-slate-800/80">
          💡 Click any point across India on map to pinpoint & inspect coordinates
        </div>

        <svg
          viewBox="0 0 1000 700"
          className="w-full h-full object-cover cursor-crosshair"
          preserveAspectRatio="xMidYMid meet"
          onClick={handleMapClick}
        >
          <defs>
            <radialGradient id="highRiskGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.55" />
              <stop offset="70%" stopColor="#f43f5e" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="amberRiskGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="gangaRiverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0.6" />
            </linearGradient>
          </defs>

          {/* India Continental Coastline & Himalayan Mountain Ridge Arcs in SVG */}
          {activeLayers.stateBoundaries && (
            <g stroke="#1e293b" strokeWidth="1.2" strokeDasharray="3 2" fill="none" opacity="0.65">
              {/* Himalayan Arc Base (NW to NE) */}
              <path d="M 220,110 Q 380,180 580,240 T 920,220" stroke="#334155" strokeWidth="2" />
              {/* Western Coastline Ridge (Gujarat to Kerala) */}
              <path d="M 180,340 Q 230,460 250,580 T 290,660" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.5" />
              {/* Eastern Coastline Ridge (WB to Tamil Nadu) */}
              <path d="M 680,420 Q 560,540 460,630 T 320,680" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.5" />
            </g>
          )}

          {/* Major River Basins */}
          <path
            d="M 320,190 Q 420,240 560,280 T 720,380"
            fill="none"
            stroke="url(#gangaRiverGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <text x="440" y="240" fill="#38bdf8" fontSize="9" fontFamily="JetBrains Mono" opacity="0.5">
            Ganges Basin
          </text>

          <path
            d="M 680,250 Q 760,260 840,240 T 940,210"
            fill="none"
            stroke="url(#gangaRiverGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <text x="760" y="250" fill="#38bdf8" fontSize="9" fontFamily="JetBrains Mono" opacity="0.5">
            Brahmaputra Valley
          </text>

          {/* Major National Highway Lifelines */}
          {activeLayers.highways && (
            <g>
              {affectedRoads.map((road) => {
                // Find matching sector or estimate placement
                const sec = sectors.find((s) => s.state.includes(road.state.split(' / ')[0])) || sectors[0];
                const rx = lngToX(sec.lng) * 10;
                const ry = latToY(sec.lat) * 7;
                const isBlocked = road.status === 'BLOCKED';

                return (
                  <g
                    key={`road-${road.id}`}
                    className="cursor-pointer group"
                    onMouseEnter={() => setHoveredRoad(road)}
                    onMouseLeave={() => setHoveredRoad(null)}
                  >
                    <path
                      d={`M ${rx - 25},${ry + 15} Q ${rx},${ry} ${rx + 30},${ry - 18}`}
                      fill="none"
                      stroke={isBlocked ? '#f43f5e' : '#f59e0b'}
                      strokeWidth={isBlocked ? '3.5' : '2.5'}
                      strokeDasharray={isBlocked ? '5 2' : 'none'}
                      className={isBlocked ? 'animate-pulse' : ''}
                    />
                    <text
                      x={rx + 32}
                      y={ry - 18}
                      fill={isBlocked ? '#f43f5e' : '#f59e0b'}
                      fontSize="8"
                      fontFamily="JetBrains Mono"
                      fontWeight="bold"
                    >
                      {road.highwayCode} [{road.status}]
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Danger Zones Heat Polygons */}
          {activeLayers.dangerZones &&
            sectors.map((s) => {
              const cx = lngToX(s.lng) * 10;
              const cy = latToY(s.lat) * 7;
              const isCrit = s.status === 'CRITICAL';
              const radius = isCrit ? 36 : s.status === 'HIGH' ? 26 : 18;

              return (
                <g key={`zone-${s.id}`} className="cursor-pointer" onClick={() => onSelectSector(s)}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill={isCrit ? 'url(#highRiskGlow)' : 'url(#amberRiskGlow)'}
                    className={isCrit ? 'animate-pulse' : ''}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius * 0.65}
                    fill="none"
                    stroke={isCrit ? '#f43f5e' : s.status === 'HIGH' ? '#f59e0b' : '#10b981'}
                    strokeWidth="1.2"
                    strokeDasharray={isCrit ? '4 2' : 'none'}
                    opacity="0.8"
                  />
                </g>
              );
            })}

          {/* Citizen Incident Markers */}
          {activeLayers.citizenReports &&
            citizenReports.map((rep) => {
              const rx = lngToX(rep.lng) * 10;
              const ry = latToY(rep.lat) * 7;
              return (
                <g key={rep.id} className="cursor-pointer">
                  <circle cx={rx} cy={ry} r="12" fill="#06b6d4" fillOpacity="0.2" className="animate-ping-slow" />
                  <circle cx={rx} cy={ry} r="4" fill="#06b6d4" stroke="#ffffff" strokeWidth="1.5" />
                </g>
              );
            })}

          {/* Sector Center Monitoring Station Markers */}
          {sectors.map((s) => {
            const sx = lngToX(s.lng) * 10;
            const sy = latToY(s.lat) * 7;
            const isSelected = s.id === selectedSector.id;
            const isCrit = s.status === 'CRITICAL';
            const isHigh = s.status === 'HIGH';

            return (
              <g
                key={`pin-${s.id}`}
                className="cursor-pointer group"
                onClick={() => onSelectSector(s)}
              >
                {isSelected && (
                  <circle
                    cx={sx}
                    cy={sy}
                    r="18"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                    className="animate-spin-slow"
                  />
                )}
                {/* Pin Head */}
                <circle
                  cx={sx}
                  cy={sy}
                  r={isSelected ? '6.5' : '5'}
                  fill={isCrit ? '#f43f5e' : isHigh ? '#f59e0b' : '#10b981'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  className="filter drop-shadow-[0_0_6px_rgba(255,255,255,0.5)] transition-transform group-hover:scale-150"
                />
                {/* Callout Tag */}
                <rect
                  x={sx - 48}
                  y={sy + 9}
                  width="96"
                  height="18"
                  rx="3"
                  fill="#020617"
                  stroke={isSelected ? '#38bdf8' : '#334155'}
                  strokeWidth="1"
                  opacity="0.95"
                />
                <text
                  x={sx}
                  y={sy + 21}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="8.5"
                  fontFamily="Inter"
                  fontWeight="600"
                >
                  {s.name.split(' - ')[0].slice(0, 16)}
                </text>
              </g>
            );
          })}

          {/* Clicked Temporary Sample Marker */}
          {clickedCoord && (
            <g>
              <circle
                cx={lngToX(clickedCoord.lng) * 10}
                cy={latToY(clickedCoord.lat) * 7}
                r="16"
                fill="#10b981"
                fillOpacity="0.25"
                className="animate-ping"
              />
              <circle
                cx={lngToX(clickedCoord.lng) * 10}
                cy={latToY(clickedCoord.lat) * 7}
                r="6"
                fill="#10b981"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {/* Clicked Pinpoint Action HUD */}
        {clickedCoord && (
          <div className="absolute top-12 left-4 z-30 bg-slate-900/95 border border-emerald-500/80 rounded-xl p-3 shadow-2xl backdrop-blur-md max-w-xs text-xs animate-in fade-in">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-800">
              <span className="font-bold text-white flex items-center gap-1.5 font-mono-tech">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Sampled Map Point
              </span>
              <button
                onClick={() => setClickedCoord(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <p className="text-[11px] font-mono-tech text-slate-300">
              Coordinates: <strong>{clickedCoord.lat}°N, {clickedCoord.lng}°E</strong>
            </p>
            {onOpenAddLocationModal && (
              <button
                onClick={() => {
                  if (onSampleCoordinatesForAnalysis) {
                    onSampleCoordinatesForAnalysis(clickedCoord);
                  }
                  onOpenAddLocationModal();
                }}
                className="mt-2 w-full py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-1 shadow cursor-pointer transition-all"
              >
                <Sparkles className="w-3 h-3" />
                <span>Analyse This Area</span>
              </button>
            )}
          </div>
        )}

        {/* Selected Sector Floating Quick Inspector */}
        <div className="absolute bottom-4 left-4 bg-slate-900/95 border border-slate-700/80 rounded-xl p-3 shadow-2xl backdrop-blur-md max-w-sm text-xs z-20">
          <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-slate-800">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  selectedSector.status === 'CRITICAL'
                    ? 'bg-rose-500 animate-pulse'
                    : selectedSector.status === 'HIGH'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
              {selectedSector.name}
            </span>
            <span
              className={`text-[10px] font-mono-tech px-1.5 py-0.5 rounded font-bold ${
                selectedSector.status === 'CRITICAL'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              {selectedSector.status} RISK
            </span>
          </div>

          <div className="space-y-1 text-slate-300">
            <p className="text-[11px] text-slate-400">
              <strong className="text-slate-200">State:</strong> {selectedSector.state} •{' '}
              <strong className="text-slate-200">Corridor:</strong> {selectedSector.corridor}
            </p>
            <div className="grid grid-cols-3 gap-1 font-mono-tech text-[10px] bg-slate-950/60 p-1.5 rounded border border-slate-800/80 mt-1">
              <div>
                <span className="text-slate-500 block">RAIN 24H</span>
                <span className="text-amber-400 font-bold">{selectedSector.rainfall24hMm} mm</span>
              </div>
              <div>
                <span className="text-slate-500 block">SLOPE</span>
                <span>{selectedSector.slopeAngleDeg}°</span>
              </div>
              <div>
                <span className="text-slate-500 block">FACTOR OF SAFETY</span>
                <span className={selectedSector.factorOfSafety < 1 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                  {selectedSector.factorOfSafety}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 pt-1">
              <strong className="text-slate-200">Evac Zone:</strong> {selectedSector.affectedVillages.slice(0, 3).join(', ')} (
              {selectedSector.vulnerablePopulation.toLocaleString()} residents)
            </p>
          </div>
        </div>

        {/* Hovered Highway Tooltip */}
        {hoveredRoad && (
          <div className="absolute top-4 left-4 bg-slate-950/95 border border-amber-500/60 rounded-lg p-2.5 shadow-xl text-xs z-30 max-w-xs pointer-events-none">
            <p className="font-bold text-amber-300">{hoveredRoad.highwayCode}: {hoveredRoad.name}</p>
            <p className="text-[11px] text-slate-300 mt-0.5">{roadStretch(hoveredRoad)}</p>
            <p className="text-[11px] text-rose-400 font-semibold mt-1">Status: {hoveredRoad.status}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Alt: {hoveredRoad.alternateRoute}</p>
          </div>
        )}

        {/* Legend strip on top right */}
        <div className="absolute top-4 right-4 bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 shadow-lg backdrop-blur-md text-[11px] space-y-1 font-mono-tech z-20">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Hazard Severity
          </div>
          <div className="flex items-center gap-2 text-rose-400">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span>Critical Slip Zone (FoS &lt; 1.0)</span>
          </div>
          <div className="flex items-center gap-2 text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>High Risk Warning (FoS 1.0 - 1.25)</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Stable Baseline (FoS &gt; 1.5)</span>
          </div>
          <div className="flex items-center gap-2 text-cyan-400 pt-1 border-t border-slate-800">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span>Citizen Hazard Incident</span>
          </div>
        </div>
      </div>
    </div>
  );
};

function roadStretch(road: AffectedRoad) {
  return road.stretch;
}
