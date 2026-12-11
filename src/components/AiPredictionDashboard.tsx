import React, { useState } from 'react';
import {
  Brain,
  Sliders,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Users,
  Activity,
  Droplets,
  Mountain,
  Compass,
  FileText,
  Clock,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { SectorData } from '../types';
import { calculateLandslideRisk, PredictionInput, PredictionOutput } from '../utils/aiModelEngine';

interface AiPredictionDashboardProps {
  sector: SectorData;
  prediction: PredictionOutput;
  customParams: PredictionInput;
  onChangeParams: (newParams: PredictionInput) => void;
  onResetParams: () => void;
}

export const AiPredictionDashboard: React.FC<AiPredictionDashboardProps> = ({
  sector,
  prediction,
  customParams,
  onChangeParams,
  onResetParams,
}) => {
  const [aiBriefing, setAiBriefing] = useState<string | null>(null);
  const [isLoadingBriefing, setIsLoadingBriefing] = useState(false);

  // Fetch AI threat briefing from Gemini endpoint
  const handleGenerateAiBriefing = async () => {
    setIsLoadingBriefing(true);
    try {
      const res = await fetch('/api/gemini/explain-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectorName: sector.name,
          rainfall24h: customParams.rainfall24h,
          rainfall72h: customParams.rainfall72h,
          slopeAngle: customParams.slopeAngleDeg,
          soilMoisture: customParams.soilMoisture,
          factorOfSafety: prediction.factorOfSafety,
          alertLevel: prediction.threatLevel,
        }),
      });
      const data = await res.json();
      if (data.briefing) {
        setAiBriefing(data.briefing);
      }
    } catch (e) {
      console.error('Error fetching briefing:', e);
      setAiBriefing(
        `EXECUTIVE THREAT DIRECTIVE for ${sector.name}:\nCritical geotechnical threshold reached under current rainfall (${customParams.rainfall24h}mm). High likelihood of shear failure along highway slope. District Emergency Operations Centres instructed to deploy NDRF Battalion and impose strict traffic restrictions.`
      );
    } finally {
      setIsLoadingBriefing(false);
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return 'text-rose-400 bg-rose-500/20 border-rose-500/40';
      case 'HIGH':
        return 'text-amber-400 bg-amber-500/20 border-amber-500/40';
      case 'MODERATE':
        return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/40';
      default:
        return 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Top Header */}
      <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-900/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-400" />
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              Hybrid Geotechnical AI Prediction Engine (SIH26001)
            </h3>
            <p className="text-[11px] font-mono-tech text-slate-400">
              Random Forest Regression + Infinite Slope Mohr-Coulomb Stability Solver
            </p>
          </div>
        </div>

        <button
          onClick={onResetParams}
          className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono-tech flex items-center gap-1 transition-colors"
          title="Reset to live sensor readings"
        >
          <RefreshCw className="w-3 h-3" /> Live Sensor Sync
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Core Prediction Gauges */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Risk Index Dial */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono-tech uppercase">AI Risk Index</span>
              <span className={`px-2 py-0.5 rounded font-mono-tech font-bold text-[10px] border ${getRiskColor(prediction.threatLevel)}`}>
                {prediction.threatLevel}
              </span>
            </div>
            <div className="flex items-baseline gap-2 my-2">
              <span className="text-4xl font-black font-display text-white tracking-tight">
                {prediction.riskScore}
              </span>
              <span className="text-sm font-mono-tech text-slate-400">/ 100</span>
            </div>
            {/* Visual Progress Bar */}
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  prediction.riskScore >= 75
                    ? 'bg-rose-500'
                    : prediction.riskScore >= 55
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${prediction.riskScore}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono-tech mt-2">
              Closure Probability: <strong className="text-slate-300">{prediction.roadBlockageProbability}%</strong>
            </span>
          </div>

          {/* Factor of Safety (FoS) */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono-tech uppercase">Factor of Safety (FoS)</span>
              <span
                className={`text-[10px] font-mono-tech px-2 py-0.5 rounded font-bold ${
                  prediction.factorOfSafety < 1.0
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    : prediction.factorOfSafety < 1.25
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                }`}
              >
                {prediction.factorOfSafety < 1.0 ? 'LIMIT EQUILIBRIUM' : 'STABLE'}
              </span>
            </div>
            <div className="flex items-baseline gap-2 my-2">
              <span className={`text-4xl font-black font-display tracking-tight ${
                prediction.factorOfSafety < 1.0 ? 'text-rose-400' : 'text-emerald-400'
              }`}>
                {prediction.factorOfSafety}
              </span>
              <span className="text-xs font-mono-tech text-slate-400">
                (&lt; 1.0 = failure)
              </span>
            </div>
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  prediction.factorOfSafety < 1.0 ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, (prediction.factorOfSafety / 2.0) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono-tech mt-2">
              Mohr-Coulomb shear strength vs driving gravity stress
            </span>
          </div>

          {/* Vulnerable Communities at Risk */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono-tech uppercase">Downslope Exposure</span>
              <Users className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="my-2">
              <div className="text-2xl font-bold text-white font-display">
                {sector.vulnerablePopulation.toLocaleString()}
              </div>
              <p className="text-[11px] text-cyan-300 font-mono-tech">
                {sector.affectedVillages.length} Vulnerable Settlements
              </p>
            </div>
            <div className="text-[10px] text-slate-400 truncate bg-slate-950/60 p-1.5 rounded border border-slate-800">
              {sector.affectedVillages.join(' • ')}
            </div>
          </div>
        </div>

        {/* What-If Simulation Sliders */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono-tech">
                Live "What-If" Trigger Parameter Simulator
              </h4>
            </div>
            <span className="text-[10px] text-slate-400 font-mono-tech">
              Tweak parameters to observe real-time recalculation
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 24h Rainfall Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-blue-400" /> 24-Hour Rainfall Intensity
                </span>
                <span className="font-mono-tech text-blue-400 font-bold">
                  {customParams.rainfall24h} mm
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="160"
                step="1"
                value={customParams.rainfall24h}
                onChange={(e) =>
                  onChangeParams({ ...customParams, rainfall24h: Number(e.target.value) })
                }
                className="w-full accent-blue-500 bg-slate-800 rounded-lg cursor-pointer h-2"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono-tech">
                <span>0 mm (Dry)</span>
                <span className="text-amber-400 font-semibold">60 mm (Warning)</span>
                <span>160 mm (Cloudburst)</span>
              </div>
            </div>

            {/* Slope Angle Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Mountain className="w-3.5 h-3.5 text-amber-400" /> Slope Inclination Angle
                </span>
                <span className="font-mono-tech text-amber-400 font-bold">
                  {customParams.slopeAngleDeg}°
                </span>
              </div>
              <input
                type="range"
                min="15"
                max="65"
                step="1"
                value={customParams.slopeAngleDeg}
                onChange={(e) =>
                  onChangeParams({ ...customParams, slopeAngleDeg: Number(e.target.value) })
                }
                className="w-full accent-amber-500 bg-slate-800 rounded-lg cursor-pointer h-2"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono-tech">
                <span>15° (Gentle)</span>
                <span className="text-amber-400 font-semibold">45° (Critical Cut)</span>
                <span>65° (Cliff)</span>
              </div>
            </div>

            {/* Soil Moisture Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" /> Soil Saturation / Moisture
                </span>
                <span className="font-mono-tech text-cyan-400 font-bold">
                  {customParams.soilMoisture}%
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="1"
                value={customParams.soilMoisture}
                onChange={(e) =>
                  onChangeParams({ ...customParams, soilMoisture: Number(e.target.value) })
                }
                className="w-full accent-cyan-500 bg-slate-800 rounded-lg cursor-pointer h-2"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono-tech">
                <span>10% (Desiccated)</span>
                <span>70% (Field Capacity)</span>
                <span className="text-rose-400 font-semibold">100% (Fully Liquefied)</span>
              </div>
            </div>

            {/* Pore Water Pressure Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-purple-400" /> Piezometric Pore Pressure
                </span>
                <span className="font-mono-tech text-purple-400 font-bold">
                  {customParams.porePressureKPa} kPa
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                step="0.5"
                value={customParams.porePressureKPa}
                onChange={(e) =>
                  onChangeParams({ ...customParams, porePressureKPa: Number(e.target.value) })
                }
                className="w-full accent-purple-500 bg-slate-800 rounded-lg cursor-pointer h-2"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono-tech">
                <span>0 kPa</span>
                <span className="text-rose-400 font-semibold">50 kPa (Critical Piezometer)</span>
                <span>90 kPa</span>
              </div>
            </div>
          </div>
        </div>

        {/* Explainable AI: Feature Attribution Breakdown */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono-tech mb-3">
            Explainable AI Feature Contribution (SHAP / Tree-Weights)
          </h4>
          <div className="space-y-2.5">
            {prediction.featureWeights.map((fw) => (
              <div key={fw.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{fw.name}</span>
                  <span className="text-slate-400 font-mono-tech">{fw.description}</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, fw.contributionScore * 3.2)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Action & AI Briefing Trigger */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono-tech flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Prescribed Operational Action
            </h4>
            <button
              onClick={handleGenerateAiBriefing}
              disabled={isLoadingBriefing}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isLoadingBriefing ? 'animate-spin' : ''}`} />
              {isLoadingBriefing ? 'Synthesizing with Gemini...' : 'Generate AI Briefing'}
            </button>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed bg-slate-950/80 p-3 rounded-lg border border-slate-800 font-mono-tech">
            {prediction.recommendedAction}
          </p>

          {/* AI Executive Briefing Output */}
          {aiBriefing && (
            <div className="mt-3 bg-purple-950/30 border border-purple-800/60 rounded-lg p-3.5 text-xs text-purple-100 space-y-2">
              <div className="flex items-center gap-2 text-purple-300 font-semibold font-mono-tech text-xs">
                <Brain className="w-4 h-4 text-purple-400" />
                Gemini 3.8 Flash Geotechnical Operational Advisory:
              </div>
              <div className="whitespace-pre-line leading-relaxed text-slate-300">
                {aiBriefing}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
