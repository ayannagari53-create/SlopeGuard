import React, { useState, useRef } from 'react';
import {
  X,
  Camera,
  Upload,
  Sparkles,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  FileImage,
  RefreshCw,
  Shield,
  Send,
} from 'lucide-react';
import { CitizenReport, SectorData } from '../types';

interface CitizenReportingModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectors: SectorData[];
  selectedSector: SectorData;
  onSubmitReport: (report: CitizenReport) => void;
}

const PRESET_SAMPLE_PHOTOS = [
  {
    title: 'NH-10 Crown Tension Crack',
    url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80',
    notes: 'Longitudinal shear fissure spreading across road shoulder near culvert.',
  },
  {
    title: 'Pagla Pahar Boulder Rockfall',
    url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=600&q=80',
    notes: 'Large dislodged boulders blocking northbound lane after continuous rain.',
  },
  {
    title: 'Hillside Drainage Subsidence',
    url: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?auto=format&fit=crop&w=600&q=80',
    notes: 'Retaining breast wall bulging forward with active water seepage.',
  },
];

export const CitizenReportingModal: React.FC<CitizenReportingModalProps> = ({
  isOpen,
  onClose,
  sectors,
  selectedSector,
  onSubmitReport,
}) => {
  const [selectedSectorId, setSelectedSectorId] = useState(selectedSector.id);
  const [locationName, setLocationName] = useState(selectedSector.corridor);
  const [reporterName, setReporterName] = useState('Citizen Observer');
  const [reporterPhone, setReporterPhone] = useState('+91 98452 11094');
  const [notes, setNotes] = useState('');
  const [imagePreview, setImagePreview] = useState<string>(PRESET_SAMPLE_PHOTOS[0].url);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      setAiResult(null); // reset analysis on new image
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (preset: (typeof PRESET_SAMPLE_PHOTOS)[0]) => {
    setImagePreview(preset.url);
    setNotes(preset.notes);
    setAiResult(null);
  };

  const handleAnalyzeWithGemini = async () => {
    setIsAnalyzing(true);
    try {
      const currentSector = sectors.find((s) => s.id === selectedSectorId) || selectedSector;
      const res = await fetch('/api/gemini/analyze-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePreview,
          notes: notes || 'Road crack and slope failure observed by citizen',
          locationName: locationName || currentSector.name,
          coordinates: { lat: currentSector.lat, lng: currentSector.lng },
        }),
      });

      const data = await res.json();
      if (data.analysis) {
        setAiResult(data.analysis);
      }
    } catch (err) {
      console.error('AI Analysis failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentSector = sectors.find((s) => s.id === selectedSectorId) || selectedSector;

    const newReport: CitizenReport = {
      id: `rep-${Date.now().toString().slice(-4)}`,
      reportedAt: 'Just now',
      locationName: locationName || currentSector.corridor,
      sectorId: selectedSectorId,
      lat: currentSector.lat + (Math.random() - 0.5) * 0.02,
      lng: currentSector.lng + (Math.random() - 0.5) * 0.02,
      reporterName: reporterName || 'Anonymous Citizen',
      reporterPhone: reporterPhone || '+91 9XXXX XXXXX',
      notes: notes || 'Citizen ground crack report',
      imageUrl: imagePreview,
      hazardType: aiResult ? aiResult.failureType : 'Visual Ground Crack / Slope Displacement',
      severity: aiResult ? (aiResult.hazardLevel as any) : 'HIGH',
      status: 'CONFIRMED',
      aiAnalysis: aiResult || undefined,
    };

    onSubmitReport(newReport);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                Citizen Landslide & Crack Reporting Portal
              </h3>
              <p className="text-xs text-slate-400 font-mono-tech">
                Crowdsourced Field Telemetry • Gemini 3.8 Vision Validation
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Preset or Upload Photo Section */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono-tech">
              1. Photographic Evidence
            </label>

            <div className="flex flex-wrap gap-2 mb-2">
              <span className="text-xs text-slate-400 self-center">Presets:</span>
              {PRESET_SAMPLE_PHOTOS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`text-[11px] px-2.5 py-1 rounded-md border font-medium transition-all ${
                    imagePreview === preset.url
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {preset.title}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
              {/* Image Preview */}
              <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-900 flex items-center justify-center group">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Landslide report preview"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center p-4 text-slate-500">
                    <FileImage className="w-8 h-8 mx-auto mb-1 opacity-50" />
                    <p className="text-xs">No image selected</p>
                  </div>
                )}
              </div>

              {/* Upload Action */}
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-900/50 hover:bg-slate-900 text-xs font-medium text-slate-300 flex items-center justify-center gap-2 transition-all"
                >
                  <Upload className="w-4 h-4 text-emerald-400" />
                  Upload Local Photo (Drag & Drop)
                </button>

                {/* Gemini Vision Trigger */}
                <button
                  type="button"
                  onClick={handleAnalyzeWithGemini}
                  disabled={isAnalyzing}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-semibold text-white shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  <Sparkles className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  {isAnalyzing ? 'Gemini 3.8 Vision Inspecting...' : 'Analyze with Gemini Vision AI'}
                </button>
              </div>
            </div>
          </div>

          {/* AI Vision Results Display */}
          {aiResult && (
            <div className="bg-purple-950/20 border border-purple-800/60 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-bold text-purple-200 font-mono-tech uppercase">
                    Gemini Vision Geotechnical Verdict
                  </span>
                </div>
                <span
                  className={`text-[10px] font-mono-tech font-bold px-2 py-0.5 rounded border ${
                    aiResult.hazardLevel === 'CRITICAL'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {aiResult.hazardLevel} SEVERITY ({aiResult.confidenceScore}%)
                </span>
              </div>

              <div className="text-xs text-slate-300 space-y-1">
                <p>
                  <strong className="text-white">Failure Type:</strong> {aiResult.failureType}
                </p>
                <p>
                  <strong className="text-white">Road Obstruction:</strong> {aiResult.roadObstructionPercent}% of corridor blocked
                </p>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden my-1">
                  <div
                    className="bg-rose-500 h-full rounded-full"
                    style={{ width: `${aiResult.roadObstructionPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">{aiResult.immediateRiskSummary}</p>
                <p className="text-[11px] text-emerald-300 font-mono-tech">
                  <strong>Recommended Action:</strong> {aiResult.recommendedAction}
                </p>
              </div>
            </div>
          )}

          {/* Location & Sector Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 font-mono-tech">
                Sector Corridor
              </label>
              <select
                value={selectedSectorId}
                onChange={(e) => {
                  setSelectedSectorId(e.target.value);
                  const sec = sectors.find((s) => s.id === e.target.value);
                  if (sec) setLocationName(sec.corridor);
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.state})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 font-mono-tech">
                Specific Landmark / Road Kilometer
              </label>
              <input
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. Km 31.4 near culvert #4"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          {/* Observations and Reporter Details */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-mono-tech">
              Field Observations / Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe road fissures, sound of rolling rocks, muddy groundwater discharge..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 font-mono-tech">
                Reporter Name
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 font-mono-tech">
                Phone Number (for SMS confirmation)
              </label>
              <input
                type="text"
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow-lg flex items-center gap-2 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              Submit to Live Emergency Map
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
