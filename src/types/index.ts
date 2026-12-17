export type MetricKey =
  | "ph" | "ec" | "co3" | "hco3" | "cl" | "fluoride"
  | "so4" | "no3" | "po4" | "hardness" | "ca" | "mg"
  | "na" | "k" | "fe" | "arsenic" | "uranium";

export type RiskLevel = "Safe" | "Warning" | "Danger" | "Unknown";

export interface Station {
  id:           number;
  location:     string;
  district:     string;
  state:        string;
  year:         number;
  lat:          number;
  lon:          number;
  ph:           number | null;
  ec:           number | null;
  co3:          number | null;
  hco3:         number | null;
  cl:           number | null;
  fluoride:     number | null;
  so4:          number | null;
  no3:          number | null;
  po4:          number | null;
  hardness:     number | null;
  ca:           number | null;
  mg:           number | null;
  na:           number | null;
  k:            number | null;
  fe:           number | null;
  arsenic:      number | null;
  uranium:      number | null;
  overall_risk: RiskLevel;
}

export interface MetricStandard {
  min:      number | null;
  max:      number | null;
  unit:     string;
  label:    string;
  standard: string;
}

export interface MetricStats {
  metric:        string;
  label:         string;
  unit:          string;
  total:         number;
  safe_count:    number;
  warning_count: number;
  danger_count:  number;
  safe_pct:      number;
  avg:           number;
  min_val:       number;
  max_val:       number;
  std:           number;
  limit:         number | null;
  standard:      string;
}

export interface OverviewStats {
  total:         number;
  districts:     number;
  safe_count:    number;
  warning_count: number;
  danger_count:  number;
  safe_pct:      number;
  avg_ph:        number;
  avg_fluoride:  number;
  avg_no3:       number;
  avg_arsenic:   number;
  avg_uranium:   number;
  max_fluoride:  number;
  max_arsenic:   number;
  max_uranium:   number;
  max_no3:       number;
}

export interface GeoJSONFeature {
  type:       "Feature";
  geometry:   { type: string; coordinates: unknown };
  properties: Record<string, unknown>;
}

export interface GeoJSONCollection {
  type:     "FeatureCollection";
  features: GeoJSONFeature[];
}

export interface DistrictStats {
  district:      string;
  count:         number;
  avg:           number;
  max:           number;
  min:           number;
  safe_count:    number;
  warning_count: number;
  danger_count:  number;
  safe_pct:      number;
}