import React, { useState } from 'react';
import {
  Bell,
  Smartphone,
  Radio,
  Share2,
  Volume2,
  VolumeX,
  Languages,
  CheckCircle,
  WifiOff,
  AlertOctagon,
  Send,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { SectorData, SupportedLanguage } from '../types';

interface EmergencyAlertPanelProps {
  sector: SectorData;
  riskScore: number;
  threatLevel: string;
}

const MULTILINGUAL_TEMPLATES: Record<
  SupportedLanguage,
  { name: string; title: string; body: string; evacOrder: string; source: string }
> = {
  en: {
    name: 'English',
    title: 'RED ALERT: IMMINENT LANDSLIDE HAZARD',
    body: 'Continuous rainfall has triggered critical slope instability. Severe mudflow and rockfall expected along corridor. Halt travel immediately.',
    evacOrder: 'Mandatory evacuation active for downslope villages within 2.5 km. Move to designated school storm shelters.',
    source: 'NDMA & State Disaster Management Authority',
  },
  hi: {
    name: 'हिन्दी (Hindi)',
    title: 'रेड अलर्ट: आसन्न भूस्खलन चेतावनी',
    body: 'लगातार बारिश के कारण पहाड़ी ढलानों पर भारी भूस्खलन और मलबा गिरने का गंभीर खतरा है। राष्ट्रीय राजमार्ग पर यात्रा तत्काल स्थगित करें।',
    evacOrder: 'ढलान के नीचे स्थित गांवों के लिए तत्काल निकासी आदेश जारी। निकटतम राहत शिविर में शरण लें।',
    source: 'राष्ट्रीय आपदा प्रबंधन प्राधिकरण (NDMA)',
  },
  as: {
    name: 'অসমীয়া (Assamese)',
    title: 'ৰঙা সতৰ্কবাণী: ভূমিস্খলনৰ গুৰুতৰ বিপদ',
    body: 'ধাৰাবাহিক বৰষুণৰ ফলত পাহাৰীয়া অঞ্চলত ভূমিস্খলন আৰু শিল খহি পৰাৰ প্ৰবল সম্ভাৱনা। পথ যাতায়ত তৎকালীনভাৱে বন্ধ ৰাখক।',
    evacOrder: 'নামনি অঞ্চলৰ গাঁওসমূহৰ বাবে স্থানান্তৰ নিৰ্দেশনা কাৰ্যকৰী কৰা হৈছে। সুৰক্ষিত আশ্ৰয়স্থললৈ যাওক।',
    source: 'অসম ৰাজ্যিক দুৰ্যোগ ব্যৱস্থাপনা প্ৰাধিকৰণ (ASDMA)',
  },
  bn: {
    name: 'বাংলা (Bengali)',
    title: 'রেড অ্যালার্ট: মারাত্মক ভূমিধস সতর্কতা',
    body: 'টানা ভারী বৃষ্টির কারণে পাহাড়ের ঢাল ধসে পড়ার তীব্র আশঙ্কা। পাহাড়ী মহাসড়কে সব ধরনের যানবাহন চলাচল অবিলম্বে বন্ধ করার নির্দেশ দেওয়া হচ্ছে।',
    evacOrder: 'বিপদাপন্ন গ্রামবাসীদের অবিলম্বে নিকটবর্তী দুর্যোগ আশ্রয়কেন্দ্রে সরে যাওয়ার নির্দেশ দেওয়া হচ্ছে।',
    source: 'ত্রিপুরা ও উত্তর-পূর্ব দুর্যোগ ব্যবস্থাপনা বিভাগ',
  },
  lus: {
    name: 'Mizo ṭawng',
    title: 'HRILHLAWKNA SEN: LEIMIN DANGCHENG HLIAU HLIAU',
    body: 'Ruah sur nasat avangin tlangpang a tawlh thut thei. Kawngpui kal chu chawlhtir nghal a ni. Lo fimkhur hle rawh u.',
    evacOrder: 'Khaw chhunga awmte chu hmun him (Community Hall / Biak In) pan tura hriattir an ni.',
    source: 'Mizoram State Disaster Management Authority (MSDMA)',
  },
  ne: {
    name: 'नेपाली (Nepali)',
    title: 'रातो चेतावनी: तत्काल पहिरोको जोखिम',
    body: 'लगातार परेको वर्षाका कारण डाँडाको भिरालो भाग कमजोर भएको छ। राष्ट्रिय राजमार्गमा यात्रा तुरुन्तै रोक्नुहोस्।',
    evacOrder: 'पहिरोको जोखिममा परेका गाउँलेहरूलाई तुरुन्तै सुरक्षित विद्यालय आश्रयस्थलमा सर्न आग्रह गरिन्छ।',
    source: 'सिक्किम राज्य विपद् व्यवस्थापन प्राधिकरण (SSDMA)',
  },
};

export const EmergencyAlertPanel: React.FC<EmergencyAlertPanelProps> = ({
  sector,
  riskScore,
  threatLevel,
}) => {
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>('en');
  const [activeChannel, setActiveChannel] = useState<'cell_broadcast' | 'sms' | 'siren' | 'whatsapp'>('cell_broadcast');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSent, setBroadcastSent] = useState(false);
  const [isOfflineReady, setIsOfflineReady] = useState(true);

  const currentTemplate = MULTILINGUAL_TEMPLATES[selectedLang];

  const handleTriggerBroadcast = () => {
    setIsBroadcasting(true);
    setTimeout(() => {
      setIsBroadcasting(false);
      setBroadcastSent(true);
      setTimeout(() => setBroadcastSent(false), 5000);
    }, 1200);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-900/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-rose-400 animate-pulse" />
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              Multilingual Emergency Broadcast System (CAP Protocol)
            </h3>
            <p className="text-[11px] font-mono-tech text-slate-400">
              Common Alerting Protocol (ITU-T X.1303) • Cell Broadcast & Mesh Relay
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 px-2 py-1 rounded-lg">
            <Languages className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value as SupportedLanguage)}
              className="bg-transparent text-xs font-mono-tech text-emerald-400 focus:outline-none cursor-pointer"
            >
              {Object.entries(MULTILINGUAL_TEMPLATES).map(([key, item]) => (
                <option key={key} value={key} className="bg-slate-900 text-white">
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <span className="text-[10px] font-mono-tech px-2 py-1 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 flex items-center gap-1">
            <CheckCircle className="w-3 h-3 text-emerald-400" /> Offline Cached
          </span>
        </div>
      </div>

      <div className="flex-1 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 overflow-y-auto">
        {/* Left Column: Simulated Device Display (Phone mockup) (col-span-6) */}
        <div className="md:col-span-6 flex flex-col items-center justify-center p-2">
          {/* Mobile Handset Mockup Frame */}
          <div className="w-full max-w-[300px] rounded-[36px] border-4 border-slate-700 bg-slate-950 p-3 shadow-2xl relative overflow-hidden">
            {/* Speaker notch */}
            <div className="w-20 h-3.5 bg-slate-800 rounded-full mx-auto mb-3" />

            {/* Simulated Lockscreen Alert Notification */}
            <div className="bg-rose-950/90 border border-rose-600/80 rounded-2xl p-3.5 text-white shadow-xl space-y-2">
              <div className="flex items-center justify-between text-[11px] text-rose-300 font-mono-tech">
                <span className="flex items-center gap-1">
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                  EMERGENCY BROADCAST
                </span>
                <span>Now</span>
              </div>

              <h4 className="text-xs font-bold leading-tight text-rose-100">
                {currentTemplate.title}
              </h4>

              <p className="text-[11px] text-rose-200 leading-snug">
                {currentTemplate.body}
              </p>

              <div className="p-2 rounded bg-rose-900/60 border border-rose-700/60 text-[10px] text-rose-100 font-mono-tech">
                <strong>EVACUATION:</strong> {currentTemplate.evacOrder}
              </div>

              <div className="text-[9px] text-rose-300/80 pt-1 border-t border-rose-800/80 flex items-center justify-between">
                <span>{currentTemplate.source}</span>
                <span className="font-mono-tech font-bold">SECTOR: {sector.name.split(' ')[0]}</span>
              </div>
            </div>

            {/* Handset Home Bar */}
            <div className="w-28 h-1 bg-slate-600 rounded-full mx-auto mt-6" />
          </div>
        </div>

        {/* Right Column: Dispatch Controls & Multi-Channel Broadcast (col-span-6) */}
        <div className="md:col-span-6 flex flex-col justify-between space-y-3">
          {/* Broadcast Channels Selector */}
          <div className="space-y-2">
            <span className="text-xs font-mono-tech uppercase text-slate-400 font-semibold block">
              Dissemination Infrastructure
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => setActiveChannel('cell_broadcast')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  activeChannel === 'cell_broadcast'
                    ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Radio className="w-4 h-4 text-rose-400" />
                <div>
                  <div className="font-semibold">Cell Broadcast (CBE)</div>
                  <div className="text-[10px] text-slate-500">All BTS Mobile Towers</div>
                </div>
              </button>

              <button
                onClick={() => setActiveChannel('sms')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  activeChannel === 'sms'
                    ? 'bg-amber-950/60 border-amber-500 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="font-semibold">SMS Geo-Blast</div>
                  <div className="text-[10px] text-slate-500">Registered Residents</div>
                </div>
              </button>

              <button
                onClick={() => setActiveChannel('whatsapp')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  activeChannel === 'whatsapp'
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="font-semibold">WhatsApp Beacon</div>
                  <div className="text-[10px] text-slate-500">Village Nodal Headmen</div>
                </div>
              </button>

              <button
                onClick={() => setActiveChannel('siren')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  activeChannel === 'siren'
                    ? 'bg-cyan-950/60 border-cyan-500 text-cyan-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Volume2 className="w-4 h-4 text-cyan-400" />
                <div>
                  <div className="font-semibold">Acoustic Siren Net</div>
                  <div className="text-[10px] text-slate-500">High-Decibel Klaxons</div>
                </div>
              </button>
            </div>
          </div>

          {/* Sector Evacuation Summary Box */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5 font-mono-tech">
            <div className="flex justify-between text-slate-400">
              <span>TARGET POPULATION:</span>
              <strong className="text-white">{sector.vulnerablePopulation.toLocaleString()} Residents</strong>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>ACTIVE CORRIDOR:</span>
              <strong className="text-amber-400">{sector.corridor}</strong>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>VILLAGES IN EVACUATION CONE:</span>
              <strong className="text-cyan-400">{sector.affectedVillages.length} Habitats</strong>
            </div>
          </div>

          {/* Broadcast Trigger Button */}
          <button
            onClick={handleTriggerBroadcast}
            disabled={isBroadcasting}
            className={`w-full py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 transition-all ${
              broadcastSent
                ? 'bg-emerald-600 text-white'
                : 'bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white'
            }`}
          >
            {broadcastSent ? (
              <>
                <CheckCircle className="w-4 h-4 text-white" />
                BROADCAST SENT TO {sector.vulnerablePopulation.toLocaleString()} CITIZENS
              </>
            ) : isBroadcasting ? (
              <>
                <Radio className="w-4 h-4 animate-spin text-white" />
                TRANSMITTING CELL BROADCAST (CBE PDU BURST)...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 text-white" />
                TRIGGER EMERGENCY BROADCAST TO SECTOR
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
