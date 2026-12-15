export type CompatibilityStatus =
  | "Confirmed"
  | "Very Likely"
  | "VIN / Option Verification Required"
  | "Generic E91 Match"
  | "Not Compatible";

export type VerificationStatus =
  | "VIN confirmed"
  | "Type-code confirmed"
  | "Cross-reference verified"
  | "Owner record"
  | "Not verified";

export type BuyGuidance = "Normally buy new" | "Used is often reasonable" | "Depends on condition";

export interface SourceReference {
  label: string;
  url: string;
  kind: "BMW" | "OEM manufacturer" | "Owner record" | "Supplier" | "Technical";
  checkedAt: string;
}

export interface OemReference {
  number: string;
  formatted: string;
  role: "previous" | "current" | "superseded" | "alternative";
  note?: string;
}

export interface AftermarketReference {
  manufacturer: string;
  partNumber: string;
  quality: "OE manufacturer" | "Premium aftermarket" | "Good aftermarket" | "Budget" | "Unknown";
  verification: VerificationStatus;
  note?: string;
}

export interface MeshTarget {
  meshId: string;
  regionId: string;
  camera: [number, number, number];
  target: [number, number, number];
}

export interface CatalogueReference {
  source: "RealOEM" | "BMW" | "BMW ETK-compatible";
  groupCode: string;
  groupName: string;
  diagramId?: string;
  diagramName?: string;
  diagramUrl: string;
  position?: string;
  verification: "Position verified" | "Catalogue group root" | "Not verified";
  note?: string;
}

export interface CatalogueGroup {
  code: string;
  name: string;
  url: string;
}

export interface SaRestrictions {
  requiresAll?: string[];
  requiresAny?: string[];
  excludes?: string[];
  note?: string;
}

export interface SaEvaluation {
  status: CompatibilityStatus;
  matched: string[];
  missing: string[];
  excludedPresent: string[];
  reason: string;
}

export interface PartComponent {
  id: string;
  name: string;
  description: string;
  system: string;
  assembly: string;
  subassembly?: string;
  location: string;
  position?: string;
  quantity: number | null;
  compatibility: CompatibilityStatus;
  compatibilityReason: string;
  engineCompatibility: string;
  transmissionCompatibility: string;
  productionCompatibility: string;
  optionRestrictions?: string;
  saRestrictions?: SaRestrictions;
  saEvaluation?: SaEvaluation;
  oem: OemReference[];
  aftermarket: AftermarketReference[];
  technical: Record<string, string>;
  symptoms: string[];
  diagnostics: string[];
  installationNotes: string[];
  specialTools: string[];
  relatedPartIds: string[];
  difficulty: "Easy" | "Moderate" | "Advanced" | "Specialist" | "Unknown";
  buyGuidance: BuyGuidance;
  buyGuidanceReason: string;
  mesh: MeshTarget;
  catalogue?: CatalogueReference[];
  diagramId?: string;
  diagramPosition?: string;
  sources: SourceReference[];
  verification: VerificationStatus;
  lastVerified: string;
  tags: string[];
}

export interface FactoryOption {
  code: string;
  label: string;
  category: "Vehicle" | "Chassis" | "Exterior" | "Interior" | "Lighting & HVAC" | "Audio" | "Market" | "Paint & trim";
}

export interface VehicleProfile {
  id: string;
  vin: string;
  shortVin: string;
  make: string;
  series: string;
  chassis: string;
  model: string;
  body: string;
  production: string;
  typeCode: string;
  engine: string;
  engineVariant: string;
  powerKw: number;
  powerHp: number;
  fuel: string;
  transmission: string;
  drive: string;
  steering: string;
  market: string;
  emissions: string;
  exactProductionDate: string;
  differential: string;
  factoryOptionsStatus: string;
  exteriorColourCode: string;
  exteriorColour: string;
  interiorCode: string;
  interior: string;
  battery: string;
  currentMileage: number;
  mileageStatus: string;
  purchaseDate: string;
  purchaseMileage: number;
  purchasePriceEur: number;
  factoryOptions: FactoryOption[];
  factoryOptionCodes: string[];
  notes: string[];
}

export interface ProviderOffer {
  provider: "Trodo" | "Zepro" | "RRR";
  condition: "New" | "Used" | "Remanufactured" | "Unknown";
  brand: string;
  partNumber: string;
  oemNumbers: string[];
  name: string;
  price: number | null;
  currency: "EUR";
  vatIncluded: boolean | null;
  availability: string;
  quantity: number | null;
  warehouse: string | null;
  delivery: string | null;
  images: string[];
  productUrl: string;
  fetchedAt: string;
  matchConfidence: CompatibilityStatus;
  matchReason: string;
}

export interface ProviderResult {
  provider: ProviderOffer["provider"];
  status: "live" | "cached" | "configuration-required" | "unavailable";
  offers: ProviderOffer[];
  searchUrl: string;
  fetchedAt: string;
  message: string;
}
