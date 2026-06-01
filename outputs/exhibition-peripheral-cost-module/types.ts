export type MaterialTypeId =
  | "pen"
  | "scent-card"
  | "baseball-cap"
  | "dad-cap"
  | "canvas-bag"
  | "woven-bag"
  | "keychain"
  | "tape-measure"
  | "mug"
  | "shell-jacket"
  | "vest"
  | "tshirt"
  | "feather-flag";

export type SupplierRegion = "china" | "local";
export type TransportMode = "sea" | "air" | "express";
export type SearchStep = "idle" | "searching_china" | "searching_local" | "calculating_logistics" | "completed" | "failed";
export type RecommendationTarget = "china" | "local";

export interface PeripheralRequirementInput {
  country: string;
  city: string;
  materialId: MaterialTypeId;
  quantity: number;
  logoCustomization: boolean;
  multicolorPrint: boolean;
  maxLeadDays: number;
}

export interface MaterialDefinition {
  id: MaterialTypeId;
  label: string;
  aliases: string[];
  baseWeightKg: number;
  baseVolumeCbm: number;
  bulky: boolean;
  fragile: boolean;
  preferredTransport: TransportMode[];
  moqHint: number;
}

export interface SupplierQuote {
  id: string;
  supplierName: string;
  country: string;
  unitPrice: number;
  moq: number;
  productionDays: number;
  shippingDays?: number;
  shippingCost?: number;
  sampleFee?: number;
  rating?: number;
  source: string;
  totalCost: number;
}

export interface ChinaSupplierQuote extends SupplierQuote {
  region: "china";
  estimatedWeightKg: number;
  estimatedVolumeCbm: number;
  transportMode?: TransportMode;
  customsRate?: number;
  clearanceFee?: number;
}

export interface LocalSupplierQuote extends SupplierQuote {
  region: "local";
  localDeliveryFee?: number;
}

export interface TransportEstimate {
  mode: TransportMode;
  label: string;
  costUsd: number;
  estimatedDays: number;
  conservativeDays: number;
  notes: string[];
}

export interface ChinaScenario {
  supplier: ChinaSupplierQuote;
  transport: TransportEstimate;
  productCost: number;
  logisticsCost: number;
  customsCost: number;
  clearanceCost: number;
  totalCost: number;
  totalLeadDays: number;
}

export interface LocalScenario {
  supplier: LocalSupplierQuote;
  productCost: number;
  sampleFee: number;
  localDeliveryCost: number;
  totalCost: number;
  totalLeadDays: number;
}

export interface RankedChinaSupplier {
  quote: ChinaSupplierQuote;
  score: number;
  scenario: ChinaScenario;
  reasons: string[];
}

export interface RankedLocalSupplier {
  quote: LocalSupplierQuote;
  score: number;
  scenario: LocalScenario;
  reasons: string[];
}

export interface SearchProgressEvent {
  step: SearchStep;
  label: string;
  detail: string;
}

export interface RecommendationResult {
  target: RecommendationTarget;
  badge: string;
  title: string;
  summary: string;
  reasons: string[];
  risks: string[];
}

export interface QuoteSearchResult {
  chinaSuppliers: RankedChinaSupplier[];
  localSuppliers: RankedLocalSupplier[];
  bestChina: RankedChinaSupplier | null;
  bestLocal: RankedLocalSupplier | null;
  recommendation: RecommendationResult | null;
}

export interface SupplierSearchAdapter {
  searchChinaSuppliers(input: PeripheralRequirementInput): Promise<ChinaSupplierQuote[]>;
  searchLocalSuppliers(input: PeripheralRequirementInput): Promise<LocalSupplierQuote[]>;
}

