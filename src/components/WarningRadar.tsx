import React, { useState, useEffect, useRef } from 'react';
import { Radio, AlertOctagon, Volume2, VolumeX, ShieldAlert, Navigation, Compass, Wind } from 'lucide-react';
import { SectorData } from '../types';

interface WarningRadarProps {
  sectors: SectorData[];
  selectedSector: SectorData;
  onSelectSector: (sector: SectorData) => void;
}

export const WarningRadar: React.FC<WarningRadarProps> = ({
  sectors,
  selectedSector,
  onSelectSector,
}) => {
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [radarZoom, setRadarZoom] = useState<'100KM' | '150KM' | '200KM'>('150KM');
  const [activeTab, setActiveTab] = useState<'radar' | 'vectors'>('radar');
  const [hoveredBlip, setHoveredBlip] = useState<SectorData | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastBeepTimeRef = useRef(0);

  // Play synthesized radar beep when scanning over critical sectors
  const playRadarBeep = (isCritical: boolean) => {
    if (!audioEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;
      if (now - lastBeepTimeRef.current < 1.2) return; // throttle
      lastBeepTimeRef.current = now;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isCritical ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(isCritical ? 880 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(isCritical ? 440 : 270, now + 0.15);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.19);
    } catch (e) {
      console.warn('AudioContext error:', e);
    }
  };

  // Convert real lat/long relative to central Guwahati (Lat 26.14, Lng 91.73) to polar coordinates
  const centerLat = 26.14;
  const centerLng = 91.73;

  const radarRangeKm = radarZoom === '100KM' ? 100 : radarZoom === '150KM' ? 150 : 200;

  const getBlipCoordinates = (sector: SectorData) => {
    // 1 deg lat ~ 111 km, 1 deg lng ~ 100 km
    const dLatKm = (sector.lat - centerLat) * 111;
    const dLngKm = (sector.lng - centerLng) * 100;
    const distKm = Math.sqrt(dLatKm * dLatKm + dLngKm * dLngKm);
    const bearingRad = Math.atan2(dLngKm, dLatKm); // 0 is North, positive clockwise
    const bearingDeg = ((bearingRad * 180) / Math.PI + 360) % 360;

    // Scale to radar radius percentage (0 to 45% of container)
    const normalizedDist = Math.min(1, distKm / radarRangeKm);
    const rPercent = normalizedDist * 44; // 44% max from center (so 88% diameter inside box)

    // X and Y relative to 50% center
    const x = 50 + rPercent * Math.sin(bearingRad);
    const y = 50 - rPercent * Math.cos(bearingRad);

    return { x, y, distKm: Math.round(distKm), bearingDeg: Math.round(bearingDeg) };
  };

  // Radar sweep sound trigger effect
  useEffect(() => {
    if (!audioEnabled) return;
    const interval = setInterval(() => {
      const hasCritical = sectors.some((s) => s.status === 'CRITICAL');
      playRadarBeep(hasCritical);
    }, 4000);
    return () => clearInterval(interval);
  }, [audioEnabled, sectors]);

  return (
    <div className="flex flex-col h-full bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Radio className="w-5 h-5 text-emerald-400" />
            <div className="absolute -inset-1 rounded-full bg-emerald-500/30 animate-ping-slow" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
              NER Early Warning Radar (Doppler & InSAR Telemetry)
            </h3>
            <p className="text-[11px] font-mono-tech text-slate-400">
              Coverage: North-Eastern Trans-Himalayan Arc • Sweep: 4.0s
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Audio Synthesizer toggle */}
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className={`px-2 py-1 rounded text-xs font-mono-tech flex items-center gap-1.5 transition-colors border ${
              audioEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : 'bg-slate-800/80 text-slate-400 border-slate-700'
            }`}
            title="Toggle Tactical Radar Acoustic Pings"
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{audioEnabled ? 'PINGS ON' : 'MUTED'}</span>
          </button>

          {/* Zoom Level */}
          <div className="flex bg-slate-900 rounded border border-slate-700 p-0.5 text-[11px] font-mono-tech">
            {(['100KM', '150KM', '200KM'] as const).map((z) => (
              <button
                key={z}
                onClick={() => setRadarZoom(z)}
                className={`px-2 py-0.5 rounded transition-all ${
                  radarZoom === z
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {z}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Radar Screen & Threat Vector Panel */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 p-3 gap-3 overflow-hidden">
        {/* Radar Circular Visualizer (col-span-7) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center relative min-h-[340px] bg-slate-900/60 rounded-lg border border-slate-800/80 p-2">
          {/* Radar Frame */}
          <div className="relative w-full max-w-[340px] aspect-square rounded-full border-2 border-emerald-500/40 bg-slate-950 shadow-[0_0_40px_rgba(16,185,129,0.15)] flex items-center justify-center overflow-hidden">
            {/* Range Rings */}
            <div className="absolute inset-[15%] rounded-full border border-emerald-500/20 border-dashed pointer-events-none" />
            <div className="absolute inset-[30%] rounded-full border border-emerald-500/25 pointer-events-none" />
            <div className="absolute inset-[45%] rounded-full border border-emerald-500/30 border-dashed pointer-events-none" />
            <div className="absolute inset-[60%] rounded-full border border-emerald-500/20 pointer-events-none" />

            {/* Crosshairs & Cardinal Degree Lines */}
            <div className="absolute w-full h-[1px] bg-emerald-500/25 pointer-events-none" />
            <div className="absolute h-full w-[1px] bg-emerald-500/25 pointer-events-none" />
            <div className="absolute w-full h-[1px] bg-emerald-500/15 rotate-45 pointer-events-none" />
            <div className="absolute w-full h-[1px] bg-emerald-500/15 -rotate-45 pointer-events-none" />

            {/* Rotating Radar Sweep Cone */}
            <div
              className="absolute inset-0 rounded-full animate-radar-sweep pointer-events-none"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(16,185,129,0.35) 0deg, rgba(16,185,129,0.08) 45deg, transparent 65deg, transparent 360deg)',
              }}
            />

            {/* Cardinal Markers */}
            <span className="absolute top-1 text-[10px] font-mono-tech text-emerald-400 font-bold">
              000° N
            </span>
            <span className="absolute bottom-1 text-[10px] font-mono-tech text-emerald-400/80">
              180° S
            </span>
            <span className="absolute right-1 text-[10px] font-mono-tech text-emerald-400/80">
              090° E
            </span>
            <span className="absolute left-1 text-[10px] font-mono-tech text-emerald-400/80">
              270° W
            </span>

            {/* Range Text Labels */}
            <span className="absolute right-4 top-1/2 -translate-y-4 text-[9px] font-mono-tech text-emerald-500/50">
              {radarRangeKm}km
            </span>
            <span className="absolute right-14 top-1/2 -translate-y-4 text-[9px] font-mono-tech text-emerald-500/50">
              {Math.round(radarRangeKm * 0.6)}km
            </span>

            {/* Center Origin (Guwahati Command HQ) */}
            <div className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-950 z-20" />
            <span className="absolute text-[8px] font-mono-tech text-emerald-300 mt-5 z-20 bg-slate-950/80 px-1 rounded">
              HQ GUW
            </span>

            {/* Sector Threat Blips */}
            {sectors.map((sector) => {
              const { x, y, distKm, bearingDeg } = getBlipCoordinates(sector);
              const isSelected = sector.id === selectedSector.id;
              const isCrit = sector.status === 'CRITICAL';
              const isHigh = sector.status === 'HIGH';

              const blipColor = isCrit
                ? 'bg-rose-500 text-rose-400 border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.9)]'
                : isHigh
                ? 'bg-amber-500 text-amber-400 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.8)]'
                : 'bg-emerald-500 text-emerald-400 border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.7)]';

              return (
                <div
                  key={sector.id}
                  onClick={() => onSelectSector(sector)}
                  onMouseEnter={() => setHoveredBlip(sector)}
                  onMouseLeave={() => setHoveredBlip(null)}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-30 group"
                >
                  {/* Outer pulsating ring for critical or selected */}
                  {(isCrit || isSelected) && (
                    <div
                      className={`absolute -inset-2 rounded-full border animate-ping-slow ${
                        isCrit ? 'border-rose-500/60' : 'border-emerald-400/60'
                      }`}
                    />
                  )}

                  {/* Core blip */}
                  <div
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-transform ${blipColor} ${
                      isSelected ? 'scale-125 ring-2 ring-white' : 'hover:scale-125'
                    }`}
                  />

                  {/* Micro label */}
                  <span className="absolute top-4 left-1/2 -translate-x-1/2 text-[9px] font-mono-tech font-bold px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 whitespace-nowrap text-slate-200 pointer-events-none group-hover:scale-105 transition-all">
                    {sector.name.split(' ')[0]} ({distKm}km)
                  </span>
                </div>
              );
            })}
          </div>

          {/* Hovered Blip Info Tooltip */}
          {hoveredBlip && (
            <div className="absolute bottom-2 left-2 right-2 bg-slate-950/95 border border-slate-700 rounded-lg p-2.5 text-xs shadow-xl backdrop-blur-md z-40 flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">{hoveredBlip.name}</p>
                <p className="text-[11px] text-slate-400 font-mono-tech">
                  {hoveredBlip.corridor} • Rain 24h: {hoveredBlip.rainfall24hMm}mm • FoS: {hoveredBlip.factorOfSafety}
                </p>
              </div>
              <span
                className={`text-[11px] font-mono-tech font-bold px-2 py-0.5 rounded ${
                  hoveredBlip.status === 'CRITICAL'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : hoveredBlip.status === 'HIGH'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}
              >
                {hoveredBlip.status} THREAT
              </span>
            </div>
          )}
        </div>

        {/* Predictive Threat Vector Log (col-span-5) */}
        <div className="lg:col-span-5 flex flex-col bg-slate-900/60 rounded-lg border border-slate-800/80 overflow-hidden">
          <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
            <span className="text-xs font-mono-tech text-slate-300 font-semibold uppercase flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              Active Radar Threat Vectors ({sectors.length})
            </span>
            <span className="text-[10px] font-mono-tech px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
              {sectors.filter((s) => s.status === 'CRITICAL').length} CRITICAL
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2 max-h-[300px]">
            {sectors.map((s) => {
              const { distKm, bearingDeg } = getBlipCoordinates(s);
              const isSelected = s.id === selectedSector.id;
              return (
                <div
                  key={s.id}
                  onClick={() => onSelectSector(s)}
                  className={`p-2.5 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800/90 border-emerald-500/70 shadow-md ring-1 ring-emerald-500/30'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5 truncate">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          s.status === 'CRITICAL'
                            ? 'bg-rose-500 animate-ping'
                            : s.status === 'HIGH'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                      {s.name}
                    </span>
                    <span
                      className={`text-[10px] font-mono-tech px-1.5 py-0.2 rounded font-bold ${
                        s.status === 'CRITICAL'
                          ? 'bg-rose-900/60 text-rose-300 border border-rose-700/60'
                          : s.status === 'HIGH'
                          ? 'bg-amber-900/60 text-amber-300 border border-amber-700/60'
                          : 'bg-emerald-900/60 text-emerald-300 border border-emerald-700/60'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1 text-[10px] font-mono-tech text-slate-400 mt-1 bg-slate-900/50 p-1.5 rounded">
                    <div>
                      <span className="text-slate-500 block">VECTOR</span>
                      <span>
                        {bearingDeg}° / {distKm}km
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">STRAIN</span>
                      <span className={s.displacementMmDay > 10 ? 'text-rose-400 font-bold' : ''}>
                        {s.displacementMmDay} mm/d
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">RAIN 24H</span>
                      <span className={s.rainfall24hMm > 70 ? 'text-amber-400 font-bold' : ''}>
                        {s.rainfall24hMm} mm
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                    <span className="truncate text-slate-400">{s.corridor}</span>
                    <span className="font-mono-tech text-slate-500 text-[10px]">
                      FoS: <strong className={s.factorOfSafety < 1 ? 'text-rose-400' : 'text-emerald-400'}>{s.factorOfSafety}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
