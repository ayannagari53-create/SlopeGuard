export type ThreatLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface SectorData {
  id: string;
  name: string;
  state: string;
  corridor: string;
  lat: number;
  lng: number;
  elevationMeters: number;
  slopeAngleDeg: number;
  rainfall24hMm: number;
  rainfall72hMm: number;
  soilMoisturePercent: number;
  porePressureKPa: number;
  displacementMmDay: number;
  rockType: string;
  historicalIncidents: number;
  affectedVillages: string[];
  vulnerablePopulation: number;
  status: ThreatLevel;
  factorOfSafety: number;
  lastUpdated: string;
}

export interface SensorNode {
  id: string;
  sectorId: string;
  name: string;
  type: 'PIEZOMETER' | 'INCLINOMETER' | 'GEOPHONE' | 'RAIN_GAUGE' | 'TILT_METER';
  value: string;
  unit: string;
  status: 'ONLINE' | 'WARNING' | 'CRITICAL' | 'OFFLINE';
  battery: number;
  depthMeters?: number;
  coords: { x: number; y: number; z: number };
}

export interface AffectedRoad {
  id: string;
  highwayCode: string;
  name: string;
  stretch: string;
  state: string;
  status: 'CLEAR' | 'CAUTION' | 'RESTRICTED' | 'BLOCKED';
  clearanceEtaHours?: number;
  alternateRoute: string;
  detourKm: number;
}

export interface CitizenReport {
  id: string;
  reportedAt: string;
  locationName: string;
  sectorId: string;
  lat: number;
  lng: number;
  reporterName: string;
  reporterPhone: string;
  notes: string;
  imageUrl?: string;
  hazardType: string;
  severity: ThreatLevel;
  status: 'VERIFYING' | 'CONFIRMED' | 'DISPATCHED' | 'MITIGATED';
  aiAnalysis?: {
    hazardLevel: string;
    failureType: string;
    confidenceScore: number;
    roadObstructionPercent: number;
    observedAnomalies: string[];
    immediateRiskSummary: string;
    recommendedAction: string;
  };
}

export interface CloudSiemEvent {
  id: string;
  timestamp: string;
  sector: string;
  source: string;
  eventType: string;
  severity: 'INFO' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'QUEUED' | 'ANALYZED' | 'TRIAGED' | 'ESCALATED_NDRF';
  payloadSummary: string;
  incidentRef?: string;
}

export type SupportedLanguage = 'en' | 'hi' | 'as' | 'bn' | 'lus' | 'ne';
